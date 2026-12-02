import { adminDb } from './supabase/admin';
import { getSettings } from './settings';
import { SITE_URL, num } from './utils';
import { notifyTelegram } from './telegram';

/**
 * Sends an SMS for an order event (if SMS is turned on in Admin → Settings).
 * Dhiraagu Bulk SMS: when you get your API details, put them in the
 * DHIRAAGU_SMS_* environment variables. If Dhiraagu's API expects a
 * different request format, only the `fetch` call below needs changing.
 */
export async function sendOrderSms(order, template) {
  // Telegram messages go out for every order event, whether or not SMS is turned on.
  await notifyTelegram(order, template);
  try {
    const settings = await getSettings();
    const sms = settings.sms || {};
    if (!sms.enabled) return;
    const tpl = sms.templates && sms.templates[template];
    if (!tpl || !order || !order.phone) return;

    const link = `${SITE_URL}/order/${order.order_no}?t=${order.access_token}`;
    const values = {
      orderNo: order.order_no,
      total: num(order.total),
      fee: num(order.delivery_fee),
      reason: order.rejection_reason || '',
      link,
      name: order.customer_name || '',
    };
    const message = tpl.replace(/\{(\w+)\}/g, (_, k) => (values[k] !== undefined ? values[k] : ''));

    let status = 'skipped';
    let response = 'Dhiraagu SMS API is not configured yet';
    const url = process.env.DHIRAAGU_SMS_API_URL;
    if (url) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.DHIRAAGU_SMS_API_KEY || ''}`,
        },
        body: JSON.stringify({
          username: process.env.DHIRAAGU_SMS_USERNAME || undefined,
          sender: sms.sender || 'Goshi MV',
          to: '960' + order.phone,
          message,
        }),
      });
      status = res.ok ? 'sent' : 'failed';
      response = (await res.text()).slice(0, 500);
    }

    await adminDb().from('sms_log').insert({
      order_id: order.id,
      phone: order.phone,
      template,
      message,
      status,
      provider_response: response,
    });
  } catch (e) {
    console.error('SMS error', e);
  }
}
