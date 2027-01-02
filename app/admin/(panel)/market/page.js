import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { formatDate, mvr } from '@/lib/utils';
import { MK_CATEGORY, MK_STATUS, mkNo } from '@/lib/market';

export const dynamic = 'force-dynamic';

const TABS = [
  ['pending', 'To approve'],
  ['available', 'For sale'],
  ['reserved', 'Reserved'],
  ['sold', 'Sold'],
  ['rejected', 'Hidden'],
];

export default async function AdminMarketPage({ searchParams }) {
  await requirePerm('market');
  const sp = await searchParams;
  const tab = MK_STATUS[sp.status] ? sp.status : 'pending';
  const db = adminDb();
  const [{ data: rows }, { data: all }, { data: reqs }] = await Promise.all([
    db.from('market_listings').select('*').eq('status', tab).order('created_at', { ascending: false }).limit(200),
    db.from('market_listings').select('status').limit(10000),
    db.from('market_requests').select('listing_id,status').limit(10000),
  ]);
  const counts = (all || []).reduce((m, g) => ({ ...m, [g.status]: (m[g.status] || 0) + 1 }), {});
  const reqCount = (reqs || []).reduce((m, r) => ({ ...m, [r.listing_id]: (m[r.listing_id] || 0) + 1 }), {});
  const newReq = (reqs || []).filter((r) => r.status === 'new').reduce((m, r) => ({ ...m, [r.listing_id]: (m[r.listing_id] || 0) + 1 }), {});
  const items = await withMarketPhotos(rows || [], 60 * 30);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Marketplace</h1>
        <div className="flex gap-2">
          <a href="/market/sell" target="_blank" className="btn-light">Add a listing ↗</a>
          <a href="/market" target="_blank" className="btn-light">Marketplace page ↗</a>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/market?status=${k}`} className={`rounded-full border px-3 py-1.5 text-sm ${tab === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
            {l} <span className="opacity-60">{counts[k] || 0}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((l) => (
          <Link key={l.id} href={`/admin/market/${l.id}`} className="card flex gap-4 p-4 transition hover:border-ink">
            <div className="h-24 w-24 flex-none overflow-hidden rounded-lg bg-sand">
              {l.photoUrls[0] ? <img src={l.photoUrls[0]} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-3xl">{MK_CATEGORY[l.category]?.emoji}</span>}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-xs text-mute">{mkNo(l.listing_no)}</span>
                <span className={`badge ${MK_STATUS[l.status].tone}`}>{MK_STATUS[l.status].label}</span>
              </div>
              <p className="mt-1 truncate font-semibold">{l.title}</p>
              <p className="font-semibold">{mvr(l.price)}</p>
              <p className="text-mute">{l.seller_name} · {l.seller_phone}</p>
              <p className="text-xs text-mute">{formatDate(l.created_at)}</p>
              {reqCount[l.id] > 0 && (
                <p className="mt-1 text-xs font-semibold text-[#CF6420]">
                  🙋 {reqCount[l.id]} {reqCount[l.id] === 1 ? 'buyer' : 'buyers'}{newReq[l.id] ? ` · ${newReq[l.id]} new` : ''}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
      {items.length === 0 && <p className="card p-10 text-center text-mute">Nothing here</p>}
    </div>
  );
}
