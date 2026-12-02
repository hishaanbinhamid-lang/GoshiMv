import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { DELIVERY, formatDate, mvr } from '@/lib/utils';
import StatusBadge, { StatusTimeline } from '@/components/StatusBadge';
import SlipUpload from '@/components/SlipUpload';
import TrackForm from '@/components/TrackForm';
import AutoRefresh from '@/components/AutoRefresh';
import CopyButton from '@/components/CopyButton';
import FeedbackForm from '@/components/FeedbackForm';
import { orderStartLink } from '@/lib/telegram';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your order', robots: { index: false } };

export default async function OrderPage({ params, searchParams }) {
  const { orderNo } = await params;
  const { t } = await searchParams;
  const db = adminDb();
  await db.rpc('expire_unpaid_orders');

  const { data: order } = await db.from('orders').select('*').eq('order_no', orderNo).maybeSingle();
  if (!order || !t || t !== order.access_token) {
    return (
      <div className="container-x mt-10 max-w-md">
        <h1 className="text-3xl">Track your order</h1>
        <p className="mt-2 text-sm text-mute">Enter your order number and phone number to see this order.</p>
        <TrackForm defaultOrderNo={orderNo} />
      </div>
    );
  }

  const [{ data: items }, { data: log }, settings, { data: feedback }] = await Promise.all([
    db.from('order_items').select('*').eq('order_id', order.id),
    db.from('order_status_log').select('*').eq('order_id', order.id).order('created_at'),
    getSettings(),
    db.from('order_feedback').select('rating,comment').eq('order_id', order.id).maybeSingle(),
  ]);

  const groups = {};
  (items || []).forEach((i) => {
    const k = i.vendor_name || 'Other';
    (groups[k] = groups[k] || []).push(i);
  });

  const feePending = order.delivery_fee === null;
  const canUpload = ['pending', 'slip_uploaded'].includes(order.status) && !feePending;
  const a = order.address || {};
  const banks = settings.bank_accounts || [];
  const tgUser = settings.telegram && settings.telegram.username;
  const tgLink = tgUser && !['delivered', 'rejected'].includes(order.status) ? orderStartLink(tgUser, order) : '';

  return (
    <div className="container-x mt-8">
      {!['delivered', 'rejected'].includes(order.status) && <AutoRefresh seconds={30} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-mute">Order</p>
          <h1 className="text-3xl md:text-4xl">{order.order_no}</h1>
          <p className="mt-1 text-xs text-mute">Placed {formatDate(order.created_at)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {order.status === 'delivered' && (
            <section className="rounded-2xl border border-ink p-6">
              {feedback ? (
                <>
                  <h2 className="text-2xl">Thank you for your feedback!</h2>
                  <p className="mt-2 text-2xl text-amber-400">{'★'.repeat(feedback.rating)}<span className="text-line">{'★'.repeat(5 - feedback.rating)}</span></p>
                  {feedback.comment && <p className="mt-2 text-sm text-mute">“{feedback.comment}”</p>}
                </>
              ) : (
                <>
                  <h2 className="text-2xl">How was your order?</h2>
                  <p className="mt-1 text-sm text-mute">Your order was delivered. Please rate it. It helps us and the shops of Nellaidhoo do better.</p>
                  <FeedbackForm orderNo={order.order_no} token={order.access_token} />
                </>
              )}
            </section>
          )}

          {order.status === 'pending' && feePending && (
            <section className="rounded-2xl border border-ink p-6">
              <h2 className="text-2xl">We&apos;re checking the freight charge</h2>
              <p className="mt-2 text-sm text-mute">
                We&apos;re finding the best freight option to {a.island || 'your island'}. We&apos;ll SMS you the final total, and
                then you can pay and upload your receipt here. Keep this page link.
              </p>
            </section>
          )}

          {canUpload && (
            <section className="rounded-2xl bg-sand p-6">
              <h2 className="text-2xl">{order.status === 'pending' ? 'Pay & upload your receipt' : 'Receipt received'}</h2>
              {order.status === 'pending' ? (
                <p className="mt-2 text-sm text-mute">
                  Transfer <strong className="text-ink">{mvr(order.total)}</strong> to the account below and use{' '}
                  <strong className="text-ink">{order.order_no}</strong> as the reference.
                  {order.slip_deadline && <> Please upload your receipt before {formatDate(order.slip_deadline)}, or the order is cancelled automatically.</>}
                </p>
              ) : (
                <p className="mt-2 text-sm text-mute">Thank you! We&apos;re checking your payment. You can upload a different receipt if needed.</p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {banks.map((b, i) => (
                  <div key={i} className="rounded-xl border border-line bg-white p-4">
                    <p className="text-xs uppercase tracking-wide text-mute">{b.bank}</p>
                    <p className="mt-1 font-semibold">{b.name}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-lg tracking-wider">{b.number}</span>
                      <CopyButton text={b.number} />
                    </div>
                    {b.currency && <p className="text-xs text-mute">{b.currency}</p>}
                  </div>
                ))}
              </div>
              <SlipUpload orderNo={order.order_no} token={order.access_token} hasSlip={order.status === 'slip_uploaded'} />
            </section>
          )}

          {order.delivery_note && (
            <p className="rounded-xl border border-line p-4 text-sm"><strong>Delivery note:</strong> {order.delivery_note}</p>
          )}

          <section className="card">
            <h2 className="border-b border-line px-5 py-4 text-xl">Items</h2>
            {Object.entries(groups).map(([vendor, list]) => (
              <div key={vendor} className="border-b border-line px-5 py-3 last:border-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">{vendor}</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {list.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3">
                      <span>{i.qty} × {i.name_snapshot}{i.variant_snapshot ? ` (${i.variant_snapshot})` : ''}</span>
                      <span>{mvr(i.line_total)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="space-y-1 bg-sand px-5 py-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{mvr(order.subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery ({DELIVERY[order.delivery_type]})</span><span>{feePending ? 'To be confirmed' : mvr(order.delivery_fee)}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{mvr(order.total)}</span></div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {tgLink && (
            order.telegram_chat_id ? (
              <p className="rounded-xl border border-line p-4 text-sm">✓ You&apos;ll get updates for this order on Telegram.</p>
            ) : (
              <section className="rounded-2xl bg-[#229ED9] p-5 text-white">
                <h2 className="text-xl">Get updates on Telegram</h2>
                <p className="mt-1 text-sm text-white/85">We&apos;ll message you when your order is approved, on the way and delivered.</p>
                <a href={tgLink} target="_blank" rel="noopener" className="mt-3 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#229ED9]">
                  Open Telegram &amp; tap Start
                </a>
              </section>
            )
          )}
          <section className="card p-5">
            <h2 className="mb-4 text-xl">Status</h2>
            <StatusTimeline status={order.status} log={log || []} />
          </section>
          <section className="card p-5 text-sm">
            <h2 className="mb-3 text-xl">Delivery</h2>
            <p className="font-medium">{DELIVERY[order.delivery_type]}</p>
            <p className="mt-1 text-mute">{order.customer_name} · {order.phone}</p>
            {order.delivery_type === 'doorstep' && <p className="mt-1">{a.house}{a.landmark ? `, ${a.landmark}` : ''}</p>}
            {order.delivery_type === 'boat' && <p className="mt-1">Boat: {a.boat_name} ({a.boat_contact})</p>}
            {order.delivery_type === 'nationwide' && (
              <p className="mt-1">{a.address}, {a.island}, {a.atoll}<br />Receiver: {a.receiver_name} ({a.receiver_phone})</p>
            )}
            {a.notes && <p className="mt-2 text-mute">Note: {a.notes}</p>}
          </section>
          <Link href="/" className="btn-light w-full">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
