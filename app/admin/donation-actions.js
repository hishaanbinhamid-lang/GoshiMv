'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/supabase/admin';
import { assertPerm } from '@/lib/auth';

// Mark a donation as confirmed (money received) or rejected (no matching transfer).
async function setDonationStatus(formData, status) {
  let msg = 'Saved';
  let key = 'ok';
  try {
    await assertPerm('donations');
    const id = String(formData.get('id') || '');
    if (!['confirmed', 'rejected', 'pending'].includes(status)) throw new Error('Unknown action');
    const note = String(formData.get('admin_note') || '').trim().slice(0, 300) || null;
    const { error } = await adminDb().from('donations').update({ status, admin_note: note }).eq('id', id);
    if (error) throw new Error(error.message);
    msg = status === 'confirmed' ? 'Marked as received' : status === 'rejected' ? 'Marked as not received' : 'Moved back to pending';
  } catch (e) {
    key = 'error';
    msg = e.message || 'Something went wrong';
  }
  revalidatePath('/admin', 'layout');
  const back = String(formData.get('back') || '/admin/donations');
  redirect(`${back.startsWith('/admin') ? back.split('?')[0] : '/admin/donations'}?${key}=${encodeURIComponent(msg)}`);
}

// One action per button, so the choice never depends on which button the browser reports.
export async function donationReceivedAction(formData) {
  await setDonationStatus(formData, 'confirmed');
}
export async function donationNotReceivedAction(formData) {
  await setDonationStatus(formData, 'rejected');
}
export async function donationPendingAction(formData) {
  await setDonationStatus(formData, 'pending');
}
