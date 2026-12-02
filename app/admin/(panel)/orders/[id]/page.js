import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm, can } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { DELIVERY, formatDate, mvr, num, SITE_URL } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import PrintButton from './PrintButton';
import {
  orderStatusAction,
  rejectOrderAction,
  setDeliveryFeeAction,
  adjustItemAction,
  orderNotesAction,
} from '../../../actions';

export const dynamic = 'force-dynamic';

export default async function OrderDetail({ params }) {
  const admin = await requirePerm('orders');
  const { id } = await params;
  const db = adminDb();
  const { data: order } = await db.from('orders').select('*').eq('id', id).maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: slips }, { data: log }, { data: sms }, { data: feedback }] = await Promise.all([
    db.from('order_items').select('*').eq('order_id', id),
    db.from('payment_slips').select('*').eq('order_id', id).order('uploaded_at', { ascending: false }),
    db.from('order_status_log').select('*').eq('order_id', id).order('created_at', { ascending: false }),
    db.from('sms_log').select('*').eq('order_id', id).order('created_at', { ascending: false }).limit(20),
    db.from('order_feedback').select('*').eq('order_id', id).maybeSingle(),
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

  const groups = {};
  (items || []).forEach((i) => {
    const k = i.vendor_name || 'Other';
    (groups[k] = groups[k] || []).push(i);
  });

  const a = order.address || {};
  const back = `/admin/orders/${id}`;
  const editable = ['pending', 'slip_uploaded'].includes(order.status) && can(admin.role, 'edit_order');
  const link = `${SITE_URL}/order/${order.order_no}?t=${order.access_token}`;
  const msg = encodeURIComponent(
    `Hi ${order.customer_name}, this is Goshi MV about your order ${order.order_no} (total MVR ${num(order.total)}). Track it here: ${link}`
  );

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/orders" className="text-sm text-mute hover:text-ink">← Orders</Link>
        <div className="flex flex-wrap gap-2">
          <a href={`https://wa.me/960${order.phone}?text=${msg}`} target="_blank" className="btn-light">WhatsApp</a>
          <a href={`viber://forward?text=${msg}`} className="btn-light">Viber</a>
          <a href={`tel:${order.phone}`} className="btn-light">Call</a>
          <PrintButton />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{order.order_no}</h1>
        <StatusBadge status={order.status} />
        <span className="text-sm text-mute">Placed {formatDate(order.created_at)}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Actions */}
          <section className="no-print card space-y-4 p-5">
            <h2 className="font-sans text-sm font-semibold">Actions</h2>

            {order.delivery_type === 'nationwide' && ['pending', 'slip_uploaded'].includes(order.status) && can(admin.role, 'edit_order') && (
              <form action={setDeliveryFeeAction} className="flex flex-wrap items-end gap-2 rounded-lg bg-sand p-3">
                <input type="hidden" name="id" value={order.id} />
                <input type="hidden" name="back" value={back} />
                <div>
                  <label className="label">Nationwide delivery charge (freight) MVR</label>
                  <input name="fee" type="number" step="0.01" min="0" required defaultValue={order.delivery_fee ?? ''} className="input w-40" />
                </div>
                <button className="btn-dark">{order.delivery_fee === null ? 'Set charge & SMS customer' : 'Update charge'}</button>
                {order.delivery_fee === null && <p className="w-full text-xs text-red-700">The customer cannot pay until you set this.</p>}
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {['pending', 'slip_uploaded'].includes(order.status) && can(admin.role, 'approve') && order.delivery_fee !== null && (
                <form action={orderStatusAction}>
                  <input type="hidden" name="id" value={order.id} />
                  <input type="hidden" name="action" value="approve" />
                  <input type="hidden" name="back" value={back} />
                  <button className="btn-dark">✓ Approve payment</button>
                </form>
              )}
              {order.status === 'approved' && can(admin.role, 'delivery') && (
                <form action={orderStatusAction}>
                  <input type="hidden" name="id" value={order.id} />
                  <input type="hidden" name="action" value="start" />
                  <input type="hidden" name="back" value={back} />
                  <button className="btn-dark">Start delivery</button>
                </form>
              )}
              {order.status === 'out_for_delivery' && can(admin.role, 'delivery') && (
                <form action={orderStatusAction}>
                  <input type="hidden" name="id" value={order.id} />
                  <input type="hidden" name="action" value="deliver" />
                  <input type="hidden" name="back" value={back} />
                  <button className="btn-dark">Mark delivered</button>
                </form>
              )}
            </div>
            {order.status === 'pending' && order.delivery_fee !== null && (
              <p className="text-xs text-mute">Waiting for the customer&apos;s slip{order.slip_deadline ? ` (auto-cancels ${formatDate(order.slip_deadline)})` : ''}. You can still approve if you confirmed the payment another way.</p>
            )}

            {['pending', 'slip_uploaded'].includes(order.status) && can(admin.role, 'approve') && (
              <form action={rejectOrderAction} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                <input type="hidden" name="id" value={order.id} />
                <input type="hidden" name="back" value={back} />
                <div className="min-w-60 flex-1">
                  <label className="label">Reject reason (shown to customer)</label>
                  <input name="reason" required placeholder="e.g. Amount on slip does not match" className="input" list="reasons" />
                  <datalist id="reasons">
                    <option value="Payment slip is not valid" />
                    <option value="Amount on slip does not match the total" />
                    <option value="Payment not received in our account" />
                    <option value="Items are out of stock" />
                  </datalist>
                </div>
                <button className="btn-danger">Reject order</button>
              </form>
            )}
            {['approved', 'out_for_delivery', 'delivered', 'rejected'].includes(order.status) && !can(admin.role, 'delivery') && order.status !== 'rejected' && order.status !== 'delivered' && (
              <p className="text-xs text-mute">Delivery staff will update this order.</p>
            )}
            {order.status === 'rejected' && <p className="text-sm text-red-700">Rejected: {order.rejection_reason}</p>}
            {order.status === 'delivered' && <p className="text-sm">This order is complete.</p>}
          </section>

          {/* Payment slips */}
          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">Payment slip{slipUrls.length > 1 ? 's' : ''}</h2>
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
                      <a href={s.url} target="_blank" title="Open full size">
                        <img src={s.url} alt="Payment slip" className="max-h-96 w-full rounded object-contain" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Items */}
          <section className="card">
            <h2 className="border-b border-line p-4 font-sans text-sm font-semibold">Items · pickup list</h2>
            {Object.entries(groups).map(([vendor, list]) => (
              <div key={vendor} className="border-b border-line p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide">{vendor} · {list.reduce((s, i) => s + i.qty, 0)} item(s)</p>
                <ul className="space-y-2 text-sm">
                  {list.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>{i.qty} × {i.name_snapshot}{i.variant_snapshot ? ` (${i.variant_snapshot})` : ''} <span className="text-xs text-mute">@ {mvr(i.unit_price)}</span></span>
                      <span className="flex items-center gap-2">
                        {editable && (
                          <form action={adjustItemAction} className="no-print flex items-center gap-1">
                            <input type="hidden" name="order_id" value={order.id} />
                            <input type="hidden" name="item_id" value={i.id} />
                            <input type="hidden" name="back" value={back} />
                            <input name="qty" type="number" min="0" defaultValue={i.qty} className="input w-16 py-1" />
                            <button className="btn-ghost px-2 py-1 text-xs">Update</button>
                          </form>
                        )}
                        <span className="w-24 text-right tabular-nums">{mvr(i.line_total)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {editable && <p className="no-print px-4 pt-3 text-xs text-mute">Set quantity to 0 to remove an item. Stock and totals update automatically.</p>}
            <div className="space-y-1 p-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{mvr(order.subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{order.delivery_fee === null ? 'Not set' : mvr(order.delivery_fee)}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{mvr(order.total)}</span></div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {feedback && (
            <section className="card p-5 text-sm">
              <h2 className="mb-2 font-sans text-sm font-semibold">Customer feedback</h2>
              <p className="text-xl text-amber-400">{'★'.repeat(feedback.rating)}<span className="text-line">{'★'.repeat(5 - feedback.rating)}</span> <span className="text-sm text-mute">{feedback.rating}/5</span></p>
              {feedback.comment && <p className="mt-2">“{feedback.comment}”</p>}
              <p className="mt-2 text-xs text-mute">{formatDate(feedback.created_at)}</p>
            </section>
          )}
          <section className="card p-5 text-sm">
            <h2 className="mb-3 font-sans text-sm font-semibold">Customer & delivery</h2>
            <p className="font-medium">{order.customer_name}</p>
            <p><a href={`tel:${order.phone}`} className="underline">{order.phone}</a>{order.email && <> · {order.email}</>}</p>
            <p className="mt-3 font-medium">{DELIVERY[order.delivery_type]}</p>
            {order.delivery_type === 'doorstep' && <p>{a.house}{a.landmark ? ` · ${a.landmark}` : ''}</p>}
            {order.delivery_type === 'boat' && <p>Boat: {a.boat_name}<br />Boat contact: <a className="underline" href={`tel:${a.boat_contact}`}>{a.boat_contact}</a></p>}
            {order.delivery_type === 'nationwide' && (
              <p>{a.address}<br />{a.island}, {a.atoll}<br />Receiver: {a.receiver_name} ({a.receiver_phone})</p>
            )}
            {a.notes && <p className="mt-2 rounded bg-sand p-2">Note: {a.notes}</p>}
          </section>

          <section className="no-print card space-y-3 p-5">
            <form action={orderNotesAction} className="space-y-2">
              <input type="hidden" name="id" value={order.id} />
              <input type="hidden" name="back" value={back} />
              <label className="label">Delivery note (shown to customer)</label>
              <textarea name="delivery_note" rows={2} defaultValue={order.delivery_note || ''} placeholder="e.g. Sent on Kulhudhuffushi ferry, 25 Nov" className="input" />
              <label className="label">Internal note (staff only)</label>
              <textarea name="internal_note" rows={2} defaultValue={order.internal_note || ''} className="input" />
              <button className="btn-light w-full">Save notes</button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold">History</h2>
            <ul className="space-y-3 text-xs">
              {(log || []).map((l) => (
                <li key={l.id}>
                  <p className="font-medium">{l.note || `${l.from_status || ''} → ${l.to_status}`}</p>
                  <p className="text-mute">{formatDate(l.created_at)} · {l.changed_by ? staffName(l.changed_by) : 'Customer / system'}</p>
                </li>
              ))}
            </ul>
          </section>

          {sms && sms.length > 0 && (
            <section className="no-print card p-5">
              <h2 className="mb-3 font-sans text-sm font-semibold">SMS log</h2>
              <ul className="space-y-2 text-xs">
                {sms.map((s) => (
                  <li key={s.id}><span className="font-medium">{s.template}</span> · {s.status} · {formatDate(s.created_at)}</li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
