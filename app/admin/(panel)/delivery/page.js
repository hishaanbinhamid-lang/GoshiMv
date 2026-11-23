import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { DELIVERY, formatDate, mvr } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import AutoRefresh from '@/components/AutoRefresh';
import { orderStatusAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function DeliveryPage() {
  await requirePerm('delivery');
  const db = adminDb();
  const { data: orders } = await db
    .from('orders')
    .select('*, items:order_items(id,qty,name_snapshot,variant_snapshot,vendor_name)')
    .in('status', ['approved', 'out_for_delivery'])
    .order('created_at', { ascending: true });

  const list = orders || [];
  // Combined pickup list for all approved (not yet started) orders
  const pickup = {};
  list.filter((o) => o.status === 'approved').forEach((o) =>
    (o.items || []).forEach((i) => {
      const v = i.vendor_name || 'Other';
      pickup[v] = pickup[v] || [];
      pickup[v].push({ ...i, order_no: o.order_no });
    })
  );

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={45} />
      <h1 className="text-3xl">Delivery</h1>

      {Object.keys(pickup).length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 font-sans text-sm font-semibold">Pickup list (approved orders)</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(pickup).map(([vendor, items]) => (
              <div key={vendor} className="rounded-lg bg-sand p-3">
                <p className="text-sm font-semibold">{vendor}</p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  {items.map((i) => (
                    <li key={i.id}>{i.qty} × {i.name_snapshot}{i.variant_snapshot ? ` (${i.variant_snapshot})` : ''} <span className="text-mute">· {i.order_no}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {list.length === 0 && <p className="card p-10 text-center text-mute">No orders waiting for delivery.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((o) => {
          const a = o.address || {};
          return (
            <div key={o.id} className={`card p-5 ${o.status === 'out_for_delivery' ? 'border-ink' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/admin/orders/${o.id}`} className="text-lg font-semibold hover:underline">{o.order_no}</Link>
                  <p className="text-xs text-mute">{formatDate(o.created_at)}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="mt-3 text-sm">
                <p className="font-medium">{o.customer_name} · <a href={`tel:${o.phone}`} className="underline">{o.phone}</a></p>
                <p className="mt-1">{DELIVERY[o.delivery_type]}</p>
                {o.delivery_type === 'doorstep' && <p className="text-mute">{a.house}{a.landmark ? ` · ${a.landmark}` : ''}</p>}
                {o.delivery_type === 'boat' && <p className="text-mute">Boat: {a.boat_name} · <a href={`tel:${a.boat_contact}`} className="underline">{a.boat_contact}</a></p>}
                {o.delivery_type === 'nationwide' && <p className="text-mute">{a.island}, {a.atoll} · {a.receiver_name} ({a.receiver_phone})</p>}
                {a.notes && <p className="mt-1 rounded bg-sand p-2 text-xs">Note: {a.notes}</p>}
              </div>
              <ul className="mt-3 space-y-0.5 border-t border-line pt-3 text-xs">
                {(o.items || []).map((i) => (
                  <li key={i.id}>{i.qty} × {i.name_snapshot}{i.variant_snapshot ? ` (${i.variant_snapshot})` : ''} <span className="text-mute">· {i.vendor_name}</span></li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-semibold">{mvr(o.total)} <span className="text-xs font-normal text-mute">(paid)</span></span>
                <form action={orderStatusAction}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="back" value="/admin/delivery" />
                  <input type="hidden" name="action" value={o.status === 'approved' ? 'start' : 'deliver'} />
                  <button className="btn-dark">{o.status === 'approved' ? 'Start delivery' : 'Mark delivered'}</button>
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
