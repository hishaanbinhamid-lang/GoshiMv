import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { formatDate, mvr } from '@/lib/utils';
import { TL_STATUS, TL_FLOW, TL_FLOW_LABEL, flowIndex } from '@/lib/tulip';
import { botUsername } from '@/lib/telegram';
import TulipLogo from '@/components/TulipLogo';
import SlipUpload from '@/components/SlipUpload';
import AutoRefresh from '@/components/AutoRefresh';
import CopyButton from '@/components/CopyButton';
import TulipTrackForm from '@/components/TulipTrackForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your Tulip request', robots: { index: false } };

export default async function TulipRequestPage({ params, searchParams }) {
  const { requestNo } = await params;
  const { t, new: isNew } = await searchParams;
  const db = adminDb();
  const { data: req } = await db.from('tulip_requests').select('*').eq('request_no', requestNo).maybeSingle();

  if (!req || !t || t !== req.access_token) {
    return (
      <div className="container-x mt-10 max-w-md space-y-4">
        <TulipLogo />
        <h1 className="text-3xl">Track your Tulip request</h1>
        <p className="text-sm text-mute">Enter your request number and phone number to see this request.</p>
        <TulipTrackForm defaultNo={requestNo} />
      </div>
    );
  }

  const [{ data: items }, { data: log }, settings] = await Promise.all([
    db.from('tulip_items').select('*').eq('request_id', req.id).order('sort_order'),
    db.from('tulip_log').select('*').eq('request_id', req.id).order('created_at'),
    getSettings(),
  ]);
  const photos = await Promise.all(
    (items || []).map(async (it) => {
      if (!it.image_path) return null;
      const { data } = await db.storage.from('tulip').createSignedUrl(it.image_path, 60 * 60);
      return data?.signedUrl || null;
    })
  );
  const banks = (settings.tulip && settings.tulip.bank_accounts) || [];
  const tgUser = await botUsername(settings);
  const tgLink = tgUser && !['delivered', 'cancelled'].includes(req.status) ? `https://t.me/${tgUser}?start=t_${String(req.access_token).replace(/-/g, '')}` : '';
  const st = TL_STATUS[req.status] || { label: req.status, tone: '' };
  const current = flowIndex(req.status);
  const quoted = req.total !== null;
  const canPay = ['quoted', 'slip_uploaded'].includes(req.status);

  return (
    <div className="container-x mt-8">
      {!['delivered', 'cancelled'].includes(req.status) && <AutoRefresh seconds={30} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <TulipLogo size="text-2xl" />
          <h1 className="mt-3 text-3xl md:text-4xl">{req.request_no}</h1>
          <p className="mt-1 text-xs text-mute">Sent {formatDate(req.created_at)}</p>
        </div>
        <span className={`badge ${st.tone}`}>{st.label}</span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {isNew && req.status === 'requested' && (
            <section className="rounded-2xl border p-6" style={{ borderColor: '#E0456B' }}>
              <h2 className="text-2xl">Request received. Thank you!</h2>
              <p className="mt-2 text-sm text-mute">Tulip will check your items and send you the total price. Keep this page link, or turn on Telegram updates.</p>
            </section>
          )}

          {req.status === 'cancelled' && (
            <section className="rounded-2xl border border-red-300 bg-red-50 p-6 text-red-800">
              <h2 className="text-2xl">Request cancelled</h2>
              {req.cancel_reason && <p className="mt-2 text-sm">Reason: {req.cancel_reason}</p>}
            </section>
          )}

          {canPay && (
            <section className="rounded-2xl p-6" style={{ background: '#FFF1F3' }}>
              <h2 className="text-2xl">{req.status === 'slip_uploaded' ? 'Receipt received' : 'Pay to confirm your order'}</h2>
              {req.slip_note && req.status === 'quoted' && (
                <p className="mt-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">Your last receipt was not accepted: {req.slip_note}</p>
              )}
              {req.status === 'slip_uploaded' ? (
                <p className="mt-2 text-sm text-mute">Thank you! Tulip is checking your payment. You can upload a different receipt if needed.</p>
              ) : (
                <p className="mt-2 text-sm text-mute">
                  Transfer <strong className="text-ink">{mvr(req.total)}</strong> with <strong className="text-ink">{req.request_no}</strong> as the reference, then upload your receipt. Tulip orders your items after the payment is confirmed.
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
                {banks.length === 0 && <p className="text-sm text-mute">Tulip will share its bank details with you. Please contact Tulip.</p>}
              </div>
              <SlipUpload kind="tulip" orderNo={req.request_no} token={req.access_token} hasSlip={req.status === 'slip_uploaded'} />
            </section>
          )}

          {req.eta && ['paid', 'ordered'].includes(req.status) && <p className="rounded-xl border border-line p-4 text-sm"><strong>Expected arrival:</strong> {req.eta}</p>}
          {req.customer_note && <p className="rounded-xl border border-line p-4 text-sm"><strong>Note from Tulip:</strong> {req.customer_note}</p>}

          <section className="card">
            <h2 className="border-b border-line px-5 py-4 text-xl">Your items</h2>
            <ul className="divide-y divide-line">
              {(items || []).map((it, i) => (
                <li key={it.id} className={`flex gap-4 p-4 ${it.available ? '' : 'opacity-60'}`}>
                  {photos[i] ? (
                    <img src={photos[i]} alt={`Item ${i + 1}`} className="h-20 w-20 flex-none rounded-lg border border-line object-cover" />
                  ) : (
                    <div className="flex h-20 w-20 flex-none items-center justify-center rounded-lg bg-sand text-xs text-mute">No photo</div>
                  )}
                  <div className="min-w-0 flex-1 text-sm">
                    <a href={it.link} target="_blank" rel="noopener noreferrer" className="block truncate font-medium underline">Item {i + 1} link</a>
                    <p className="mt-1 text-mute">Qty {it.quantity}{it.size ? ` · Size ${it.size}` : ''}{it.color ? ` · ${it.color}` : ''}</p>
                    {it.notes && <p className="text-mute">{it.notes}</p>}
                    {!it.available && <p className="font-medium text-red-700">Not available</p>}
                  </div>
                  {quoted && it.available && it.unit_price !== null && <p className="whitespace-nowrap text-sm font-semibold">{mvr(it.unit_price * it.quantity)}</p>}
                </li>
              ))}
            </ul>
            {quoted && (
              <div className="space-y-1 border-t border-line p-4 text-sm">
                <div className="flex justify-between"><span className="text-mute">Items</span><span>{mvr(req.items_total)}</span></div>
                <div className="flex justify-between"><span className="text-mute">Shipping</span><span>{mvr(req.shipping_fee)}</span></div>
                <div className="flex justify-between"><span className="text-mute">Service</span><span>{mvr(req.service_fee)}</span></div>
                <div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{mvr(req.total)}</span></div>
              </div>
            )}
          </section>

          <section className="card p-5 text-sm">
            <h2 className="mb-2 text-xl">Delivery to</h2>
            <p>{req.customer_name} · {req.phone}</p>
            <p className="text-mute">{req.address}, {req.island}</p>
            {req.notes && <p className="mt-2 text-mute">Note: {req.notes}</p>}
          </section>
        </div>

        <aside className="space-y-6">
          {tgLink && (req.telegram_chat_id ? (
            <p className="rounded-xl border border-line p-4 text-sm">✓ You&apos;ll get updates for this request on Telegram.</p>
          ) : (
            <section className="rounded-2xl bg-[#229ED9] p-5 text-white">
              <h2 className="text-xl">Get updates on Telegram</h2>
              <p className="mt-1 text-sm text-white/85">We&apos;ll message you when your price is ready, when we order and when it arrives.</p>
              <a href={tgLink} target="_blank" rel="noopener" className="mt-3 inline-block rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#229ED9]">Open Telegram &amp; tap Start</a>
            </section>
          ))}

          {req.status !== 'cancelled' && (
            <section className="card p-5">
              <h2 className="mb-4 text-xl">Status</h2>
              <ol className="relative space-y-5 border-l border-line pl-6">
                {TL_FLOW.map((s, i) => {
                  const done = i <= current;
                  const when = [...(log || [])].reverse().find((l) => l.to_status === s && l.from_status !== s);
                  return (
                    <li key={s} className="relative">
                      <span className="absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border" style={done ? { background: '#E0456B', borderColor: '#E0456B' } : { background: '#fff' }}>
                        {done && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <p className={`text-sm ${done ? 'font-semibold' : 'text-mute'}`}>{TL_FLOW_LABEL[s]}</p>
                      {when && <p className="text-xs text-mute">{formatDate(when.created_at)}</p>}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          <Link href="/tulip" className="btn-light w-full">New Temu request</Link>
        </aside>
      </div>
    </div>
  );
}
