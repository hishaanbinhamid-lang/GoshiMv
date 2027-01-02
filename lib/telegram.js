import crypto from 'crypto';
import { adminDb } from './supabase/admin';
import { getSettings } from './settings';
import { SITE_URL, num, DELIVERY } from './utils';

/**
 * Telegram notifications for Goshi MV.
 *
 * Setup (once): create a bot with @BotFather, put its token in the Vercel
 * environment variable TELEGRAM_BOT_TOKEN, redeploy, then press
 * "Connect Telegram bot" in Admin → Settings.
 *
 * Telegram only lets a bot message people who pressed "Start" on it, so:
 *  - customers tap "Get updates on Telegram" on their order page
 *  - staff tap "Connect Telegram" in the admin sidebar
 */

const API = 'https://api.telegram.org';

export function botToken() {
  return process.env.TELEGRAM_BOT_TOKEN || '';
}

// Secret that Telegram sends back with every webhook call, so nobody else can fake messages.
export function webhookSecret() {
  const t = botToken();
  return t ? crypto.createHash('sha256').update('goshimv-webhook:' + t).digest('hex').slice(0, 48) : '';
}

export async function tgApi(method, body) {
  const token = botToken();
  if (!token) return { ok: false, description: 'TELEGRAM_BOT_TOKEN is not set' };
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      cache: 'no-store',
    });
    return await res.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

export async function tgSend(chatId, text) {
  if (!chatId || !text) return;
  const res = await tgApi('sendMessage', { chat_id: chatId, text: String(text).slice(0, 4000), disable_web_page_preview: true });
  if (!res.ok) console.error('Telegram send failed', chatId, res.description);
}

// The bot's @username (saved when you press "Connect Telegram bot" in Settings).
export async function botUsername(settings) {
  const s = settings || (await getSettings());
  return (s.telegram && s.telegram.username) || '';
}

// Link a customer opens to follow their order on Telegram.
export function orderStartLink(username, order) {
  if (!username || !order) return '';
  return `https://t.me/${username}?start=o_${String(order.access_token).replace(/-/g, '')}`;
}

const STATUS_TEXT = {
  pending: 'Waiting for payment',
  slip_uploaded: 'Payment slip received, being checked',
  approved: 'Payment confirmed, being prepared',
  rejected: 'Rejected',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};
export const statusText = (s) => STATUS_TEXT[s] || s;

const orderLink = (o) => `${SITE_URL}/order/${o.order_no}?t=${o.access_token}`;
const adminLink = (o) => `${SITE_URL}/admin/orders/${o.id}`;

function fill(tpl, order) {
  const values = {
    orderNo: order.order_no,
    total: num(order.total),
    fee: num(order.delivery_fee),
    reason: order.rejection_reason || '',
    link: orderLink(order),
    name: order.customer_name || '',
  };
  return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (values[k] !== undefined ? values[k] : ''));
}

// Staff with Telegram connected, by role.
async function staffChats(db, roles) {
  const { data } = await db.from('profiles').select('telegram_chat_id').in('role', roles).eq('is_active', true).not('telegram_chat_id', 'is', null);
  return [...new Set((data || []).map((p) => p.telegram_chat_id))];
}

async function itemsOf(db, orderId) {
  const { data } = await db.from('order_items').select('vendor_id,vendor_name,name_snapshot,variant_snapshot,qty').eq('order_id', orderId);
  return data || [];
}
const itemLine = (i) => `• ${i.qty} × ${i.name_snapshot}${i.variant_snapshot ? ` (${i.variant_snapshot})` : ''}`;

function whereTo(order) {
  const a = order.address || {};
  if (order.delivery_type === 'doorstep') return `${a.house || ''}${a.landmark ? ', ' + a.landmark : ''}`;
  if (order.delivery_type === 'boat') return `Boat: ${a.boat_name || ''} (${a.boat_contact || ''})`;
  return `${a.address || ''}, ${a.island || ''}, ${a.atoll || ''}`;
}

/**
 * Sends Telegram messages for an order event. `event` is one of:
 * placed, placed_nationwide, fee_set, slip_uploaded, approved, rejected, out_for_delivery, delivered.
 * Never throws: a Telegram problem must not stop an order from going through.
 */
export async function notifyTelegram(order, event) {
  try {
    if (!botToken() || !order) return;
    const db = adminDb();
    const settings = await getSettings();
    const tasks = [];

    // 1. Customer (only if they connected this order on Telegram)
    if (order.telegram_chat_id && event !== 'slip_uploaded') {
      const tpl = settings.sms && settings.sms.templates && settings.sms.templates[event];
      const text = tpl ? fill(tpl, order) : `Goshi MV: Order ${order.order_no} is now: ${statusText(order.status)}.\n${orderLink(order)}`;
      tasks.push(tgSend(order.telegram_chat_id, text));
    }

    // 2. Goshi MV team: Super Admin, Manager, Order Staff
    const team = ['super_admin', 'manager', 'order_staff'];
    let teamText = '';
    if (event === 'placed' || event === 'placed_nationwide') {
      const items = await itemsOf(db, order.id);
      teamText =
        `🛒 New order ${order.order_no}\n` +
        `${order.customer_name} · ${order.phone}\n` +
        `${DELIVERY[order.delivery_type] || order.delivery_type}: ${whereTo(order)}\n` +
        `${items.map(itemLine).join('\n')}\n` +
        (event === 'placed_nationwide'
          ? `Subtotal MVR ${num(order.subtotal)}. ⚠️ Set the delivery charge.\n`
          : `Total MVR ${num(order.total)}. Waiting for payment slip.\n`) +
        adminLink(order);
    } else if (event === 'slip_uploaded') {
      teamText = `🧾 Payment slip uploaded for ${order.order_no}\n${order.customer_name} · MVR ${num(order.total)}\nPlease check and approve.\n${adminLink(order)}`;
    }
    if (teamText) (await staffChats(db, team)).forEach((c) => tasks.push(tgSend(c, teamText)));

    if (event === 'approved') {
      const items = await itemsOf(db, order.id);

      // 3. Delivery staff: ready to deliver
      const delText =
        `🚚 Ready for delivery: ${order.order_no}\n` +
        `${order.customer_name} · ${order.phone}\n` +
        `${DELIVERY[order.delivery_type] || order.delivery_type}: ${whereTo(order)}\n` +
        `${items.map(itemLine).join('\n')}\n` +
        `${SITE_URL}/admin/delivery`;
      (await staffChats(db, ['delivery'])).forEach((c) => tasks.push(tgSend(c, delText)));

      // 4. Each shop / café: only their own items, once payment is confirmed
      const byVendor = {};
      items.forEach((i) => {
        if (i.vendor_id) (byVendor[i.vendor_id] = byVendor[i.vendor_id] || []).push(i);
      });
      const vendorIds = Object.keys(byVendor);
      if (vendorIds.length) {
        const { data: shopStaff } = await db
          .from('profiles')
          .select('vendor_id,telegram_chat_id')
          .eq('role', 'shop_staff')
          .eq('is_active', true)
          .in('vendor_id', vendorIds)
          .not('telegram_chat_id', 'is', null);
        (shopStaff || []).forEach((p) => {
          const list = byVendor[p.vendor_id] || [];
          const text = `🔔 New paid order ${order.order_no} for ${list[0]?.vendor_name || 'your shop'}\nPlease prepare:\n${list.map(itemLine).join('\n')}\nDelivery: ${DELIVERY[order.delivery_type] || order.delivery_type}`;
          tasks.push(tgSend(p.telegram_chat_id, text));
        });
      }
    }

    await Promise.all(tasks);
  } catch (e) {
    console.error('Telegram notify error', e);
  }
}

// Tell the Goshi MV team about new customer feedback.
export async function notifyFeedback(order, rating, comment) {
  try {
    if (!botToken() || !order) return;
    const db = adminDb();
    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
    const text = `⭐ Feedback for ${order.order_no} from ${order.customer_name}\n${stars} (${rating}/5)${comment ? `\n“${comment}”` : ''}\n${adminLink(order)}`;
    const chats = await staffChats(db, ['super_admin', 'manager', 'order_staff']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram feedback notify error', e);
  }
}

// ---------- Goshi Delivery ----------
const gdLink = (r) => `${SITE_URL}/delivery/${r.request_no}?t=${r.access_token}`;
const gdAdminLink = (r) => `${SITE_URL}/admin/goshi-delivery/${r.id}`;
const gdRoute = (r) =>
  `📍 From: ${r.pickup_address}, ${r.pickup_island}${r.pickup_contact_phone ? ` (${[r.pickup_contact_name, r.pickup_contact_phone].filter(Boolean).join(' ')})` : ''}\n` +
  `🏁 To: ${r.dropoff_address}, ${r.dropoff_island} (${r.dropoff_contact_name} ${r.dropoff_contact_phone})\n` +
  `📦 ${r.item_description}`;

// Link a customer opens to follow a Goshi Delivery request on Telegram.
export function deliveryStartLink(username, r) {
  if (!username || !r) return '';
  return `https://t.me/${username}?start=d_${String(r.access_token).replace(/-/g, '')}`;
}

/**
 * Telegram messages for a Goshi Delivery request. `event` is one of:
 * requested, accepted, fee_updated, picked_up, delivered, slip_uploaded, completed, cancelled.
 * Never throws.
 */
export async function notifyGoshiDelivery(r, event) {
  try {
    if (!botToken() || !r) return;
    const db = adminDb();
    const tasks = [];
    const fee = r.delivery_fee !== null && r.delivery_fee !== undefined ? `MVR ${num(r.delivery_fee)}` : '';

    // 1. Customer
    const customer = {
      accepted: `Goshi Delivery: Request ${r.request_no} is accepted. Delivery charge: ${fee}, to pay after delivery. We will collect your item soon.\n${gdLink(r)}`,
      fee_updated: `Goshi Delivery: The delivery charge for ${r.request_no} is now ${fee}.\n${gdLink(r)}`,
      picked_up: `Goshi Delivery: We have collected your item for ${r.request_no}. It is on the way to ${r.dropoff_island}.`,
      delivered: `Goshi Delivery: Your item for ${r.request_no} has been delivered. Please pay ${fee} by bank transfer (upload your receipt here) or in cash to our delivery person:\n${gdLink(r)}`,
      completed: `Goshi Delivery: Payment received for ${r.request_no}. Thank you for using Goshi Delivery!`,
      cancelled: `Goshi Delivery: Request ${r.request_no} was cancelled${r.cancel_reason ? `: ${r.cancel_reason}` : ''}. Contact us if you need help.`,
    }[event];
    if (customer && r.telegram_chat_id) tasks.push(tgSend(r.telegram_chat_id, customer));

    // 2. Goshi MV team
    let team = '';
    if (event === 'requested') team = `🛵 New Goshi Delivery request ${r.request_no}\n${r.customer_name} · ${r.phone}\n${gdRoute(r)}${r.preferred_time ? `\n🕒 ${r.preferred_time}` : ''}\n⚠️ Set the delivery charge.\n${gdAdminLink(r)}`;
    if (event === 'slip_uploaded') team = `🧾 Payment slip uploaded for ${r.request_no} (${fee})\n${r.customer_name}. Please check and confirm.\n${gdAdminLink(r)}`;
    if (team) (await staffChats(db, ['super_admin', 'manager', 'order_staff'])).forEach((c) => tasks.push(tgSend(c, team)));

    // 3. Delivery staff: a new job once accepted
    if (event === 'accepted') {
      const job = `🛵 Goshi Delivery job ${r.request_no}\n${gdRoute(r)}${r.preferred_time ? `\n🕒 ${r.preferred_time}` : ''}\nCharge ${fee} (customer pays after delivery)\n${gdAdminLink(r)}`;
      (await staffChats(db, ['delivery'])).forEach((c) => tasks.push(tgSend(c, job)));
    }

    await Promise.all(tasks);
  } catch (e) {
    console.error('Telegram Goshi Delivery notify error', e);
  }
}

// ---------- Tulip (Temu ordering partner) ----------
const tlLink = (r) => `${SITE_URL}/tulip/${r.request_no}?t=${r.access_token}`;
const tlAdminLink = (r) => `${SITE_URL}/admin/tulip/${r.id}`;

/**
 * Telegram messages for a Tulip request. `event` is one of:
 * requested, quoted, slip_uploaded, slip_rejected, paid, ordered, arrived, delivered, cancelled.
 * Customers get their own updates; Tulip Staff get new requests and receipts. Never throws.
 */
export async function notifyTulip(r, event) {
  try {
    if (!botToken() || !r) return;
    const db = adminDb();
    const tasks = [];
    const total = r.total !== null && r.total !== undefined ? `MVR ${num(r.total)}` : '';

    const customer = {
      quoted: `🌷 Tulip: The price for your Temu request ${r.request_no} is ready. Total ${total}. Please pay and upload your receipt to confirm:\n${tlLink(r)}`,
      slip_rejected: `🌷 Tulip: Your receipt for ${r.request_no} was not accepted${r.slip_note ? `: ${r.slip_note}` : ''}. Please upload a new one:\n${tlLink(r)}`,
      paid: `🌷 Tulip: Payment confirmed for ${r.request_no}. We will place your Temu order now.`,
      ordered: `🌷 Tulip: Your items for ${r.request_no} are ordered on Temu.${r.eta ? ` Expected arrival: ${r.eta}.` : ''}`,
      arrived: `🌷 Tulip: Your Temu items for ${r.request_no} have arrived. We will deliver them to you soon.`,
      delivered: `🌷 Tulip: ${r.request_no} delivered. Thank you for ordering with Tulip!`,
      cancelled: `🌷 Tulip: Request ${r.request_no} was cancelled${r.cancel_reason ? `: ${r.cancel_reason}` : ''}.`,
    }[event];
    if (customer && r.telegram_chat_id) tasks.push(tgSend(r.telegram_chat_id, customer));

    let staff = '';
    if (event === 'requested') staff = `🌷 New Tulip request ${r.request_no}\n${r.customer_name} · ${r.phone}\n${r.address}, ${r.island}\n${r.item_count || ''} item(s). Please check prices and send the total.\n${tlAdminLink(r)}`;
    if (event === 'slip_uploaded') staff = `🧾 Tulip receipt uploaded for ${r.request_no} (${total})\n${r.customer_name}. Please check and confirm.\n${tlAdminLink(r)}`;
    if (staff) (await staffChats(db, ['tulip_staff'])).forEach((c) => tasks.push(tgSend(c, staff)));

    await Promise.all(tasks);
  } catch (e) {
    console.error('Telegram Tulip notify error', e);
  }
}

// ---------- Donations ----------
// Tell the Super Admin about a new contribution. Never throws.
export async function notifyDonation(d) {
  try {
    if (!botToken() || !d) return;
    const db = adminDb();
    const text = `♥ New support for Goshi MV: MVR ${num(d.amount)}\nFrom: ${d.name || 'Anonymous'}${d.phone ? ` · ${d.phone}` : ''}${d.message ? `\n“${d.message}”` : ''}\nPlease check the receipt.\n${SITE_URL}/admin/donations`;
    const chats = await staffChats(db, ['super_admin']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram donation notify error', e);
  }
}

// Giveaway: a new item to approve, or someone asking for an item.
export async function notifyGiveaway(g) {
  try {
    if (!botToken() || !g) return;
    const db = adminDb();
    const text = `🎁 New giveaway item to approve: GA-${g.item_no}\n${g.title}\nFrom: ${g.giver_name} · ${g.giver_phone}${g.island ? ` · ${g.island}` : ''}\n${SITE_URL}/admin/giveaway/${g.id}`;
    const chats = await staffChats(db, ['super_admin', 'manager']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram giveaway notify error', e);
  }
}

export async function notifyGiveawayRequest(g, r) {
  try {
    if (!botToken() || !g || !r) return;
    const db = adminDb();
    const text = `🙋 Someone would like GA-${g.item_no} (${g.title})\n${r.name} · ${r.phone}${r.message ? `\n“${r.message}”` : ''}\nGiver: ${g.giver_name} · ${g.giver_phone}\n${SITE_URL}/admin/giveaway/${g.id}`;
    const chats = await staffChats(db, ['super_admin', 'manager']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram giveaway request notify error', e);
  }
}

// Marketplace: a new listing to approve, or a buyer asking about a listing.
export async function notifyMarket(l, r) {
  try {
    if (!botToken() || !l) return;
    const db = adminDb();
    const text = r
      ? `🛍️ Buyer for MK-${l.listing_no} (${l.title}, MVR ${l.price})\n${r.name} · ${r.phone}${r.message ? `\n“${r.message}”` : ''}\nSeller: ${l.seller_name} · ${l.seller_phone}\n${SITE_URL}/admin/market/${l.id}`
      : `🛍️ New Marketplace listing to approve: MK-${l.listing_no}\n${l.title} · MVR ${l.price}\nSeller: ${l.seller_name} · ${l.seller_phone}\n${SITE_URL}/admin/market/${l.id}`;
    const chats = await staffChats(db, ['super_admin', 'manager']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram market notify error', e);
  }
}

// Pre-orders: a new item to approve, or a new paid pre-order to check.
export async function notifyPreorder(item, order) {
  try {
    if (!botToken() || !item) return;
    const db = adminDb();
    const text = order
      ? `📦 New pre-order PO-${order.order_no}: ${order.qty} × ${item.title}\nMVR ${order.amount} paid, receipt attached, please check\n${order.name} · ${order.phone}\n${SITE_URL}/admin/preorders/${item.id}`
      : `📦 New pre-order item to approve: PI-${item.item_no}\n${item.title} · MVR ${item.price}\nFrom: ${item.seller_name} · ${item.seller_phone}\n${SITE_URL}/admin/preorders/${item.id}`;
    const chats = await staffChats(db, ['super_admin', 'manager']);
    await Promise.all(chats.map((c) => tgSend(c, text)));
  } catch (e) {
    console.error('Telegram pre-order notify error', e);
  }
}
