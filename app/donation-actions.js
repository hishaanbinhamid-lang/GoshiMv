'use server';

import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { notifyDonation } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);
const SLIP = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };

// Signed upload address for the donation receipt (uploaded before the form is sent).
export async function getDonationSlipUploadUrl(mime) {
  const ext = SLIP[mime];
  if (!ext) return { error: 'Please upload a JPG, PNG, WebP or PDF receipt.' };
  const path = `donations/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await adminDb().storage.from('receipts').createSignedUploadUrl(path);
  if (error) return { error: 'Could not prepare the upload. Please try again.' };
  return { path: data.path, token: data.token };
}

export async function submitDonation(input) {
  try {
    const amount = Math.round(parseFloat(input?.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) return { error: 'Please enter the amount you transferred.' };
    const path = String(input?.slip_path || '');
    if (!/^donations\/[0-9a-f-]{36}\.(webp|jpg|png|pdf)$/i.test(path)) return { error: 'Please upload your transfer receipt.' };
    const rawPhone = clip(input.phone, 20);
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    if (rawPhone && !phone) return { error: 'Please enter a valid 7-digit phone number, or leave it empty.' };

    const db = adminDb();
    // The receipt must really be uploaded, and used only once.
    const { data: files } = await db.storage.from('receipts').list('donations', { search: path.slice('donations/'.length) });
    if (!files || !files.length) return { error: 'Your receipt did not upload. Please try again.' };
    const { count: used } = await db.from('donations').select('id', { count: 'exact', head: true }).eq('slip_path', path);
    if (used) return { error: 'This receipt was already sent. Thank you!' };
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: recent } = await db.from('donations').select('id', { count: 'exact', head: true }).gte('created_at', since);
    if ((recent || 0) >= 20) return { error: 'Too many submissions right now. Please try again in a few minutes.' };

    const row = {
      name: clip(input.name, 80) || null,
      phone,
      amount,
      message: clip(input.message, 500) || null,
      show_name: !!input.show_name && !!clip(input.name, 80),
      slip_path: path,
      slip_mime: Object.keys(SLIP).find((m) => path.toLowerCase().endsWith('.' + SLIP[m])) || null,
    };
    const { data, error } = await db.from('donations').insert(row).select('*').single();
    if (error) return { error: 'Could not save your donation. Please try again.' };
    await notifyDonation(data);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}
