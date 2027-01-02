import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { formatDate, mvr } from '@/lib/utils';
import { PO_STATUS, PO_ACTIVE, poItemNo, poDate } from '@/lib/market';

export const dynamic = 'force-dynamic';

const TABS = [
  ['pending', 'To approve'],
  ['open', 'Open'],
  ['closed', 'Closed'],
  ['arrived', 'Arrived'],
  ['rejected', 'Hidden'],
];

export default async function AdminPreordersPage({ searchParams }) {
  await requirePerm('preorder');
  const sp = await searchParams;
  const tab = PO_STATUS[sp.status] ? sp.status : 'pending';
  const db = adminDb();
  const [{ data: rows }, { data: all }, { data: orders }] = await Promise.all([
    db.from('preorder_items').select('*').eq('status', tab).order('created_at', { ascending: false }).limit(200),
    db.from('preorder_items').select('status').limit(10000),
    db.from('preorder_orders').select('item_id,qty,amount,status').limit(20000),
  ]);
  const counts = (all || []).reduce((m, g) => ({ ...m, [g.status]: (m[g.status] || 0) + 1 }), {});
  const sum = {};
  (orders || []).forEach((o) => {
    const s = (sum[o.item_id] ||= { qty: 0, amount: 0, checking: 0 });
    if (PO_ACTIVE.includes(o.status)) { s.qty += o.qty; s.amount += Number(o.amount); }
    if (o.status === 'checking') s.checking += 1;
  });
  const toCheck = (orders || []).filter((o) => o.status === 'checking').length;
  const items = await withMarketPhotos(rows || [], 60 * 30);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Pre-orders</h1>
        <div className="flex gap-2">
          <a href="/preorder/submit" target="_blank" className="btn-light">Add an item ↗</a>
          <a href="/preorder" target="_blank" className="btn-light">Pre-order page ↗</a>
        </div>
      </div>
      {toCheck > 0 && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">💳 {toCheck} pre-order {toCheck === 1 ? 'payment is' : 'payments are'} waiting to be checked. Open the item to see the receipts.</p>}
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/preorders?status=${k}`} className={`rounded-full border px-3 py-1.5 text-sm ${tab === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
            {l} <span className="opacity-60">{counts[k] || 0}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((i) => {
          const s = sum[i.id] || { qty: 0, amount: 0, checking: 0 };
          return (
            <Link key={i.id} href={`/admin/preorders/${i.id}`} className="card flex gap-4 p-4 transition hover:border-ink">
              <div className="h-24 w-24 flex-none overflow-hidden rounded-lg bg-sand">{i.photoUrls[0] && <img src={i.photoUrls[0]} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-mute">{poItemNo(i.item_no)}</span>
                  <span className={`badge ${PO_STATUS[i.status].tone}`}>{PO_STATUS[i.status].label}</span>
                </div>
                <p className="mt-1 truncate font-semibold">{i.title}</p>
                <p>{mvr(i.price)} each</p>
                <p className="text-mute">{i.seller_name} · {i.seller_phone}</p>
                <p className="text-xs text-mute">{i.closes_on ? `Closes ${poDate(i.closes_on)}` : formatDate(i.created_at)}</p>
                <p className="mt-1 text-xs font-semibold text-[#2B5FA8]">
                  {s.qty} ordered · {mvr(s.amount)}{s.checking ? ` · ${s.checking} to check` : ''}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
      {items.length === 0 && <p className="card p-10 text-center text-mute">Nothing here</p>}
    </div>
  );
}
