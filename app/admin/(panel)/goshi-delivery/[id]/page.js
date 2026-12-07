import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm, can } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr, num, SITE_URL } from '@/lib/utils';
import { GD_STATUS, GD_PAYMENT, ITEM_SIZES } from '@/lib/goshiDelivery';
import { gdSetFeeAction, gdStatusAction, gdPaymentAction, gdCancelAction, gdNotesAction } from '../../../delivery-actions';

export const dynamic = 'force-dynamic';

export default async function GoshiDeliveryDetail({ params }) {
  const admin = await requirePerm('goshi_delivery');
  const { id } = await params;
  const db = adminDb();
  const { data: r } = await db.from('delivery_requests').select('*').eq('id', id).maybeSingle();
  if (!r) notFound();

  const [{ data: log }, { data: slips }] = await Promise.all([
    db.from('delivery_request_log').select('*').eq('request_id', id).order('created_at', { ascending: false }),
    db.from('delivery_slips').select('*').eq('request_id', id).order('uploaded_at', { ascending: false }),
  ]);
  const staffIds = [...new Set((log || []).map((l) => l.changed_by).filter(Boolean))];
  const { data: staff } = staffIds.length ? await db.from('profiles').select('id,full_name,email').in('id', staffIds) : { data: [] };
  const staffName = (uid) => {
    const p = (staff || []).find((x) => x.id === uid);
    return p ? p.full_name || p.email : 'Staff';
  };
  const slipUrls = await Promise.all(
    (slips || []).map(async (s) => {
      const { data } = await db.storage.from('receipts').createSignedUrl(s.path, 60 * 30);
      return { ...s, url: data?.signedUrl };
    })
  );

  const st = GD_STATUS[r.status] || { label: r.status, tone: '' };
  const back = `/admin/goshi-delivery/${id}`;
  const link = `${SITE_URL}/delivery/${r.request_no}?t=${r.access_token}`;
  const msg = encodeURIComponent(
    `Hi ${r.customer_name}, this is Goshi Delivery about your request ${r.request_no}${r.delivery_fee !== null ? ` (delivery charge MVR ${num(r.delivery_fee)})` : ''}. Details: ${link}`
  );
  const canFee = ['requested', 'accepted', 'picked_up'].includes(r.status) && can(admin.role, 'edit_order');
  const canMove = can(admin.role, 'delivery');
  const canPay = r.status === 'delivered' && (can(admin.role, 'approve') || can(admin.role, 'delivery'));
  const canCancel = ['requested', 'accepted', 'picked_up'].includes(r.status) && can(admin.role, 'approve');
  const Hidden = () => (<><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /></>);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/goshi-delivery" className="text-sm text-mute hover:text-ink">← Goshi Delivery</Link>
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
          <section className="card space-y-4 p-5">
            <h2 className="font-sans text-sm font-semibold">Actions</h2>

            {canFee && (
              <form action={gdSetFeeAction} className="flex flex-wrap items-end gap-2 rounded-lg bg-sand p-3">
                <Hidden />
                <div>
                  <label className="label">Delivery charge (MVR)</label>
                  <input name="fee" type="number" step="0.01" min="0" required defaultValue={r.delivery_fee ?? ''} className="input w-40" />
                </div>
                <button className="btn-dark">{r.delivery_fee === null ? 'Set charge & accept' : 'Update charge'}</button>
                {r.delivery_fee === null && <p className="w-full text-xs text-mute">Setting the charge accepts the request and tells the customer (Telegram, if connected). Delivery staff get the job.</p>}
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {r.status === 'accepted' && canMove && (
                <form action={gdStatusAction}><Hidden /><input type="hidden" name="action" value="pickup" /><button className="btn-dark">📦 Mark picked up</button></form>
              )}
              {r.status === 'picked_up' && canMove && (
                <form action={gdStatusAction}><Hidden /><input type="hidden" name="action" value="deliver" /><button className="btn-dark">✓ Mark delivered</button></form>
              )}
              {canPay && (
                <>
                  <form action={gdPaymentAction}><Hidden /><input type="hidden" name="method" value="transfer" /><button className="btn-dark">✓ Bank transfer received</button></form>
                  <form action={gdPaymentAction}><Hidden /><input type="hidden" name="method" value="cash" /><button className="btn-light">✓ Cash received</button></form>
                </>
              )}
            </div>
            {r.status === 'requested' && !canFee && <p className="text-xs text-mute">Waiting for staff to set the delivery charge.</p>}
            {['accepted', 'picked_up'].includes(r.status) && !canMove && <p className="text-xs text-mute">Delivery staff will update this request.</p>}
            {r.status === 'delivered' && <p className="text-sm">Payment: <b>{GD_PAYMENT[r.payment_status]}</b>. Total to collect: <b>{mvr(r.delivery_fee)}</b></p>}
            {r.status === 'completed' && <p className="text-sm">Completed. Paid {r.paid_method === 'cash' ? 'in cash' : 'by bank transfer'}{r.paid_at ? ` on ${formatDate(r.paid_at)}` : ''}.</p>}
            {r.status === 'cancelled' && <p className="text-sm text-red-700">Cancelled: {r.cancel_reason}</p>}

            {canCancel && (
              <form action={gdCancelAction} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <Hidden />
                <div className="min-w-60 flex-1">
                  <label className="label">Cancel reason (shown to customer)</label>
                  <input name="reason" required className="input" list="gd-reasons" placeholder="e.g. No ferry to that island today" />
                  <datalist id="gd-reasons">
                    <option value="We cannot deliver to that island at the moment" />
                    <option value="Could not reach the pickup contact" />
                    <option value="Item was not ready for pickup" />
                    <option value="Cancelled at the customer's request" />
                  </datalist>
                </div>
                <button className="btn-danger">Cancel request</button>
              </form>
            )}
          </section>

          <section className="card">
            <h2 className="border-b border-line p-4 font-sans text-sm font-semibold">Delivery details</h2>
            <div className="grid gap-5 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">📍 Pick up from</p>
                <p className="mt-1 font-medium">{r.pickup_island}</p>
                <p>{r.pickup_address}</p>
                {r.pickup_contact_name && <p>{r.pickup_contact_name}</p>}
                {r.pickup_contact_phone && <a href={`tel:${r.pickup_contact_phone}`} className="underline">{r.pickup_contact_phone}</a>}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">🏁 Deliver to</p>
                <p className="mt-1 font-medium">{r.dropoff_island}</p>
                <p>{r.dropoff_address}</p>
                <p>{r.dropoff_contact_name}</p>
                <a href={`tel:${r.dropoff_contact_phone}`} className="underline">{r.dropoff_contact_phone}</a>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">📦 Item</p>
                <p className="mt-1">{r.item_description}</p>
                {r.item_size && <p className="text-mute">{ITEM_SIZES[r.item_size]}</p>}
                {r.preferred_time && <p className="mt-2"><span className="text-mute">Preferred time:</span> {r.preferred_time}</p>}
                {r.notes && <p className="mt-1"><span className="text-mute">Customer notes:</span> {r.notes}</p>}
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">Payment slip{slipUrls.length > 1 ? 's' : ''}</h2>
            {slipUrls.length === 0 ? (
              <p className="text-sm text-mute">No receipt uploaded. The customer can upload one after delivery, or pay cash.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {slipUrls.map((s, i) => (
                  <div key={s.id} className="rounded-lg border border-line p-2">
                    <p className="mb-2 text-xs text-mute">{i === 0 ? 'Latest · ' : ''}{formatDate(s.uploaded_at)}</p>
                    {s.mime === 'application/pdf' ? (
                      <a href={s.url} target="_blank" className="btn-light w-full">Open PDF receipt</a>
                    ) : (
                      <a href={s.url} target="_blank"><img src={s.url} alt="Payment slip" className="max-h-96 w-full rounded object-contain" /></a>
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
            <p className="mt-3 text-xs text-mute">Charge</p>
            <p className="text-lg font-semibold">{r.delivery_fee === null ? 'Not set' : mvr(r.delivery_fee)}</p>
            <p className="mt-2 text-xs text-mute">{r.telegram_chat_id ? '✓ Gets Telegram updates' : 'Not following on Telegram'}</p>
            <a href={link} target="_blank" className="mt-2 block text-xs underline">Customer&apos;s page ↗</a>
          </section>

          <form action={gdNotesAction} className="card space-y-3 p-5">
            <Hidden />
            <div>
              <label className="label">Note to customer (shown on their page)</label>
              <textarea name="customer_note" defaultValue={r.customer_note || ''} rows={2} className="input" placeholder="e.g. Sending on the 3pm ferry" />
            </div>
            <div>
              <label className="label">Internal note (staff only)</label>
              <textarea name="internal_note" defaultValue={r.internal_note || ''} rows={2} className="input" />
            </div>
            <button className="btn-light w-full">Save notes</button>
          </form>

          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">History</h2>
            <ul className="space-y-3 text-sm">
              {(log || []).map((l) => (
                <li key={l.id}>
                  <p>{l.note || (GD_STATUS[l.to_status] || {}).label}</p>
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
