import Link from 'next/link';
import { requirePerm, can } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { DELIVERY, STATUS, formatDate, mvr, cleanSearch } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import { bulkStatusAction } from '../../actions';

export const dynamic = 'force-dynamic';
const PER = 30;

export default async function OrdersPage({ searchParams }) {
  const admin = await requirePerm('orders');
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const db = adminDb();

  let q = db.from('orders').select('id,order_no,customer_name,phone,total,delivery_fee,status,delivery_type,created_at', { count: 'exact' });
  if (sp.status === 'fee_needed') q = q.eq('status', 'pending').is('delivery_fee', null);
  else if (sp.status) q = q.eq('status', sp.status);
  if (sp.type) q = q.eq('delivery_type', sp.type);
  if (sp.from) q = q.gte('created_at', new Date(sp.from + 'T00:00:00+05:00').toISOString());
  if (sp.to) q = q.lte('created_at', new Date(sp.to + 'T23:59:59+05:00').toISOString());
  const term = cleanSearch(sp.q);
  if (term) q = q.or(`order_no.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  if (sp.vendor) {
    const { data: ids } = await db.from('order_items').select('order_id').eq('vendor_id', sp.vendor).limit(2000);
    const list = [...new Set((ids || []).map((r) => r.order_id))];
    q = q.in('id', list.length ? list.slice(0, 300) : ['00000000-0000-0000-0000-000000000000']);
  }
  q = q.order('created_at', { ascending: false }).range((page - 1) * PER, page * PER - 1);

  const [{ data: orders, count }, { data: vendors }] = await Promise.all([q, db.from('vendors').select('id,name').order('name')]);
  const pages = Math.ceil((count || 0) / PER);
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && !['page', 'ok', 'error'].includes(k))).toString();
  const back = `/admin/orders?${new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && !['ok', 'error'].includes(k))).toString()}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Orders</h1>
        <a href={`/admin/export/orders?${exportQs}`} className="btn-light">Export CSV</a>
      </div>

      <div className="flex flex-wrap gap-1">
        {[['', 'All'], ['slip_uploaded', 'Slips to review'], ['fee_needed', 'Nationwide – fee needed'], ['pending', 'Pending'], ['approved', 'Approved'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered'], ['rejected', 'Rejected']].map(([k, v]) => (
          <Link key={k} href={k ? `/admin/orders?status=${k}` : '/admin/orders'} className={`rounded-full border px-3 py-1.5 text-xs ${(sp.status || '') === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
            {v}
          </Link>
        ))}
      </div>

      <form className="card grid grid-cols-2 gap-3 p-4 md:grid-cols-6">
        <input type="hidden" name="status" value={sp.status || ''} />
        <div className="col-span-2">
          <label className="label">Search</label>
          <input name="q" defaultValue={sp.q || ''} placeholder="Order no., name or phone" className="input" />
        </div>
        <div>
          <label className="label">Delivery</label>
          <select name="type" defaultValue={sp.type || ''} className="input">
            <option value="">All</option>
            {Object.entries(DELIVERY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Shop / Café</label>
          <select name="vendor" defaultValue={sp.vendor || ''} className="input">
            <option value="">All</option>
            {(vendors || []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">From</label>
          <input type="date" name="from" defaultValue={sp.from || ''} className="input" />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" name="to" defaultValue={sp.to || ''} className="input" />
        </div>
        <div className="col-span-2 flex justify-end gap-2 md:col-span-6">
          <Link href="/admin/orders" className="btn-ghost">Clear</Link>
          <button className="btn-dark">Filter</button>
        </div>
      </form>

      <form action={bulkStatusAction} className="card overflow-x-auto">
        <input type="hidden" name="back" value={back} />
        {(can(admin.role, 'approve') || can(admin.role, 'delivery')) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 text-sm">
            <span className="text-mute">With selected:</span>
            <select name="bulk_action" className="input w-auto py-1.5">
              <option value="">Choose…</option>
              {can(admin.role, 'approve') && <option value="approve">Approve</option>}
              {can(admin.role, 'delivery') && <option value="start">Mark Out for Delivery</option>}
              {can(admin.role, 'delivery') && <option value="deliver">Mark Delivered</option>}
            </select>
            <button className="btn-light py-1.5">Apply</button>
            <span className="ml-auto text-xs text-mute">{count || 0} orders</span>
          </div>
        )}
        <table className="table-x">
          <thead>
            <tr><th className="w-8"></th><th>Order</th><th>Customer</th><th>Delivery</th><th>Total</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            {(orders || []).map((o) => (
              <tr key={o.id} className="hover:bg-sand/60">
                <td><input type="checkbox" name="ids" value={o.id} className="h-4 w-4 accent-black" /></td>
                <td><Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-2 hover:underline">{o.order_no}</Link></td>
                <td>{o.customer_name}<div className="text-xs text-mute">{o.phone}</div></td>
                <td className="text-xs">{DELIVERY[o.delivery_type]}{o.delivery_type === 'nationwide' && o.delivery_fee === null && <div className="font-semibold text-red-700">Fee needed</div>}</td>
                <td className="tabular-nums">{mvr(o.total)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td className="whitespace-nowrap text-xs text-mute">{formatDate(o.created_at)}</td>
              </tr>
            ))}
            {(!orders || orders.length === 0) && <tr><td colSpan={7} className="py-10 text-center text-mute">No orders found</td></tr>}
          </tbody>
        </table>
      </form>
      <Pagination page={page} pages={pages} basePath="/admin/orders" params={sp} />
    </div>
  );
}
