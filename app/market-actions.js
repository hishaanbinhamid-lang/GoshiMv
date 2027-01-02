'use server';

import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { MK_CATEGORY, MK_KIND, PO_ACTIVE, poIsOpen } from '@/lib/market';
import { notifyMarket, notifyPreorder } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const PHOTO_RE = /^photos\/[0-9a-f-]{36}\.(webp|jpg|png)$/i;
const SLIP_RE = /^slips\/[0-9a-f-]{36}\.(webp|jpg|png|pdf)$/i;
const money = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

// Signed upload address for a listing photo or a payment receipt (uploaded before the form is sent).
export async function getMarketUploadUrl(mime, purpose = 'photo') {
  const ext = EXT[mime];
  if (!ext || (purpose === 'photo' && ext === 'pdf')) return { error: 'Please choose a JPG, PNG or WebP photo.' };
  const folder = purpose === 'slip' ? 'slips' : 'photos';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await adminDb().storage.from('market').createSignedUploadUrl(path);
  if (error) return { error: 'Could not prepare the upload. Please try again.' };
  return { path: data.path, token: data.token };
}

async function filesExist(db, paths) {
  for (const p of paths) {
    const [folder, name] = p.split('/');
    const { data } = await db.storage.from('market').list(folder, { search: name });
    if (!data || !data.some((f) => f.name === name)) return false;
  }
  return true;
}

async function checkPhotos(db, input) {
  const photos = [...new Set((Array.isArray(input?.photos) ? input.photos : []).map(String))].slice(0, 5);
  if (!photos.length) return { error: 'Please add at least one photo.' };
  if (photos.some((p) => !PHOTO_RE.test(p)) || !(await filesExist(db, photos))) return { error: 'One of the photos did not upload. Please add it again.' };
  return { photos };
}

async function tooMany(db, table, phoneCol, phone) {
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count: recent } = await db.from(table).select('id', { count: 'exact', head: true }).gte('created_at', since);
  if ((recent || 0) >= 30) return 'Too many submissions right now. Please try again in a few minutes.';
  if (phoneCol) {
    const day = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count: mine } = await db.from(table).select('id', { count: 'exact', head: true }).eq(phoneCol, phone).gte('created_at', day);
    if ((mine || 0) >= 10) return 'You have sent many today. Please try again tomorrow.';
  }
  return null;
}

// ---------------- Marketplace ----------------

// Someone lists an item to sell. It waits for admin approval before it shows on the site.
export async function submitListing(input) {
  try {
    const title = clip(input?.title, 80);
    if (title.length < 3) return { error: 'Please write what you are selling.' };
    const category = MK_CATEGORY[input?.category] ? input.category : '';
    if (!category) return { error: 'Please choose a category.' };
    const kind = MK_KIND[input?.kind] ? input.kind : 'used';
    const price = money(input?.price);
    if (!(price >= 0) || price > 10000000) return { error: 'Please enter the price in MVR.' };
    const quantity = Math.min(999, Math.max(1, parseInt(input?.quantity, 10) || 1));
    const seller_name = clip(input?.seller_name, 80);
    if (!seller_name) return { error: 'Please enter your name.' };
    const seller_phone = normalizePhone(input?.seller_phone);
    if (!seller_phone) return { error: 'Please enter a valid 7-digit phone number.' };

    const db = adminDb();
    const ph = await checkPhotos(db, input);
    if (ph.error) return ph;
    const limit = await tooMany(db, 'market_listings', 'seller_phone', seller_phone);
    if (limit) return { error: limit };

    const row = {
      title,
      category,
      kind,
      price,
      negotiable: !!input?.negotiable,
      quantity,
      description: clip(input?.description, 1000) || null,
      photos: ph.photos,
      island: clip(input?.island, 60) || 'Hdh. Nellaidhoo',
      seller_name,
      seller_phone,
    };
    const { data, error } = await db.from('market_listings').insert(row).select('*').single();
    if (error) return { error: 'Could not save your listing. Please try again.' };
    await notifyMarket(data);
    return { ok: true, listing_no: data.listing_no };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

// A buyer is interested. Goshi MV calls them and connects them with the seller.
export async function requestListing(input) {
  try {
    const no = parseInt(input?.listing_no, 10);
    const name = clip(input?.name, 80);
    if (!name) return { error: 'Please enter your name.' };
    const phone = normalizePhone(input?.phone);
    if (!phone) return { error: 'Please enter a valid 7-digit phone number.' };
    const db = adminDb();
    const { data: l } = await db.from('market_listings').select('*').eq('listing_no', no).maybeSingle();
    if (!l || l.status !== 'available') return { error: 'Sorry, this item is no longer available.' };
    const { count: dup } = await db.from('market_requests').select('id', { count: 'exact', head: true }).eq('listing_id', l.id).eq('phone', phone);
    if (dup) return { ok: true };
    const limit = await tooMany(db, 'market_requests');
    if (limit) return { error: limit };
    const { data: r, error } = await db
      .from('market_requests')
      .insert({ listing_id: l.id, name, phone, message: clip(input?.message, 300) || null })
      .select('*')
      .single();
    if (error) return { error: 'Could not send your request. Please try again.' };
    await notifyMarket(l, r);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

// ---------------- Pre-orders ----------------

// Someone offers an item for pre-order. It waits for admin approval.
export async function submitPreorderItem(input) {
  try {
    const title = clip(input?.title, 80);
    if (title.length < 3) return { error: 'Please write the product name.' };
    const price = money(input?.price);
    if (!(price > 0) || price > 10000000) return { error: 'Please enter the price per item in MVR.' };
    const maxRaw = parseInt(input?.max_qty, 10);
    const max_qty = maxRaw > 0 ? Math.min(maxRaw, 100000) : null;
    const closes_on = /^\d{4}-\d{2}-\d{2}$/.test(String(input?.closes_on || '')) ? input.closes_on : null;
    const seller_name = clip(input?.seller_name, 80);
    if (!seller_name) return { error: 'Please enter your name or shop name.' };
    const seller_phone = normalizePhone(input?.seller_phone);
    if (!seller_phone) return { error: 'Please enter a valid 7-digit phone number.' };

    const db = adminDb();
    const ph = await checkPhotos(db, input);
    if (ph.error) return ph;
    const limit = await tooMany(db, 'preorder_items', 'seller_phone', seller_phone);
    if (limit) return { error: limit };

    const row = {
      title,
      description: clip(input?.description, 1000) || null,
      photos: ph.photos,
      price,
      arrives: clip(input?.arrives, 60) || null,
      closes_on,
      max_qty,
      island: clip(input?.island, 60) || 'Hdh. Nellaidhoo',
      seller_name,
      seller_phone,
    };
    const { data, error } = await db.from('preorder_items').insert(row).select('*').single();
    if (error) return { error: 'Could not save your item. Please try again.' };
    await notifyPreorder(data);
    return { ok: true, item_no: data.item_no };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

// A customer pre-orders and pays in full (bank transfer receipt attached).
export async function placePreorder(input) {
  try {
    const no = parseInt(input?.item_no, 10);
    const qty = parseInt(input?.qty, 10);
    if (!(qty >= 1 && qty <= 100)) return { error: 'Please choose how many you need.' };
    const name = clip(input?.name, 80);
    if (!name) return { error: 'Please enter your name.' };
    const phone = normalizePhone(input?.phone);
    if (!phone) return { error: 'Please enter a valid 7-digit phone number.' };
    const slip = String(input?.slip || '');
    if (!SLIP_RE.test(slip)) return { error: 'Please upload your payment receipt.' };

    const db = adminDb();
    const { data: item } = await db.from('preorder_items').select('*').eq('item_no', no).maybeSingle();
    if (!poIsOpen(item)) return { error: 'Sorry, pre-orders for this item are closed.' };
    if (!(await filesExist(db, [slip]))) return { error: 'Your receipt did not upload. Please add it again.' };
    if (item.max_qty) {
      const { data: taken } = await db.from('preorder_orders').select('qty').eq('item_id', item.id).in('status', PO_ACTIVE);
      const left = item.max_qty - (taken || []).reduce((s, o) => s + o.qty, 0);
      if (left <= 0) return { error: 'Sorry, this pre-order is full.' };
      if (qty > left) return { error: `Only ${left} left. Please choose ${left} or fewer.` };
    }
    const limit = await tooMany(db, 'preorder_orders', 'phone', phone);
    if (limit) return { error: limit };

    const row = {
      item_id: item.id,
      qty,
      amount: Math.round(Number(item.price) * qty * 100) / 100,
      name,
      phone,
      island: clip(input?.island, 60) || null,
      address: clip(input?.address, 200) || null,
      note: clip(input?.note, 300) || null,
      slip_path: slip,
    };
    const { data: order, error } = await db.from('preorder_orders').insert(row).select('*').single();
    if (error) return { error: 'Could not place your pre-order. Please try again.' };
    await notifyPreorder(item, order);
    return { ok: true, order_no: order.order_no, amount: order.amount };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}
