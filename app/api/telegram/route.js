import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase/admin';
import { tgSend, webhookSecret, statusText } from '@/lib/telegram';
import { ROLES } from '@/lib/auth';
import { SITE_URL } from '@/lib/utils';
import { GD_STATUS } from '@/lib/goshiDelivery';
import { TL_STATUS } from '@/lib/tulip';

export const dynamic = 'force-dynamic';

// Telegram calls this address whenever someone messages the bot.
export async function POST(request) {
  const secret = webhookSecret();
  if (!secret || request.headers.get('x-telegram-bot-api-secret-token') !== secret) {
    return new NextResponse('Not allowed', { status: 403 });
  }
  try {
    const update = await request.json();
    const msg = update.message;
    if (!msg || !msg.chat || msg.chat.type !== 'private') return NextResponse.json({ ok: true });
    const chatId = msg.chat.id;
    const text = String(msg.text || '').trim();
    const db = adminDb();

    if (text.startsWith('/start')) {
      const param = text.split(/\s+/)[1] || '';

      // Customer following an order: o_<order access token without dashes>
      if (/^o_[0-9a-f]{32}$/i.test(param)) {
        const h = param.slice(2).toLowerCase();
        const token = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
        const { data: order } = await db.from('orders').select('id,order_no,status,access_token').eq('access_token', token).maybeSingle();
        if (!order) {
          await tgSend(chatId, 'Sorry, we could not find that order. Please open your order page on the Goshi MV website and tap the Telegram button again.');
        } else {
          await db.from('orders').update({ telegram_chat_id: chatId }).eq('id', order.id);
          await tgSend(
            chatId,
            `✅ You will now get updates for Goshi MV order ${order.order_no} here.\n\nCurrent status: ${statusText(order.status)}\n${SITE_URL}/order/${order.order_no}?t=${order.access_token}`
          );
        }
        return NextResponse.json({ ok: true });
      }

      // Customer following a Goshi Delivery request: d_<access token without dashes>
      if (/^d_[0-9a-f]{32}$/i.test(param)) {
        const h = param.slice(2).toLowerCase();
        const token = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
        const { data: r } = await db.from('delivery_requests').select('id,request_no,status,access_token,delivery_fee').eq('access_token', token).maybeSingle();
        if (!r) {
          await tgSend(chatId, 'Sorry, we could not find that delivery request. Please open your request page on the Goshi MV website and tap the Telegram button again.');
        } else {
          await db.from('delivery_requests').update({ telegram_chat_id: chatId }).eq('id', r.id);
          await tgSend(
            chatId,
            `✅ You will now get updates for Goshi Delivery request ${r.request_no} here.\n\nCurrent status: ${(GD_STATUS[r.status] || {}).customer || r.status}\n${SITE_URL}/delivery/${r.request_no}?t=${r.access_token}`
          );
        }
        return NextResponse.json({ ok: true });
      }

      // Customer following a Tulip request: t_<access token without dashes>
      if (/^t_[0-9a-f]{32}$/i.test(param)) {
        const h = param.slice(2).toLowerCase();
        const token = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
        const { data: r } = await db.from('tulip_requests').select('id,request_no,status,access_token').eq('access_token', token).maybeSingle();
        if (!r) {
          await tgSend(chatId, 'Sorry, we could not find that Tulip request. Please open your request page and tap the Telegram button again.');
        } else {
          await db.from('tulip_requests').update({ telegram_chat_id: chatId }).eq('id', r.id);
          await tgSend(
            chatId,
            `🌷 You will now get updates for Tulip request ${r.request_no} here.\n\nCurrent status: ${(TL_STATUS[r.status] || {}).customer || r.status}\n${SITE_URL}/tulip/${r.request_no}?t=${r.access_token}`
          );
        }
        return NextResponse.json({ ok: true });
      }

      // Staff connecting their account: s_<one-time code from the admin panel>
      if (/^s_[0-9a-f]{20,40}$/i.test(param)) {
        const code = param.slice(2).toLowerCase();
        const { data: p } = await db.from('profiles').select('id,full_name,role,is_active').eq('telegram_code', code).maybeSingle();
        if (!p || !p.is_active) {
          await tgSend(chatId, 'This connect link has expired. In the Goshi MV admin panel, tap "Telegram alerts" and connect again.');
        } else {
          await db.from('profiles').update({ telegram_chat_id: chatId, telegram_code: null }).eq('id', p.id);
          await tgSend(chatId, `✅ Hi ${p.full_name || ''}! Goshi MV ${ROLES[p.role] || 'staff'} alerts will now come here.`);
        }
        return NextResponse.json({ ok: true });
      }

      await tgSend(chatId, 'Hi! This is the Goshi MV bot.\n\nTo get updates for an order or a Goshi Delivery request, open its page on the Goshi MV website and tap "Get updates on Telegram".');
      return NextResponse.json({ ok: true });
    }

    if (text === '/stop') {
      await db.from('orders').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId);
      await db.from('delivery_requests').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId);
      await db.from('tulip_requests').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId);
      await db.from('profiles').update({ telegram_chat_id: null }).eq('telegram_chat_id', chatId);
      await tgSend(chatId, 'Done. You will not get any more Goshi MV messages here. Press Start again any time to reconnect.');
      return NextResponse.json({ ok: true });
    }

    await tgSend(chatId, 'This bot only sends Goshi MV order updates. For help, please contact Goshi MV directly. Send /stop to turn off messages.');
  } catch (e) {
    console.error('Telegram webhook error', e);
  }
  return NextResponse.json({ ok: true });
}
