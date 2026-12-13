'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm } from '@/lib/auth';
import { getSettings, saveSetting } from '@/lib/settings';
import { notifyTulip } from '@/lib/telegram';

// ---------- helpers (same pattern as app/admin/actions.js) ----------
function backPath(formData, fallback) {
  const b = String(formData.get('back') || '');
  return b.startsWith('/admin') ? b : fallback;
}
function withMsg(path, key, msg) {
  const [base, qs] = path.split('?');
  const sp = new URLSearchParams(qs || '');
  sp.delete('ok');
  sp.delete('error');
  sp.set(key, msg);
  return `${base}?${sp.toString()}`;
}
async function run(formData, fallback, fn) {
  const path = backPath(formData, fallback);
  let ok = 'Saved';
  let err = null;
  try {
    ok = (await fn()) || 'Saved';
  } catch (e) {
    err = (e && e.message) || 'Something went wrong';
  }
  revalidatePath('/admin', 'layout');
  redirect(withMsg(path, err ? 'error' : 'ok', err || ok));
}
const str = (fd, k, n = 300) => String(fd.get(k) || '').trim().slice(0, n);
const money = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
};

async function load(db, id) {
  const { data } = await db.from('tulip_requests').select('*').eq('id', id).maybeSingle();
  if (!data) throw new Error('Request not found');
  return data;
}
async function logIt(db, r, to, admin, note) {
  await db.from('tulip_log').insert({ request_id: r.id, from_status: r.status, to_status: to, changed_by: admin.id, note: note || null });
}

// Set item prices + shipping + service fee and send the total to the customer.
export async function tlQuoteAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/tulip/${id}`, async () => {
    const admin = await assertPerm('tulip');
    const db = adminDb();
    const r = await load(db, id);
    if (!['requested', 'quoted'].includes(r.status)) throw new Error('Prices can only be changed before the customer has paid.');
    const { data: items } = await db.from('tulip_items').select('id,quantity').eq('request_id', id);
    let itemsTotal = 0;
    let available = 0;
    for (const it of items || []) {
      const avail = formData.get(`available_${it.id}`) === 'on';
      const price = money(formData.get(`price_${it.id}`));
      if (avail) {
        if (!Number.isFinite(price)) throw new Error('Enter a price for every available item (or untick “Available”).');
        itemsTotal += price * it.quantity;
        available++;
      }
      const { error } = await db.from('tulip_items').update({ available: avail, unit_price: avail ? price : null }).eq('id', it.id).eq('request_id', id);
      if (error) throw new Error(error.message);
    }
    if (!available) throw new Error('At least one item must be available. Otherwise, cancel the request.');
    const shipping = money(formData.get('shipping_fee') || 0);
    const service = money(formData.get('service_fee') || 0);
    if (!Number.isFinite(shipping) || !Number.isFinite(service)) throw new Error('Enter valid shipping and service amounts.');
    itemsTotal = Math.round(itemsTotal * 100) / 100;
    const patch = {
      items_total: itemsTotal,
      shipping_fee: shipping,
      service_fee: service,
      total: Math.round((itemsTotal + shipping + service) * 100) / 100,
      status: 'quoted',
      quoted_at: new Date().toISOString(),
    };
    const { error } = await db.from('tulip_requests').update(patch).eq('id', id).eq('status', r.status);
    if (error) throw new Error(error.message);
    await logIt(db, r, 'quoted', admin, `Total set to MVR ${patch.total.toFixed(2)}`);
    await notifyTulip({ ...r, ...patch }, 'quoted');
    return r.status === 'requested' ? 'Price sent to the customer' : 'Price updated and sent again';
  });
}

// Confirm or reject the customer's payment.
export async function tlPaymentAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/tulip/${id}`, async () => {
    const admin = await assertPerm('tulip');
    const db = adminDb();
    const r = await load(db, id);
    const action = str(formData, 'action');
    if (action === 'confirm') {
      if (!['quoted', 'slip_uploaded'].includes(r.status)) throw new Error('This request is not waiting for payment.');
      const patch = { status: 'paid', paid_at: new Date().toISOString(), slip_note: null };
      const { error } = await db.from('tulip_requests').update(patch).eq('id', id).eq('status', r.status);
      if (error) throw new Error(error.message);
      await logIt(db, r, 'paid', admin, 'Payment confirmed');
      await notifyTulip({ ...r, ...patch }, 'paid');
      return 'Payment confirmed';
    }
    if (action === 'reject') {
      if (r.status !== 'slip_uploaded') throw new Error('There is no receipt waiting to be checked.');
      const note = str(formData, 'slip_note', 300);
      if (!note) throw new Error('Please say why the receipt is not accepted.');
      const patch = { status: 'quoted', slip_note: note };
      const { error } = await db.from('tulip_requests').update(patch).eq('id', id).eq('status', 'slip_uploaded');
      if (error) throw new Error(error.message);
      await logIt(db, r, 'quoted', admin, `Receipt not accepted: ${note}`);
      await notifyTulip({ ...r, ...patch }, 'slip_rejected');
      return 'Receipt rejected. The customer has been asked for a new one.';
    }
    throw new Error('Unknown action');
  });
}

const MOVES = {
  ordered: { from: 'paid', note: 'Ordered on Temu' },
  arrived: { from: 'ordered', note: 'Items arrived' },
  delivered: { from: 'arrived', note: 'Delivered to customer' },
};

export async function tlStatusAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/tulip/${id}`, async () => {
    const admin = await assertPerm('tulip');
    const to = str(formData, 'to');
    const m = MOVES[to];
    if (!m) throw new Error('Unknown action');
    const db = adminDb();
    const r = await load(db, id);
    if (r.status !== m.from) throw new Error(`${r.request_no} is ${r.status.replace(/_/g, ' ')}; cannot do that.`);
    const patch = { status: to };
    if (to === 'ordered') patch.eta = str(formData, 'eta', 120) || null;
    const { error } = await db.from('tulip_requests').update(patch).eq('id', id).eq('status', r.status);
    if (error) throw new Error(error.message);
    await logIt(db, r, to, admin, m.note + (patch.eta ? ` (expected ${patch.eta})` : ''));
    await notifyTulip({ ...r, ...patch }, to);
    return m.note;
  });
}

export async function tlCancelAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/tulip/${id}`, async () => {
    const admin = await assertPerm('tulip');
    const reason = str(formData, 'reason', 300);
    if (!reason) throw new Error('Please enter a reason for cancelling.');
    const db = adminDb();
    const r = await load(db, id);
    if (!['requested', 'quoted', 'slip_uploaded', 'paid'].includes(r.status)) throw new Error('Requests already ordered on Temu cannot be cancelled here.');
    const patch = { status: 'cancelled', cancel_reason: reason };
    const { error } = await db.from('tulip_requests').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    await logIt(db, r, 'cancelled', admin, reason);
    await notifyTulip({ ...r, ...patch }, 'cancelled');
    return r.status === 'paid' ? 'Request cancelled. Remember to refund the customer.' : 'Request cancelled';
  });
}

export async function tlNotesAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/tulip/${id}`, async () => {
    await assertPerm('tulip');
    const patch = {};
    if (formData.has('customer_note')) patch.customer_note = str(formData, 'customer_note', 500) || null;
    if (formData.has('internal_note')) patch.internal_note = str(formData, 'internal_note', 1000) || null;
    const { error } = await adminDb().from('tulip_requests').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    return 'Notes saved';
  });
}

// Tulip's own settings: bank accounts, open/closed, a note for customers.
export async function tlSettingsAction(formData) {
  await run(formData, '/admin/tulip/settings', async () => {
    await assertPerm('tulip');
    const current = (await getSettings()).tulip || {};
    const banks = [];
    for (let i = 0; i < 3; i++) {
      const number = str(formData, `bank_${i}_number`, 40);
      if (number) {
        banks.push({
          bank: str(formData, `bank_${i}_bank`, 80),
          name: str(formData, `bank_${i}_name`, 80),
          number,
          currency: str(formData, `bank_${i}_currency`, 10) || 'MVR',
        });
      }
    }
    await saveSetting('tulip', { ...current, bank_accounts: banks, is_open: formData.get('is_open') === 'on', note: str(formData, 'note', 400) });
    return 'Tulip settings saved';
  });
}
