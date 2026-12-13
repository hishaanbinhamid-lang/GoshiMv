'use server';

import { redirect } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { getSettings } from '@/lib/settings';
import { MAX_ITEMS } from '@/lib/tulip';
import { notifyTulip } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
const IMG = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

// A signed upload address for one item photo (sent before the request itself).
export async function getTulipImageUploadUrl(mime) {
  const ext = IMG[mime];
  if (!ext) return { error: 'Please choose a JPG, PNG or WebP photo.' };
  const path = `tmp/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await adminDb().storage.from('tulip').createSignedUploadUrl(path);
  if (error) return { error: 'Could not prepare the upload. Please try again.' };
  return { path: data.path, token: data.token };
}

// Customer sends a new Temu order request to Tulip.
export async function createTulipRequest(input) {
  try {
    const settings = await getSettings();
    if (settings.tulip && settings.tulip.is_open === false) return { error: 'Tulip is not taking new requests right now. Please try again later.' };

    const name = clip(input?.name, 80);
    const phone = normalizePhone(input?.phone);
    const island = clip(input?.island, 80);
    const address = clip(input?.address, 300);
    if (!name) return { error: 'Please enter your name.' };
    if (!phone) return { error: 'Please enter a valid 7-digit Maldives phone number.' };
    if (!island || !address) return { error: 'Please enter your island and address.' };

    const items = (Array.isArray(input.items) ? input.items : []).slice(0, MAX_ITEMS).map((it, i) => ({
      sort_order: i,
      link: clip(it.link, 1000),
      quantity: Math.min(99, Math.max(1, parseInt(it.quantity, 10) || 1)),
      size: clip(it.size, 60) || null,
      color: clip(it.color, 60) || null,
      notes: clip(it.notes, 300) || null,
      image_path: /^tmp\/[0-9a-f-]{36}\.(webp|jpg|png)$/i.test(String(it.image_path || '')) ? it.image_path : null,
    }));
    if (!items.length) return { error: 'Please add at least one item.' };
    const badLink = items.findIndex((it) => !/^https?:\/\/\S+$/i.test(it.link));
    if (badLink >= 0) return { error: `Item ${badLink + 1}: please paste the full item link (starting with https://).` };
    if (!input.agreed) return { error: 'Please tick the box to agree to the terms.' };

    const db = adminDb();
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await db.from('tulip_requests').select('id', { count: 'exact', head: true }).eq('phone', phone).gte('created_at', since);
    if ((count || 0) >= 5) return { error: 'Too many requests from this number. Please wait a few minutes.' };

    const { data: req, error } = await db
      .from('tulip_requests')
      .insert({ customer_name: name, phone, island, address, notes: clip(input.notes, 1000) || null })
      .select('*')
      .single();
    if (error) return { error: 'Could not send your request. Please try again.' };

    // Move photos from tmp/ into this request's folder.
    for (const it of items) {
      if (!it.image_path) continue;
      const to = `requests/${req.id}/${it.image_path.slice(4)}`;
      const { error: mvErr } = await db.storage.from('tulip').move(it.image_path, to);
      it.image_path = mvErr ? null : to;
    }
    const { error: itemsErr } = await db.from('tulip_items').insert(items.map((it) => ({ ...it, request_id: req.id })));
    if (itemsErr) {
      await db.from('tulip_requests').delete().eq('id', req.id);
      return { error: 'Could not save your items. Please try again.' };
    }
    await db.from('tulip_log').insert({ request_id: req.id, to_status: 'requested', note: `Request sent with ${items.length} item(s)` });
    await notifyTulip({ ...req, item_count: items.length }, 'requested');
    return { requestNo: req.request_no, token: req.access_token };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

async function findRequest(requestNo, token) {
  if (!requestNo || !/^[0-9a-f-]{36}$/i.test(String(token || ''))) return null;
  const { data } = await adminDb().from('tulip_requests').select('*').eq('request_no', requestNo).eq('access_token', token).maybeSingle();
  return data;
}

export async function getTulipSlipUploadUrl(requestNo, token, mime) {
  const req = await findRequest(requestNo, token);
  if (!req) return { error: 'Request not found.' };
  if (!['quoted', 'slip_uploaded'].includes(req.status)) return { error: 'This request is not waiting for payment.' };
  const ext = { ...IMG, 'application/pdf': 'pdf' }[mime];
  if (!ext) return { error: 'Please upload a JPG, PNG, WebP or PDF file.' };
  const path = `slips/${req.id}/${Date.now()}.${ext}`;
  const { data, error } = await adminDb().storage.from('tulip').createSignedUploadUrl(path);
  if (error) return { error: error.message };
  return { path: data.path, token: data.token };
}

export async function confirmTulipSlip(requestNo, token, path, mime, size) {
  const req = await findRequest(requestNo, token);
  if (!req) return { error: 'Request not found.' };
  if (!String(path).startsWith(`slips/${req.id}/`)) return { error: 'Invalid upload.' };
  if (!['quoted', 'slip_uploaded'].includes(req.status)) return { error: 'This request is not waiting for payment.' };
  const db = adminDb();
  await db.from('tulip_slips').insert({ request_id: req.id, path, mime, size_bytes: size || null });
  await db.from('tulip_requests').update({ status: 'slip_uploaded', slip_note: null }).eq('id', req.id);
  await db.from('tulip_log').insert({ request_id: req.id, from_status: req.status, to_status: 'slip_uploaded', note: 'Payment receipt uploaded' });
  await notifyTulip({ ...req, status: 'slip_uploaded' }, 'slip_uploaded');
  return { ok: true };
}

// Find a request by its number + phone (Track form on /tulip).
export async function trackTulip(prevState, formData) {
  let no = String(formData.get('request_no') || '').trim().toUpperCase().replace(/\s/g, '');
  if (/^\d+$/.test(no)) no = 'TL-' + no;
  if (/^TL\d+$/.test(no)) no = 'TL-' + no.slice(2);
  const phone = normalizePhone(formData.get('phone'));
  if (!no || !phone) return { error: 'Please enter your request number and phone number.' };
  const { data } = await adminDb().from('tulip_requests').select('request_no,access_token').eq('request_no', no).eq('phone', phone).maybeSingle();
  if (!data) return { error: 'No request found with that number and phone.' };
  redirect(`/tulip/${data.request_no}?t=${data.access_token}`);
}
