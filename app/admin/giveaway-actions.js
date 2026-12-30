'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm } from '@/lib/auth';
import { GW_CATEGORY, GW_CONDITION } from '@/lib/giveaway';

const clip = (s, n) => String(s || '').trim().slice(0, n);

// Shared runner: check permission, do the work, then come back with a message.
async function run(formData, fn) {
  let key = 'ok';
  let msg = 'Saved';
  const id = String(formData.get('id') || '');
  let back = `/admin/giveaway/${id}`;
  try {
    await assertPerm('giveaway');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Item not found');
    const res = await fn(adminDb(), id);
    if (res?.msg) msg = res.msg;
    if (res?.back) back = res.back;
  } catch (e) {
    key = 'error';
    msg = e.message || 'Something went wrong';
  }
  revalidatePath('/admin', 'layout');
  revalidatePath('/giveaway');
  redirect(`${back}?${key}=${encodeURIComponent(msg)}`);
}

// Details the admin can correct before (or after) approving.
function edits(formData) {
  const title = clip(formData.get('title'), 80);
  if (title.length < 3) throw new Error('Please enter a title');
  const category = String(formData.get('category') || '');
  const condition = String(formData.get('condition') || '');
  return {
    title,
    category: GW_CATEGORY[category] ? category : 'other',
    condition: GW_CONDITION[condition] ? condition : null,
    size: clip(formData.get('size'), 40) || null,
    description: clip(formData.get('description'), 600) || null,
    island: clip(formData.get('island'), 60) || 'Hdh. Nellaidhoo',
    admin_note: clip(formData.get('admin_note'), 300) || null,
  };
}

async function update(db, id, patch) {
  const { error } = await db.from('giveaways').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

// One action per button, so the choice never depends on which button the browser reports.
export async function giveawaySaveAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, edits(formData));
    return { msg: 'Changes saved' };
  });
}
export async function giveawayApproveAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, { ...edits(formData), status: 'available', approved_at: new Date().toISOString() });
    return { msg: 'Approved. It is now on the Giveaway page' };
  });
}
export async function giveawayRejectAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, { admin_note: clip(formData.get('admin_note'), 300) || null, status: 'rejected' });
    return { msg: 'Hidden from the website' };
  });
}
export async function giveawayAvailableAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, { status: 'available', given_at: null, approved_at: new Date().toISOString() });
    return { msg: 'Marked as available again' };
  });
}
export async function giveawayReserveAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, { status: 'reserved' });
    return { msg: 'Marked as reserved' };
  });
}
export async function giveawayGivenAction(formData) {
  await run(formData, async (db, id) => {
    await update(db, id, { status: 'given', given_at: new Date().toISOString() });
    return { msg: 'Marked as given away ♥' };
  });
}
export async function giveawayDeleteAction(formData) {
  await run(formData, async (db, id) => {
    const { data: g } = await db.from('giveaways').select('photos').eq('id', id).maybeSingle();
    const { error } = await db.from('giveaways').delete().eq('id', id);
    if (error) throw new Error(error.message);
    if (g?.photos?.length) await db.storage.from('giveaway').remove(g.photos);
    return { msg: 'Item deleted', back: '/admin/giveaway' };
  });
}

// Requests from people who would like the item.
async function setRequest(formData, status) {
  await run(formData, async (db, id) => {
    const rid = String(formData.get('request_id') || '');
    const { error } = await db.from('giveaway_requests').update({ status }).eq('id', rid).eq('giveaway_id', id);
    if (error) throw new Error(error.message);
    if (status === 'chosen') {
      await update(db, id, { status: 'reserved' });
      return { msg: 'Item reserved for this person. Mark it as given once collected' };
    }
    return { msg: status === 'contacted' ? 'Marked as called' : 'Saved' };
  });
}
export async function giveawayRequestContactedAction(formData) {
  await setRequest(formData, 'contacted');
}
export async function giveawayRequestChosenAction(formData) {
  await setRequest(formData, 'chosen');
}
