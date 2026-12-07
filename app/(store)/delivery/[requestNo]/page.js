import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { formatDate, mvr } from '@/lib/utils';
import { GD_STATUS, GD_FLOW, GD_PAYMENT, ITEM_SIZES } from '@/lib/goshiDelivery';
import { botUsername } from '@/lib/telegram';
import SlipUpload from '@/components/SlipUpload';
import AutoRefresh from '@/components/AutoRefresh';
import CopyButton from '@/components/CopyButton';
import DeliveryTrackForm from '@/components/DeliveryTrackForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your Goshi Delivery request', robots: { index: false } };

export default async function DeliveryRequestPage({ params, searchParams }) {
  const { requestNo } = await params;
  const { t, new: isNew } = await searchParams;
  const db = adminDb();
  const { data: req } = await db.from('delivery_requests').select('*').eq('request_no', requestNo).maybeSingle();

  if (!req || !t || t !== req.access_token) {
    return (
      <div className="container-x mt-10 max-w-md space-y-4">
        <h1 className="text-3xl">Track your Goshi Delivery</h1>
        <p className="text-sm text-mute">Enter your request number and phone number to see this request.</p>
        <DeliveryTrackForm defaultNo={requestNo} />
      </div>
    );
  }

  const [{ data: log }, settings] = await Promise.all([
    db.from('delivery_request_log').select('*').eq('request_id', req.id).order('created_at'),
    getSettings(),
  ]);
  const banks = settings.bank_accounts || [];
  const tgUser = await botUsername(settings);
  const tgLink = tgUser && !['completed', 'cancelled'].includes(req.status) ? `https://t.me/${tgUser}?start=d_${String(req.access_token).replace(/-/g, '')}` : '';
  const st = GD_STATUS[req.status] || { label: req.status, tone: 'border-line' };
  const current = GD_FLOW.indexOf(req.status);
  const canPay = req.status === 'delivered' && req.delivery_fee !== null;

  return (
    <div className="container-x mt-8">
      {!['completed', 'cancelled'].includes(req.status) && <AutoRefresh seconds={30} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-mute">Goshi Delivery request</p>
          <h1 className="text-3xl md:text-4xl">{req.request_no}</h1>
          <p className="mt-1 text-xs text-mute">Sent {formatDate(req.created_at)}</p>
        </div>
        <span className={`badge ${st.tone}`}>{st.label}</span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {isNew && req.status === 'requested' && (
            <section className="rounded-2xl border border-ink p-6">
              <h2 className="text-2xl">Request received. Thank you!</h2>
              <p className="mt-2 text-sm text-mute">
                We&apos;ll check your request and send you the delivery charge. Keep this page link, or turn on Telegram updates so we can message you.
              </p>
            </section>
          )}

          {req.status === 'cancelled' && (
            <section className="rounded-2xl border border-red-300 bg-red-50 p-6 text-red-800">
              <h2 className="text-2xl">Request cancelled</h2>
              {req.cancel_reason && <p className="mt-2 text-sm">Reason: {req.cancel_reason}</p>}
            </section>
          )}

          {/* Charge */}
          {req.status !== 'cancelled' && (
            <section className="card p-6">
              <p className="text-sm text-mute">Delivery charge</p>
              <p className="mt-1 text-3xl font-semibold">{req.delivery_fee === null ? 'Being confirmed' : mvr(req.delivery_fee)}</p>
              <p className="mt-2 text-sm text-mute">
                {req.delivery_fee === null
                  ? 'We will tell you the charge before we collect your item.'
                  : req.status === 'completed'
                    ? `Paid${req.paid_method === 'cash' ? ' in cash' : ' by bank transfer'}. Thank you!`
                    : 'You pay this after your item is delivered.'}
              </p>
            </section>
          )}

          {/* Payment, after delivery */}
          {canPay && (
            <section className="rounded-2xl bg-sand p-6">
              <h2 className="text-2xl">{req.payment_status === 'slip_uploaded' ? 'Receipt received' : 'Pay for your delivery'}</h2>
              {req.payment_status === 'slip_uploaded' ? (
                <p className="mt-2 text-sm text-mute">Thank you! We&apos;re checking your payment. You can upload a different receipt if needed.</p>
              ) : (
                <p className="mt-2 text-sm text-mute">
                  Transfer <strong className="text-ink">{mvr(req.delivery_fee)}</strong> to the account below with <strong className="text-ink">{req.request_no}</strong> as the
                  reference, then upload your receipt. Or pay the amount in cash to our delivery person.
                </p>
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
              <SlipUpload kind="delivery" orderNo={req.request_no} token={req.access_token} hasSlip={req.payment_status === 'slip_uploaded'} />
            </section>
          )}

          {req.customer_note && <p className="rounded-xl border border-line p-4 text-sm"><strong>Note from Goshi MV:</strong> {req.customer_note}</p>}

          <section className="card">
            <h2 className="border-b border-line px-5 py-4 text-xl">Delivery details</h2>
            <div className="grid gap-5 p-5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">Pick up from</p>
                <p className="mt-1 font-medium">{req.pickup_island}</p>
                <p>{req.pickup_address}</p>
                {(req.pickup_contact_name || req.pickup_contact_phone) && <p className="text-mute">{[req.pickup_contact_name, req.pickup_contact_phone].filter(Boolean).join(' · ')}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">Deliver to</p>
                <p className="mt-1 font-medium">{req.dropoff_island}</p>
                <p>{req.dropoff_address}</p>
                <p className="text-mute">{req.dropoff_contact_name} · {req.dropoff_contact_phone}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">Item</p>
                <p className="mt-1">{req.item_description}</p>
                {req.item_size && <p className="text-mute">{ITEM_SIZES[req.item_size]}</p>}
                {req.preferred_time && <p className="mt-2"><span className="text-mute">Preferred time:</span> {req.preferred_time}</p>}
                {req.notes && <p className="mt-1"><span className="text-mute">Notes:</span> {req.notes}</p>}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {tgLink && (req.telegram_chat_id ? (
            <p className="rounded-xl border border-line p-4 text-sm">✓ You&apos;ll get updates for this request on Telegram.</p>
          ) : (
            <section className="rounded-2xl bg-[#229ED9] p-5 text-white">
              <h2 className="text-xl">Get updates on Telegram</h2>
              <p className="mt-1 text-sm text-white/85">We&apos;ll message you with the charge, when your item is picked up and when it&apos;s delivered.</p>
              <a href={tgLink} target="_blank" rel="noopener" className="mt-3 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#229ED9]">Open Telegram &amp; tap Start</a>
            </section>
          ))}

          {req.status !== 'cancelled' && (
            <section className="card p-5">
              <h2 className="mb-4 text-xl">Status</h2>
              <ol className="relative space-y-5 border-l border-line pl-6">
                {GD_FLOW.map((s, i) => {
                  const done = i <= current;
                  const when = [...(log || [])].reverse().find((l) => l.to_status === s && l.from_status !== s);
                  return (
                    <li key={s} className="relative">
                      <span className={`absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${done ? 'border-ink bg-ink' : 'border-line bg-white'}`}>
                        {done && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <p className={`text-sm ${done ? 'font-semibold' : 'text-mute'}`}>{GD_STATUS[s].label}</p>
                      {when && <p className="text-xs text-mute">{formatDate(when.created_at)}</p>}
                    </li>
                  );
                })}
              </ol>
              {req.delivery_fee !== null && <p className="mt-4 text-xs text-mute">Payment: {GD_PAYMENT[req.payment_status]}</p>}
            </section>
          )}
          <Link href="/delivery" className="btn-light w-full">New delivery request</Link>
        </aside>
      </div>
    </div>
  );
}
