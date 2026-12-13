import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr, num, SITE_URL } from '@/lib/utils';
import { TL_STATUS } from '@/lib/tulip';
import { tlQuoteAction, tlPaymentAction, tlStatusAction, tlCancelAction, tlNotesAction } from '../../../tulip-actions';

export const dynamic = 'force-dynamic';

export default async function TulipDetail({ params }) {
  await requirePerm('tulip');
  const { id } = await params;
  const db = adminDb();
  const { data: r } = await db.from('tulip_requests').select('*').eq('id', id).maybeSingle();
  if (!r) notFound();

  const [{ data: items }, { data: log }, { data: slips }] = await Promise.all([
    db.from('tulip_items').select('*').eq('request_id', id).order('sort_order'),
    db.from('tulip_log').select('*').eq('request_id', id).order('created_at', { ascending: false }),
    db.from('tulip_slips').select('*').eq('request_id', id).order('uploaded_at', { ascending: false }),
  ]);
  const sign = async (path) => (path ? (await db.storage.from('tulip').createSignedUrl(path, 60 * 30)).data?.signedUrl : null);
  const photos = await Promise.all((items || []).map((it) => sign(it.image_path)));
  const slipUrls = await Promise.all((slips || []).map(async (s) => ({ ...s, url: await sign(s.path) })));
  const staffIds = [...new Set((log || []).map((l) => l.changed_by).filter(Boolean))];
  const { data: staff } = staffIds.length ? await db.from('profiles').select('id,full_name,email').in('id', staffIds) : { data: [] };
  const staffName = (uid) => {
    const p = (staff || []).find((x) => x.id === uid);
    return p ? p.full_name || p.email : 'Staff';
  };

  const st = TL_STATUS[r.status] || { label: r.status, tone: '' };
  const back = `/admin/tulip/${id}`;
  const link = `${SITE_URL}/tulip/${r.request_no}?t=${r.access_token}`;
  const msg = encodeURIComponent(`Hi ${r.customer_name}, this is Tulip about your Temu request ${r.request_no}${r.total !== null ? ` (total MVR ${num(r.total)})` : ''}. Details: ${link}`);
  const canQuote = ['requested', 'quoted'].includes(r.status);
  const canCancel = ['requested', 'quoted', 'slip_uploaded', 'paid'].includes(r.status);
  const Hidden = () => (<><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /></>);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/tulip" className="text-sm text-mute hover:text-ink">← Tulip requests</Link>
        <div className="flex flex-wrap gap-2">
          <a href={`https://wa.me/960${r.phone}?text=${msg}`} target="_blank" className="btn-light">WhatsApp</a>
          <a href={`viber://forward?text=${msg}`} className="btn-light">Viber</a>
          <a href={`tel:${r.phone}`} className="btn-light">Call customer</a>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{r.request_no}</h1>
        <span className={`badge ${st.tone}`}>{st.label}</span>
        <span className="text-sm text-mute">Requested {formatDate(r.created_at)}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items + quote */}
          <form action={tlQuoteAction} className="card">
            <Hidden />
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <h2 className="font-sans text-sm font-semibold">Items ({(items || []).length})</h2>
              {canQuote && <p className="text-xs text-mute">Enter the price per item in MVR, then send the total.</p>}
            </div>
            <ul className="divide-y divide-line">
              {(items || []).map((it, i) => (
                <li key={it.id} className="flex flex-wrap gap-4 p-4">
                  {photos[i] ? (
                    <a href={photos[i]} target="_blank"><img src={photos[i]} alt={`Item ${i + 1}`} className="h-24 w-24 rounded-lg border border-line object-cover" /></a>
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-sand text-xs text-mute">No photo</div>
                  )}
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">Item {i + 1}</p>
                    <a href={it.link} target="_blank" rel="noopener noreferrer" className="block break-all text-xs underline">{it.link}</a>
                    <p className="mt-1">Qty <b>{it.quantity}</b>{it.size ? <> · Size <b>{it.size}</b></> : null}{it.color ? <> · Colour <b>{it.color}</b></> : null}</p>
                    {it.notes && <p className="text-mute">“{it.notes}”</p>}
                  </div>
                  {canQuote ? (
                    <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto sm:flex-col sm:items-end">
                      <div>
                        <label className="label">Price each (MVR)</label>
                        <input name={`price_${it.id}`} type="number" step="0.01" min="0" defaultValue={it.unit_price ?? ''} className="input w-32" />
                      </div>
                      <label className="flex items-center gap-2 text-xs"><input type="checkbox" name={`available_${it.id}`} defaultChecked={it.available} className="h-4 w-4 accent-black" /> Available</label>
                    </div>
                  ) : (
                    <p className="text-sm font-semibold">{it.available ? (it.unit_price !== null ? `${mvr(it.unit_price)} × ${it.quantity}` : '') : <span className="text-red-700">Not available</span>}</p>
                  )}
                </li>
              ))}
            </ul>
            {canQuote ? (
              <div className="flex flex-wrap items-end gap-3 border-t border-line bg-sand p-4">
                <div><label className="label">Shipping (MVR)</label><input name="shipping_fee" type="number" step="0.01" min="0" defaultValue={r.shipping_fee ?? ''} className="input w-36" /></div>
                <div><label className="label">Service fee (MVR)</label><input name="service_fee" type="number" step="0.01" min="0" defaultValue={r.service_fee ?? ''} className="input w-36" /></div>
                <button className="btn-dark">{r.status === 'requested' ? 'Send price to customer' : 'Update & resend price'}</button>
                <p className="w-full text-xs text-mute">The total is worked out automatically: items × quantity + shipping + service.</p>
              </div>
            ) : (
              r.total !== null && (
                <div className="space-y-1 border-t border-line p-4 text-sm">
                  <div className="flex justify-between"><span className="text-mute">Items</span><span>{mvr(r.items_total)}</span></div>
                  <div className="flex justify-between"><span className="text-mute">Shipping</span><span>{mvr(r.shipping_fee)}</span></div>
                  <div className="flex justify-between"><span className="text-mute">Service</span><span>{mvr(r.service_fee)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{mvr(r.total)}</span></div>
                </div>
              )
            )}
          </form>

          {/* Next step */}
          <section className="card space-y-4 p-5">
            <h2 className="font-sans text-sm font-semibold">Next step</h2>
            {r.status === 'requested' && <p className="text-sm text-mute">Enter the prices above and send the total to the customer.</p>}
            {r.status === 'quoted' && (
              <div className="space-y-3">
                <p className="text-sm text-mute">Waiting for the customer to pay {mvr(r.total)}.{r.slip_note ? ` Last receipt rejected: ${r.slip_note}` : ''}</p>
                <form action={tlPaymentAction}><Hidden /><input type="hidden" name="action" value="confirm" /><button className="btn-light">Mark as paid (paid another way)</button></form>
              </div>
            )}
            {r.status === 'slip_uploaded' && (
              <div className="flex flex-wrap items-end gap-3">
                <form action={tlPaymentAction}><Hidden /><input type="hidden" name="action" value="confirm" /><button className="btn-dark">✓ Payment received</button></form>
                <form action={tlPaymentAction} className="flex flex-wrap items-end gap-2">
                  <Hidden /><input type="hidden" name="action" value="reject" />
                  <div><label className="label">Or reject the receipt, because…</label><input name="slip_note" required placeholder="e.g. Amount does not match" className="input w-72" /></div>
                  <button className="btn-danger">Reject receipt</button>
                </form>
              </div>
            )}
            {r.status === 'paid' && (
              <form action={tlStatusAction} className="flex flex-wrap items-end gap-2">
                <Hidden /><input type="hidden" name="to" value="ordered" />
                <div><label className="label">Expected arrival (optional)</label><input name="eta" placeholder="e.g. around 20 January" className="input w-64" /></div>
                <button className="btn-dark">Mark as ordered on Temu</button>
              </form>
            )}
            {r.status === 'ordered' && (
              <form action={tlStatusAction}><Hidden /><input type="hidden" name="to" value="arrived" /><button className="btn-dark">Mark as arrived</button></form>
            )}
            {r.status === 'arrived' && (
              <form action={tlStatusAction}><Hidden /><input type="hidden" name="to" value="delivered" /><button className="btn-dark">Mark as delivered</button></form>
            )}
            {r.status === 'delivered' && <p className="text-sm">Completed. Delivered to the customer.</p>}
            {r.status === 'cancelled' && <p className="text-sm text-red-700">Cancelled: {r.cancel_reason}</p>}
            {r.eta && ['ordered', 'arrived'].includes(r.status) && <p className="text-xs text-mute">Expected arrival given: {r.eta}</p>}

            {canCancel && (
              <form action={tlCancelAction} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <Hidden />
                <div className="min-w-60 flex-1">
                  <label className="label">Cancel reason (shown to customer)</label>
                  <input name="reason" required className="input" placeholder="e.g. Items are out of stock on Temu" />
                </div>
                <button className="btn-danger">Cancel request</button>
                {r.status === 'paid' && <p className="w-full text-xs text-red-700">This customer has already paid. Refund them if you cancel.</p>}
              </form>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">Payment receipt{slipUrls.length > 1 ? 's' : ''}</h2>
            {slipUrls.length === 0 ? (
              <p className="text-sm text-mute">No receipt uploaded yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {slipUrls.map((s, i) => (
                  <div key={s.id} className="rounded-lg border border-line p-2">
                    <p className="mb-2 text-xs text-mute">{i === 0 ? 'Latest · ' : ''}{formatDate(s.uploaded_at)}</p>
                    {s.mime === 'application/pdf' ? (
                      <a href={s.url} target="_blank" className="btn-light w-full">Open PDF receipt</a>
                    ) : (
                      <a href={s.url} target="_blank"><img src={s.url} alt="Payment receipt" className="max-h-96 w-full rounded object-contain" /></a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="mb-3 font-sans text-sm font-semibold">Customer</h2>
            <p className="font-medium">{r.customer_name}</p>
            <a href={`tel:${r.phone}`} className="underline">{r.phone}</a>
            <p className="mt-2">{r.address}, {r.island}</p>
            {r.notes && <p className="mt-2 text-mute">Note: {r.notes}</p>}
            <p className="mt-3 text-xs text-mute">{r.telegram_chat_id ? '✓ Gets Telegram updates' : 'Not following on Telegram'}</p>
            <a href={link} target="_blank" className="mt-2 block text-xs underline">Customer&apos;s page ↗</a>
          </section>

          <form action={tlNotesAction} className="card space-y-3 p-5">
            <Hidden />
            <div>
              <label className="label">Note to customer (shown on their page)</label>
              <textarea name="customer_note" defaultValue={r.customer_note || ''} rows={2} className="input" />
            </div>
            <div>
              <label className="label">Internal note (Tulip only)</label>
              <textarea name="internal_note" defaultValue={r.internal_note || ''} rows={2} className="input" placeholder="e.g. Temu order number" />
            </div>
            <button className="btn-light w-full">Save notes</button>
          </form>

          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">History</h2>
            <ul className="space-y-3 text-sm">
              {(log || []).map((l) => (
                <li key={l.id}>
                  <p>{l.note || (TL_STATUS[l.to_status] || {}).label}</p>
                  <p className="text-xs text-mute">{formatDate(l.created_at)} · {l.changed_by ? staffName(l.changed_by) : 'Customer'}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
