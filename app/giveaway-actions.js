'use server';

import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { GW_CATEGORY, GW_CONDITION } from '@/lib/giveaway';
import { notifyGiveaway, notifyGiveawayRequest } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
const IMG = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const PHOTO_RE = /^tmp\/[0-9a-f-]{36}\.(webp|jpg|png)$/i;

// Signed upload address for one item photo (uploaded before the form is sent).
export async function getGiveawayPhotoUploadUrl(mime) {
  const ext = IMG[mime];
  if (!ext) return { error: 'Please choose a JPG, PNG or WebP photo.' };
  const path = `tmp/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await adminDb().storage.from('giveaway').createSignedUploadUrl(path);
  if (error) return { error: 'Could not prepare the upload. Please try again.' };
  return { path: data.path, token: data.token };
}

// Someone offers an item. It waits for admin approval before it shows on the site.
export async function submitGiveaway(input) {
  try {
    const title = clip(input?.title, 80);
    if (title.length < 3) return { error: 'Please write what the item is.' };
    const category = GW_CATEGORY[input?.category] ? input.category : '';
    if (!category) return { error: 'Please choose a category.' };
    const condition = GW_CONDITION[input?.condition] ? input.condition : null;
    const giver_name = clip(input?.giver_name, 80);
    if (!giver_name) return { error: 'Please enter your name.' };
    const giver_phone = normalizePhone(input?.giver_phone);
    if (!giver_phone) return { error: 'Please enter a valid 7-digit phone number.' };
    const photos = [...new Set((Array.isArray(input?.photos) ? input.photos : []).map(String))].slice(0, 4);
    if (!photos.length) return { error: 'Please add at least one photo of the item.' };
    if (photos.some((p) => !PHOTO_RE.test(p))) return { error: 'One of the photos did not upload. Please add it again.' };

    const db = adminDb();
    // Every photo must really be uploaded.
    for (const p of photos) {
      const { data: files } = await db.storage.from('giveaway').list('tmp', { search: p.slice(4) });
      if (!files || !files.length) return { error: 'One of the photos did not upload. Please add it again.' };
    }
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: recent } = await db.from('giveaways').select('id', { count: 'exact', head: true }).gte('created_at', since);
    if ((recent || 0) >= 20) return { error: 'Too many items right now. Please try again in a few minutes.' };
    const day = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: mine } = await db.from('giveaways').select('id', { count: 'exact', head: true }).eq('giver_phone', giver_phone).gte('created_at', day);
    if ((mine || 0) >= 10) return { error: 'You have listed many items today. Please try again tomorrow.' };

    const row = {
      title,
      category,
      condition,
      size: clip(input?.size, 40) || null,
      description: clip(input?.description, 600) || null,
      photos,
      island: clip(input?.island, 60) || 'Hdh. Nellaidhoo',
      giver_name,
      giver_phone,
      pickup_note: clip(input?.pickup_note, 200) || null,
    };
    const { data, error } = await db.from('giveaways').insert(row).select('*').single();
    if (error) return { error: 'Could not save your item. Please try again.' };
    await notifyGiveaway(data);
    return { ok: true, item_no: data.item_no };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

// Someone would like an item. Goshi MV calls them and connects them with the giver.
export async function requestGiveaway(input) {
  try {
    const itemNo = parseInt(input?.item_no, 10);
    const name = clip(input?.name, 80);
    if (!name) return { error: 'Please enter your name.' };
    const phone = normalizePhone(input?.phone);
    if (!phone) return { error: 'Please enter a valid 7-digit phone number.' };
    const db = adminDb();
    const { data: item } = await db.from('giveaways').select('*').eq('item_no', itemNo).maybeSingle();
    if (!item || item.status !== 'available') return { error: 'Sorry, this item is no longer available.' };
    const { count: dup } = await db.from('giveaway_requests').select('id', { count: 'exact', head: true }).eq('giveaway_id', item.id).eq('phone', phone);
    if (dup) return { ok: true, again: true };
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: recent } = await db.from('giveaway_requests').select('id', { count: 'exact', head: true }).gte('created_at', since);
    if ((recent || 0) >= 40) return { error: 'Too many requests right now. Please try again in a few minutes.' };
    const { data: req, error } = await db
      .from('giveaway_requests')
      .insert({ giveaway_id: item.id, name, phone, message: clip(input?.message, 300) || null })
      .select('*')
      .single();
    if (error) return { error: 'Could not send your request. Please try again.' };
    await notifyGiveawayRequest(item, req);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}
