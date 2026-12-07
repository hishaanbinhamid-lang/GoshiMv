'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm, getAdmin, can } from '@/lib/auth';
import { notifyGoshiDelivery } from '@/lib/telegram';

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

async function load(db, id) {
  const { data } = await db.from('delivery_requests').select('*').eq('id', id).maybeSingle();
  if (!data) throw new Error('Request not found');
  return data;
}
async function logIt(db, r, to, admin, note) {
  await db.from('delivery_request_log').insert({ request_id: r.id, from_status: r.status, to_status: to, changed_by: admin.id, note: note || null });
}

// Set or change the delivery charge. Setting it the first time accepts the request.
export async function gdSetFeeAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/goshi-delivery/${id}`, async () => {
    const admin = await assertPerm('edit_order');
    const fee = parseFloat(formData.get('fee'));
    if (!Number.isFinite(fee) || fee < 0) throw new Error('Enter a valid delivery charge.');
    const db = adminDb();
    const r = await load(db, id);
    if (!['requested', 'accepted', 'picked_up'].includes(r.status)) throw new Error('The charge can only be set before the item is delivered.');
    const first = r.status === 'requested';
    const patch = { delivery_fee: fee, fee_set_at: new Date().toISOString() };
    if (first) patch.status = 'accepted';
    const { error } = await db.from('delivery_requests').update(patch).eq('id', id).eq('status', r.status);
    if (error) throw new Error(error.message);
    await logIt(db, r, first ? 'accepted' : r.status, admin, `Delivery charge set to MVR ${fee.toFixed(2)}`);
    await notifyGoshiDelivery({ ...r, ...patch }, first ? 'accepted' : 'fee_updated');
    return first ? 'Charge set and request accepted' : 'Charge updated';
  });
}

const MOVES = {
  pickup: { from: 'accepted', to: 'picked_up', note: 'Item picked up' },
  deliver: { from: 'picked_up', to: 'delivered', note: 'Item delivered' },
};

// Delivery staff: picked up → delivered.
export async function gdStatusAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/goshi-delivery/${id}`, async () => {
    const admin = await assertPerm('delivery');
    const m = MOVES[str(formData, 'action')];
    if (!m) throw new Error('Unknown action');
    const db = adminDb();
    const r = await load(db, id);
    if (r.status !== m.from) throw new Error(`${r.request_no} is ${r.status.replace(/_/g, ' ')}; cannot do that.`);
    const { error } = await db.from('delivery_requests').update({ status: m.to }).eq('id', id).eq('status', r.status);
    if (error) throw new Error(error.message);
    await logIt(db, r, m.to, admin, m.note);
    await notifyGoshiDelivery({ ...r, status: m.to }, m.to);
    return `${r.request_no}: ${m.note.toLowerCase()}`;
  });
}

// Payment received after delivery (bank transfer checked, or cash collected).
export async function gdPaymentAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/goshi-delivery/${id}`, async () => {
    const admin = await getAdmin();
    if (!admin || !(can(admin.role, 'approve') || can(admin.role, 'delivery'))) throw new Error('You do not have permission for this.');
    const method = str(formData, 'method') === 'cash' ? 'cash' : 'transfer';
    const db = adminDb();
    const r = await load(db, id);
    if (r.status !== 'delivered') throw new Error('Payment can be confirmed after the item is delivered.');
    const patch = { status: 'completed', payment_status: 'paid', paid_method: method, paid_at: new Date().toISOString() };
    const { error } = await db.from('delivery_requests').update(patch).eq('id', id).eq('status', 'delivered');
    if (error) throw new Error(error.message);
    await logIt(db, r, 'completed', admin, method === 'cash' ? 'Cash payment received' : 'Bank transfer confirmed');
    await notifyGoshiDelivery({ ...r, ...patch }, 'completed');
    return 'Payment confirmed. Request completed.';
  });
}

export async function gdCancelAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/goshi-delivery/${id}`, async () => {
    const admin = await assertPerm('approve');
    const reason = str(formData, 'reason', 300);
    if (!reason) throw new Error('Please enter a reason for cancelling.');
    const db = adminDb();
    const r = await load(db, id);
    if (!['requested', 'accepted', 'picked_up'].includes(r.status)) throw new Error('Only requests that are not delivered yet can be cancelled.');
    const patch = { status: 'cancelled', cancel_reason: reason };
    const { error } = await db.from('delivery_requests').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    await logIt(db, r, 'cancelled', admin, reason);
    await notifyGoshiDelivery({ ...r, ...patch }, 'cancelled');
    return 'Request cancelled';
  });
}

export async function gdNotesAction(formData) {
  const id = str(formData, 'id');
  await run(formData, `/admin/goshi-delivery/${id}`, async () => {
    await assertPerm('goshi_delivery');
    const patch = {};
    if (formData.has('customer_note')) patch.customer_note = str(formData, 'customer_note', 500) || null;
    if (formData.has('internal_note')) patch.internal_note = str(formData, 'internal_note', 1000) || null;
    const { error } = await adminDb().from('delivery_requests').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
    return 'Notes saved';
  });
}
