import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { DELIVERY, STATUS, formatDate, mvr } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import { BarList, ColumnChart, StatCard } from './Charts';

export const dynamic = 'force-dynamic';

const REVENUE = ['approved', 'out_for_delivery', 'delivered'];
const RANGES = { today: 'Today', '7d': '7 days', '30d': '30 days', month: 'This month' };

// Maldives (UTC+5) day helpers
const OFFSET = 5 * 3600 * 1000;
function mvDayKey(date) {
  return new Date(new Date(date).getTime() + OFFSET).toISOString().slice(0, 10);
}
function rangeStart(range) {
  const local = new Date(Date.now() + OFFSET);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  let start;
  if (range === 'today') start = Date.UTC(y, m, d);
  else if (range === '7d') start = Date.UTC(y, m, d - 6);
  else if (range === 'month') start = Date.UTC(y, m, 1);
  else start = Date.UTC(y, m, d - 29);
  return new Date(start - OFFSET);
}

export default async function Dashboard({ searchParams }) {
  await requirePerm('dashboard');
  const sp = await searchParams;
  const range = RANGES[sp.range] ? sp.range : '30d';
  const from = rangeStart(range);
  const db = adminDb();

  const [{ data: orders }, { data: items }, { count: slips }, { count: feeNeeded }, { count: outNow }, { data: stockRows }, { data: latest }] =
    await Promise.all([
      db.from('orders').select('id,status,total,delivery_type,created_at').gte('created_at', from.toISOString()).limit(5000),
      db
        .from('order_items')
        .select('qty,line_total,vendor_name,name_snapshot,variant_snapshot,order:orders!inner(created_at,status)')
        .gte('order.created_at', from.toISOString())
        .in('order.status', REVENUE)
        .limit(10000),
      db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'slip_uploaded'),
      db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending').is('delivery_fee', null),
      db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'out_for_delivery'),
      db.from('products').select('id,name,stock,low_stock_threshold,vendor:vendors(name)').eq('is_active', true).is('deleted_at', null).lte('stock', 50).order('stock').limit(300),
      db.from('orders').select('id,order_no,customer_name,total,status,delivery_type,created_at').order('created_at', { ascending: false }).limit(10),
    ]);

  const list = orders || [];
  const paid = list.filter((o) => REVENUE.includes(o.status));
  const revenue = paid.reduce((s, o) => s + Number(o.total), 0);
  const rejected = list.filter((o) => o.status === 'rejected').length;
  const todayKey = mvDayKey(new Date());
  const deliveredToday = list.filter((o) => o.status === 'delivered' && mvDayKey(o.created_at) === todayKey).length;
  const lowStock = (stockRows || []).filter((p) => p.stock <= p.low_stock_threshold);

  // Revenue per day
  const days = [];
  const dayCount = range === 'today' ? 1 : Math.floor((Date.now() - from.getTime()) / 86400000) + 1;
  for (let i = 0; i < dayCount; i++) {
    const key = mvDayKey(new Date(from.getTime() + i * 86400000));
    days.push({ key, label: key, short: key.slice(8), value: 0, orders: 0 });
  }
  paid.forEach((o) => {
    const d = days.find((x) => x.key === mvDayKey(o.created_at));
    if (d) d.value += Number(o.total);
  });
  list.forEach((o) => {
    const d = days.find((x) => x.key === mvDayKey(o.created_at));
    if (d) d.orders += 1;
  });

  const byStatus = Object.keys(STATUS).map((s) => ({ label: STATUS[s].label, value: list.filter((o) => o.status === s).length }));
  const byType = Object.keys(DELIVERY).map((t) => ({ label: DELIVERY[t], value: list.filter((o) => o.delivery_type === t).length }));

  const vendorMap = {};
  const productMap = {};
  (items || []).forEach((i) => {
    vendorMap[i.vendor_name || 'Other'] = (vendorMap[i.vendor_name || 'Other'] || 0) + Number(i.line_total);
    const k = i.name_snapshot + (i.variant_snapshot ? ` (${i.variant_snapshot})` : '');
    productMap[k] = productMap[k] || { qty: 0, rev: 0 };
    productMap[k].qty += i.qty;
    productMap[k].rev += Number(i.line_total);
  });
  const byVendor = Object.entries(vendorMap).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const topProducts = Object.entries(productMap).map(([label, v]) => ({ label, value: v.qty, rev: v.rev })).sort((a, b) => b.value - a.value).slice(0, 10);

  const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h}:00`, short: String(h), value: 0 }));
  list.forEach((o) => {
    const h = new Date(new Date(o.created_at).getTime() + OFFSET).getUTCHours();
    hours[h].value += 1;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Dashboard</h1>
        <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-white p-1">
          {Object.entries(RANGES).map(([k, v]) => (
            <Link key={k} href={`/admin?range=${k}`} className={`rounded-md px-3 py-1.5 text-sm ${range === k ? 'bg-ink text-white' : 'hover:bg-sand'}`}>
              {v}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Revenue" value={mvr(revenue)} sub={`${paid.length} paid orders`} />
        <StatCard label="Total orders" value={list.length} sub={RANGES[range]} />
        <StatCard label="Average order" value={mvr(paid.length ? revenue / paid.length : 0)} />
        <StatCard label="Slips to review" value={slips || 0} sub="Click to review" href="/admin/orders?status=slip_uploaded" highlight={(slips || 0) > 0} />
        <StatCard label="Nationwide fee needed" value={feeNeeded || 0} href="/admin/orders?status=fee_needed" highlight={(feeNeeded || 0) > 0} />
        <StatCard label="Out for delivery" value={outNow || 0} href="/admin/delivery" />
        <StatCard label="Delivered today" value={deliveredToday} />
        <StatCard label="Rejected" value={rejected} sub={list.length ? `${Math.round((rejected / list.length) * 100)}% of orders` : ''} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-sans text-sm font-semibold">Revenue per day</h2>
          <ColumnChart data={days} format={mvr} />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-sans text-sm font-semibold">Orders by status</h2>
          <BarList data={byStatus} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="mb-4 font-sans text-sm font-semibold">Sales by shop / café</h2>
          <BarList data={byVendor} format={mvr} />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-sans text-sm font-semibold">Top 10 products (qty)</h2>
          <BarList data={topProducts} />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-sans text-sm font-semibold">Delivery type</h2>
          <BarList data={byType} />
          <h2 className="mb-4 mt-8 font-sans text-sm font-semibold">Orders by hour</h2>
          <ColumnChart data={hours} height={90} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card overflow-x-auto lg:col-span-2">
          <div className="flex items-center justify-between p-4">
            <h2 className="font-sans text-sm font-semibold">Latest orders</h2>
            <Link href="/admin/orders" className="text-xs underline">All orders</Link>
          </div>
          <table className="table-x">
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {(latest || []).map((o) => (
                <tr key={o.id} className="hover:bg-sand/60">
                  <td><Link href={`/admin/orders/${o.id}`} className="font-medium underline-offset-2 hover:underline">{o.order_no}</Link></td>
                  <td>{o.customer_name}</td>
                  <td className="tabular-nums">{mvr(o.total)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-xs text-mute">{formatDate(o.created_at)}</td>
                </tr>
              ))}
              {(!latest || latest.length === 0) && (
                <tr><td colSpan={5} className="py-6 text-center text-mute">No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="card p-4">
          <h2 className="mb-3 font-sans text-sm font-semibold">Low stock ({lowStock.length})</h2>
          <ul className="max-h-80 space-y-2 overflow-y-auto text-sm">
            {lowStock.slice(0, 50).map((p) => (
              <li key={p.id} className="flex justify-between gap-2">
                <Link href={`/admin/products/${p.id}`} className="truncate hover:underline">
                  {p.name} <span className="text-xs text-mute">· {p.vendor?.name}</span>
                </Link>
                <span className={`shrink-0 tabular-nums ${p.stock === 0 ? 'font-semibold text-red-700' : ''}`}>{p.stock}</span>
              </li>
            ))}
            {lowStock.length === 0 && <li className="text-mute">All products are well stocked.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
