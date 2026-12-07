'use server';

import { redirect } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { ITEM_SIZES } from '@/lib/goshiDelivery';
import { notifyGoshiDelivery } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
const looseTel = (s) => clip(s, 20).replace(/[^\d+ ]/g, '');

// Customer sends a new Goshi Delivery request.
export async function createDeliveryRequest(input) {
  try {
    const name = clip(input?.name, 80);
    const phone = normalizePhone(input?.phone);
    if (!name) return { error: 'Please enter your name.' };
    if (!phone) return { error: 'Please enter a valid 7-digit Maldives phone number.' };

    const row = {
      customer_name: name,
      phone,
      item_description: clip(input.item_description, 500),
      item_size: ITEM_SIZES[input.item_size] ? input.item_size : null,
      pickup_island: clip(input.pickup_island, 80),
      pickup_address: clip(input.pickup_address, 300),
      pickup_contact_name: clip(input.pickup_contact_name, 80) || null,
      pickup_contact_phone: looseTel(input.pickup_contact_phone) || null,
      dropoff_island: clip(input.dropoff_island, 80),
      dropoff_address: clip(input.dropoff_address, 300),
      dropoff_contact_name: clip(input.dropoff_contact_name, 80),
      dropoff_contact_phone: looseTel(input.dropoff_contact_phone),
      preferred_time: clip(input.preferred_time, 120) || null,
      notes: clip(input.notes, 1000) || null,
    };
    if (!row.item_description) return { error: 'Please describe the item to deliver.' };
    if (!row.pickup_island || !row.pickup_address) return { error: 'Please enter where we should pick up the item.' };
    if (!row.dropoff_island || !row.dropoff_address) return { error: 'Please enter where we should deliver the item.' };
    if (!row.dropoff_contact_name || !row.dropoff_contact_phone) return { error: 'Please enter the receiver’s name and phone number.' };
    if (!input.agreed) return { error: 'Please tick the box to agree to the delivery terms.' };

    const db = adminDb();
    // Simple spam protection: max 5 requests per phone in 10 minutes.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await db.from('delivery_requests').select('id', { count: 'exact', head: true }).eq('phone', phone).gte('created_at', since);
    if ((count || 0) >= 5) return { error: 'Too many requests from this number. Please wait a few minutes or call us.' };

    const { data: req, error } = await db.from('delivery_requests').insert(row).select('*').single();
    if (error) return { error: 'Could not send your request. Please try again.' };
    await db.from('delivery_request_log').insert({ request_id: req.id, to_status: 'requested', note: 'Request sent by customer' });
    await notifyGoshiDelivery(req, 'requested');
    return { requestNo: req.request_no, token: req.access_token };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

async function findRequest(requestNo, token) {
  if (!requestNo || !/^[0-9a-f-]{36}$/i.test(String(token || ''))) return null;
  const { data } = await adminDb().from('delivery_requests').select('*').eq('request_no', requestNo).eq('access_token', token).maybeSingle();
  return data;
}

export async function getDeliverySlipUploadUrl(requestNo, token, mime) {
  const req = await findRequest(requestNo, token);
  if (!req) return { error: 'Request not found.' };
  if (req.status !== 'delivered') return { error: 'You can pay once your item has been delivered.' };
  if (req.delivery_fee === null) return { error: 'The delivery charge has not been set yet.' };
  const allowed = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
  const ext = allowed[mime];
  if (!ext) return { error: 'Please upload a JPG, PNG, WebP or PDF file.' };
  const path = `gd/${req.id}/${Date.now()}.${ext}`;
  const { data, error } = await adminDb().storage.from('receipts').createSignedUploadUrl(path);
  if (error) return { error: error.message };
  return { path: data.path, token: data.token };
}

export async function confirmDeliverySlip(requestNo, token, path, mime, size) {
  const req = await findRequest(requestNo, token);
  if (!req) return { error: 'Request not found.' };
  if (!String(path).startsWith(`gd/${req.id}/`)) return { error: 'Invalid upload.' };
  if (req.status !== 'delivered') return { error: 'This request can no longer receive a receipt.' };
  const db = adminDb();
  await db.from('delivery_slips').insert({ request_id: req.id, path, mime, size_bytes: size || null });
  await db.from('delivery_requests').update({ payment_status: 'slip_uploaded' }).eq('id', req.id);
  await db.from('delivery_request_log').insert({ request_id: req.id, from_status: req.status, to_status: req.status, note: 'Payment slip uploaded' });
  await notifyGoshiDelivery({ ...req, payment_status: 'slip_uploaded' }, 'slip_uploaded');
  return { ok: true };
}

// Find a request by its number + phone (from the Track form on /delivery).
export async function trackDelivery(prevState, formData) {
  let no = String(formData.get('request_no') || '').trim().toUpperCase().replace(/\s/g, '');
  if (/^\d+$/.test(no)) no = 'GD-' + no;
  if (/^GD\d+$/.test(no)) no = 'GD-' + no.slice(2);
  const phone = normalizePhone(formData.get('phone'));
  if (!no || !phone) return { error: 'Please enter your request number and phone number.' };
  const { data } = await adminDb().from('delivery_requests').select('request_no,access_token').eq('request_no', no).eq('phone', phone).maybeSingle();
  if (!data) return { error: 'No request found with that number and phone.' };
  redirect(`/delivery/${data.request_no}?t=${data.access_token}`);
}
