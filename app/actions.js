'use server';

import { redirect } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { normalizePhone } from '@/lib/utils';
import { sendOrderSms } from '@/lib/sms';
import { notifyTelegram, notifyFeedback } from '@/lib/telegram';

const clip = (s, n = 200) => String(s || '').trim().slice(0, n);

export async function placeOrder(payload) {
  try {
    const name = clip(payload?.customer?.name, 80);
    const phone = normalizePhone(payload?.customer?.phone);
    const email = clip(payload?.customer?.email, 120);
    const type = payload?.delivery_type;
    if (!name) return { error: 'Please enter your name.' };
    if (!phone) return { error: 'Please enter a valid 7-digit Maldives phone number.' };
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: 'Please enter a valid email or leave it empty.' };
    if (!['doorstep', 'boat', 'nationwide'].includes(type)) return { error: 'Please choose a delivery type.' };
    if (!payload.agreed) return { error: 'Please tick the payment agreement box.' };

    const a = payload.address || {};
    let address;
    if (type === 'doorstep') {
      address = { house: clip(a.house), landmark: clip(a.landmark), notes: clip(a.notes, 500) };
      if (!address.house) return { error: 'Please enter your house name or street.' };
    } else if (type === 'boat') {
      address = { boat_name: clip(a.boat_name), boat_contact: clip(a.boat_contact, 20), notes: clip(a.notes, 500) };
      if (!address.boat_name || !address.boat_contact) return { error: 'Please enter the boat name and contact number.' };
    } else {
      address = {
        atoll: clip(a.atoll),
        island: clip(a.island),
        address: clip(a.address),
        receiver_name: clip(a.receiver_name, 80),
        receiver_phone: clip(a.receiver_phone, 20),
        notes: clip(a.notes, 500),
      };
      if (!address.atoll || !address.island || !address.address || !address.receiver_name || !address.receiver_phone) {
        return { error: 'Please fill in all nationwide delivery details.' };
      }
    }

    const items = (Array.isArray(payload.items) ? payload.items : [])
      .slice(0, 60)
      .map((i) => ({
        product_id: String(i.product_id || ''),
        variant_id: i.variant_id ? String(i.variant_id) : null,
        qty: Math.max(1, Math.min(99, parseInt(i.qty, 10) || 1)),
      }))
      .filter((i) => /^[0-9a-f-]{36}$/i.test(i.product_id));
    if (items.length === 0) return { error: 'Your cart is empty.' };

    const db = adminDb();

    // Simple spam protection: max 5 orders per phone in 10 minutes.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await db.from('orders').select('id', { count: 'exact', head: true }).eq('phone', phone).gte('created_at', since);
    if ((count || 0) >= 5) return { error: 'Too many orders from this number. Please wait a few minutes or call us.' };

    const { data, error } = await db.rpc('place_order', {
      p_customer: { name, phone, email },
      p_delivery_type: type,
      p_address: address,
      p_items: items,
    });
    if (error) return { error: error.message.replace(/^.*?ERROR:\s*/, '') };
    const row = Array.isArray(data) ? data[0] : data;

    const { data: order } = await db.from('orders').select('*').eq('id', row.out_order_id).single();
    await sendOrderSms(order, type === 'nationwide' ? 'placed_nationwide' : 'placed');

    return { orderNo: row.out_order_no, token: row.out_token };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

async function findByToken(orderNo, token) {
  if (!orderNo || !/^[0-9a-f-]{36}$/i.test(String(token || ''))) return null;
  const { data } = await adminDb().from('orders').select('*').eq('order_no', orderNo).eq('access_token', token).maybeSingle();
  return data;
}

export async function getSlipUploadUrl(orderNo, token, mime) {
  const order = await findByToken(orderNo, token);
  if (!order) return { error: 'Order not found.' };
  if (!['pending', 'slip_uploaded'].includes(order.status)) return { error: 'This order can no longer receive a receipt.' };
  if (order.delivery_fee === null) return { error: 'Please wait until we confirm the delivery charge.' };
  if (order.status === 'pending' && order.slip_deadline && new Date(order.slip_deadline) < new Date()) {
    await adminDb().rpc('expire_unpaid_orders');
    return { error: 'The payment time for this order has run out. Please place a new order.' };
  }
  const allowed = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
  const ext = allowed[mime];
  if (!ext) return { error: 'Please upload a JPG, PNG, WebP or PDF file.' };
  const path = `${order.id}/${Date.now()}.${ext}`;
  const { data, error } = await adminDb().storage.from('receipts').createSignedUploadUrl(path);
  if (error) return { error: error.message };
  return { path: data.path, token: data.token };
}

export async function confirmSlip(orderNo, token, path, mime, size) {
  const order = await findByToken(orderNo, token);
  if (!order) return { error: 'Order not found.' };
  if (!String(path).startsWith(order.id + '/')) return { error: 'Invalid upload.' };
  if (!['pending', 'slip_uploaded'].includes(order.status)) return { error: 'This order can no longer receive a receipt.' };
  const db = adminDb();
  await db.from('payment_slips').insert({ order_id: order.id, path, mime, size_bytes: size || null });
  if (order.status === 'pending') {
    await db.from('orders').update({ status: 'slip_uploaded', slip_deadline: null }).eq('id', order.id);
    await db.from('order_status_log').insert({ order_id: order.id, from_status: 'pending', to_status: 'slip_uploaded', note: 'Payment slip uploaded' });
  } else {
    await db.from('order_status_log').insert({ order_id: order.id, from_status: order.status, to_status: order.status, note: 'New payment slip uploaded' });
  }
  await notifyTelegram({ ...order, status: 'slip_uploaded' }, 'slip_uploaded');
  return { ok: true };
}

// Customer feedback, once the order has been delivered. One per order.
export async function submitFeedback(orderNo, token, rating, comment) {
  try {
    const order = await findByToken(orderNo, token);
    if (!order) return { error: 'Order not found.' };
    if (order.status !== 'delivered') return { error: 'You can leave feedback after your order is delivered.' };
    const r = parseInt(rating, 10);
    if (!(r >= 1 && r <= 5)) return { error: 'Please choose 1 to 5 stars.' };
    const text = clip(comment, 1000) || null;
    const db = adminDb();
    const { error } = await db.from('order_feedback').insert({ order_id: order.id, rating: r, comment: text });
    if (error) {
      if (error.code === '23505') return { error: 'You have already sent feedback for this order. Thank you!' };
      return { error: 'Could not save your feedback. Please try again.' };
    }
    await notifyFeedback(order, r, text);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

export async function trackOrder(prevState, formData) {
  let no = String(formData.get('order_no') || '').trim().toUpperCase().replace(/\s/g, '');
  if (/^\d+$/.test(no)) no = 'GMV-' + no;
  if (/^GMV\d+$/.test(no)) no = 'GMV-' + no.slice(3);
  const phone = normalizePhone(formData.get('phone'));
  if (!no || !phone) return { error: 'Please enter your order number and phone number.' };
  const { data } = await adminDb().from('orders').select('order_no,access_token').eq('order_no', no).eq('phone', phone).maybeSingle();
  if (!data) return { error: 'No order found with that number and phone.' };
  redirect(`/order/${data.order_no}?t=${data.access_token}`);
}
