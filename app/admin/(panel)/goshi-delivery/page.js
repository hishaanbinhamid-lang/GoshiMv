import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr, cleanSearch } from '@/lib/utils';
import { GD_STATUS, GD_PAYMENT } from '@/lib/goshiDelivery';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';
const PER = 30;

const TABS = [
  ['', 'All'],
  ['requested', 'New (set charge)'],
  ['accepted', 'To pick up'],
  ['picked_up', 'On the way'],
  ['delivered', 'Awaiting payment'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
];

export default async function GoshiDeliveryList({ searchParams }) {
  await requirePerm('goshi_delivery');
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const db = adminDb();

  let q = db
    .from('delivery_requests')
    .select('id,request_no,status,customer_name,phone,pickup_island,pickup_address,dropoff_island,dropoff_address,item_description,delivery_fee,payment_status,created_at', { count: 'exact' });
  if (sp.status && GD_STATUS[sp.status]) q = q.eq('status', sp.status);
  const term = cleanSearch(sp.q);
  if (term) q = q.or(`request_no.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  q = q.order('created_at', { ascending: false }).range((page - 1) * PER, page * PER - 1);

  const [{ data: rows, count }, ...counts] = await Promise.all([
    q,
    ...['requested', 'accepted', 'picked_up', 'delivered'].map((s) => db.from('delivery_requests').select('id', { count: 'exact', head: true }).eq('status', s)),
  ]);
  const badge = { requested: counts[0].count, accepted: counts[1].count, picked_up: counts[2].count, delivered: counts[3].count };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Goshi Delivery</h1>
        <a href="/delivery" target="_blank" className="btn-light">Customer request page ↗</a>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={k ? `/admin/goshi-delivery?status=${k}` : '/admin/goshi-delivery'}
            className={`rounded-full border px-3 py-1.5 text-sm ${(sp.status || '') === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
          >
            {label}
            {badge[k] > 0 && <span className="ml-1.5 font-semibold">{badge[k]}</span>}
          </Link>
        ))}
      </div>

      <form className="flex gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q || ''} placeholder="Search GD number, name or phone" className="input max-w-sm" />
        <button className="btn-dark">Search</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th>Request</th><th>Customer</th><th>From → To</th><th>Charge</th><th>Status</th></tr></thead>
          <tbody>
            {(rows || []).map((r) => {
              const st = GD_STATUS[r.status] || { label: r.status, tone: '' };
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/admin/goshi-delivery/${r.id}`} className="font-medium hover:underline">{r.request_no}</Link>
                    <div className="text-xs text-mute">{formatDate(r.created_at)}</div>
                  </td>
                  <td className="text-sm">{r.customer_name}<div className="text-xs text-mute">{r.phone}</div></td>
                  <td className="max-w-xs text-sm">
                    <div className="truncate">{r.pickup_address}, {r.pickup_island}</div>
                    <div className="truncate">→ {r.dropoff_address}, {r.dropoff_island}</div>
                    <div className="truncate text-xs text-mute">{r.item_description}</div>
                  </td>
                  <td className="whitespace-nowrap text-sm">
                    {r.delivery_fee === null ? <span className="font-semibold text-red-700">Not set</span> : mvr(r.delivery_fee)}
                    {r.status === 'delivered' && <div className="text-xs text-mute">{GD_PAYMENT[r.payment_status]}</div>}
                  </td>
                  <td><span className={`badge ${st.tone}`}>{st.label}</span></td>
                </tr>
              );
            })}
            {(!rows || rows.length === 0) && <tr><td colSpan={5} className="py-10 text-center text-mute">No requests</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.ceil((count || 0) / PER)} basePath="/admin/goshi-delivery" params={sp} />
    </div>
  );
}
