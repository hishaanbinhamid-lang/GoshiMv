'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm } from '@/lib/auth';
import { MK_CATEGORY, MK_KIND, PO_ORDER_STATUS } from '@/lib/market';

const clip = (s, n) => String(s || '').trim().slice(0, n);
const money = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};
const UUID = /^[0-9a-f-]{36}$/i;

// Shared runner: check permission, do the work, then come back with a message.
async function run(formData, perm, base, fn) {
  let key = 'ok';
  let msg = 'Saved';
  const id = String(formData.get('id') || '');
  let back = `${base}/${id}`;
  try {
    await assertPerm(perm);
    if (!UUID.test(id)) throw new Error('Item not found');
    const res = await fn(adminDb(), id);
    if (res?.msg) msg = res.msg;
    if (res?.back) back = res.back;
  } catch (e) {
    key = 'error';
    msg = e.message || 'Something went wrong';
  }
  revalidatePath('/admin', 'layout');
  revalidatePath('/market');
  revalidatePath('/preorder');
  redirect(`${back}?${key}=${encodeURIComponent(msg)}`);
}

async function update(db, table, id, patch) {
  const { error } = await db.from(table).update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

// ================= Marketplace =================
const mk = (formData, fn) => run(formData, 'market', '/admin/market', fn);

function listingEdits(formData) {
  const title = clip(formData.get('title'), 80);
  if (title.length < 3) throw new Error('Please enter a title');
  const price = money(formData.get('price'));
  if (!(price >= 0)) throw new Error('Please enter a valid price');
  const category = String(formData.get('category') || '');
  const kind = String(formData.get('kind') || '');
  return {
    title,
    price,
    category: MK_CATEGORY[category] ? category : 'other',
    kind: MK_KIND[kind] ? kind : 'used',
    negotiable: formData.get('negotiable') === 'on',
    quantity: Math.min(999, Math.max(1, parseInt(formData.get('quantity'), 10) || 1)),
    description: clip(formData.get('description'), 1000) || null,
    island: clip(formData.get('island'), 60) || 'Hdh. Nellaidhoo',
    admin_note: clip(formData.get('admin_note'), 300) || null,
  };
}

export async function listingSaveAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, listingEdits(formData));
    return { msg: 'Changes saved' };
  });
}
export async function listingApproveAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, { ...listingEdits(formData), status: 'available', approved_at: new Date().toISOString() });
    return { msg: 'Approved. It is now on the Marketplace' };
  });
}
export async function listingRejectAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, { admin_note: clip(formData.get('admin_note'), 300) || null, status: 'rejected' });
    return { msg: 'Hidden from the website' };
  });
}
export async function listingAvailableAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, { status: 'available', sold_at: null, approved_at: new Date().toISOString() });
    return { msg: 'Back on sale' };
  });
}
export async function listingReserveAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, { status: 'reserved' });
    return { msg: 'Marked as reserved' };
  });
}
export async function listingSoldAction(formData) {
  await mk(formData, async (db, id) => {
    await update(db, 'market_listings', id, { status: 'sold', sold_at: new Date().toISOString() });
    return { msg: 'Marked as sold' };
  });
}
export async function listingDeleteAction(formData) {
  await mk(formData, async (db, id) => {
    const { data: l } = await db.from('market_listings').select('photos').eq('id', id).maybeSingle();
    const { error } = await db.from('market_listings').delete().eq('id', id);
    if (error) throw new Error(error.message);
    if (l?.photos?.length) await db.storage.from('market').remove(l.photos);
    return { msg: 'Listing deleted', back: '/admin/market' };
  });
}
async function setMarketRequest(formData, status) {
  await mk(formData, async (db, id) => {
    const rid = String(formData.get('request_id') || '');
    const { error } = await db.from('market_requests').update({ status }).eq('id', rid).eq('listing_id', id);
    if (error) throw new Error(error.message);
    if (status === 'chosen') {
      await update(db, 'market_listings', id, { status: 'reserved' });
      return { msg: 'Reserved for this buyer. Mark it as sold once done' };
    }
    return { msg: 'Marked as called' };
  });
}
export async function marketRequestContactedAction(formData) {
  await setMarketRequest(formData, 'contacted');
}
export async function marketRequestChosenAction(formData) {
  await setMarketRequest(formData, 'chosen');
}

// ================= Pre-orders =================
const po = (formData, fn) => run(formData, 'preorder', '/admin/preorders', fn);

function itemEdits(formData) {
  const title = clip(formData.get('title'), 80);
  if (title.length < 3) throw new Error('Please enter a title');
  const price = money(formData.get('price'));
  if (!(price > 0)) throw new Error('Please enter a valid price');
  const maxRaw = parseInt(formData.get('max_qty'), 10);
  const closes = String(formData.get('closes_on') || '');
  return {
    title,
    price,
    description: clip(formData.get('description'), 1000) || null,
    arrives: clip(formData.get('arrives'), 60) || null,
    closes_on: /^\d{4}-\d{2}-\d{2}$/.test(closes) ? closes : null,
    max_qty: maxRaw > 0 ? maxRaw : null,
    island: clip(formData.get('island'), 60) || 'Hdh. Nellaidhoo',
    admin_note: clip(formData.get('admin_note'), 300) || null,
  };
}

export async function poItemSaveAction(formData) {
  await po(formData, async (db, id) => {
    await update(db, 'preorder_items', id, itemEdits(formData));
    return { msg: 'Changes saved' };
  });
}
export async function poItemApproveAction(formData) {
  await po(formData, async (db, id) => {
    await update(db, 'preorder_items', id, { ...itemEdits(formData), status: 'open', approved_at: new Date().toISOString() });
    return { msg: 'Approved. Customers can pre-order now' };
  });
}
async function setItemStatus(formData, status, msg) {
  await po(formData, async (db, id) => {
    await update(db, 'preorder_items', id, { status });
    return { msg };
  });
}
export async function poItemRejectAction(formData) {
  await setItemStatus(formData, 'rejected', 'Hidden from the website');
}
export async function poItemOpenAction(formData) {
  await setItemStatus(formData, 'open', 'Pre-orders open again');
}
export async function poItemCloseAction(formData) {
  await setItemStatus(formData, 'closed', 'Pre-orders closed');
}
export async function poItemArrivedAction(formData) {
  await po(formData, async (db, id) => {
    await update(db, 'preorder_items', id, { status: 'arrived' });
    // Paid pre-orders move to "Arrived" so you can call each customer.
    await db.from('preorder_orders').update({ status: 'arrived' }).eq('item_id', id).eq('status', 'confirmed');
    return { msg: 'Marked as arrived. Confirmed pre-orders are now "Arrived"' };
  });
}
export async function poItemDeleteAction(formData) {
  await po(formData, async (db, id) => {
    const { count } = await db.from('preorder_orders').select('id', { count: 'exact', head: true }).eq('item_id', id);
    if (count) throw new Error('This item has pre-orders, so it can’t be deleted. Hide it instead.');
    const { data: it } = await db.from('preorder_items').select('photos').eq('id', id).maybeSingle();
    const { error } = await db.from('preorder_items').delete().eq('id', id);
    if (error) throw new Error(error.message);
    if (it?.photos?.length) await db.storage.from('market').remove(it.photos);
    return { msg: 'Item deleted', back: '/admin/preorders' };
  });
}

// One customer's pre-order: move it to a new status (the form sends the status in a hidden field per button form).
export async function poOrderStatusAction(formData) {
  await po(formData, async (db, id) => {
    const oid = String(formData.get('order_id') || '');
    const status = String(formData.get('status') || '');
    if (!PO_ORDER_STATUS[status] || !UUID.test(oid)) throw new Error('Unknown status');
    const { error } = await db.from('preorder_orders').update({ status }).eq('id', oid).eq('item_id', id);
    if (error) throw new Error(error.message);
    return { msg: `Pre-order marked as ${PO_ORDER_STATUS[status].label.toLowerCase()}` };
  });
}
