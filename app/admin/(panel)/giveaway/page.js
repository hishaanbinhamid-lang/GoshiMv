import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withPhotoUrls } from '@/lib/giveawayPhotos';
import { formatDate } from '@/lib/utils';
import { GW_CATEGORY, GW_STATUS, gwNo } from '@/lib/giveaway';

export const dynamic = 'force-dynamic';

const TABS = [
  ['pending', 'To approve'],
  ['available', 'Available'],
  ['reserved', 'Reserved'],
  ['given', 'Given away'],
  ['rejected', 'Hidden'],
];

export default async function AdminGiveawayPage({ searchParams }) {
  await requirePerm('giveaway');
  const sp = await searchParams;
  const tab = GW_STATUS[sp.status] ? sp.status : 'pending';
  const db = adminDb();
  const [{ data: rows }, { data: all }, { data: reqs }] = await Promise.all([
    db.from('giveaways').select('*').eq('status', tab).order('created_at', { ascending: false }).limit(200),
    db.from('giveaways').select('status').limit(10000),
    db.from('giveaway_requests').select('giveaway_id,status').limit(10000),
  ]);
  const counts = (all || []).reduce((m, g) => ({ ...m, [g.status]: (m[g.status] || 0) + 1 }), {});
  const reqCount = (reqs || []).reduce((m, r) => ({ ...m, [r.giveaway_id]: (m[r.giveaway_id] || 0) + 1 }), {});
  const newReq = (reqs || []).filter((r) => r.status === 'new').reduce((m, r) => ({ ...m, [r.giveaway_id]: (m[r.giveaway_id] || 0) + 1 }), {});
  const items = await withPhotoUrls(rows || [], 60 * 30);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Giveaway</h1>
        <div className="flex gap-2">
          <a href="/giveaway/give" target="_blank" className="btn-light">Add an item ↗</a>
          <a href="/giveaway" target="_blank" className="btn-light">Giveaway page ↗</a>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin/giveaway?status=${k}`} className={`rounded-full border px-3 py-1.5 text-sm ${tab === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
            {l} <span className="opacity-60">{counts[k] || 0}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((g) => (
          <Link key={g.id} href={`/admin/giveaway/${g.id}`} className="card flex gap-4 p-4 transition hover:border-ink">
            <div className="h-24 w-24 flex-none overflow-hidden rounded-lg bg-sand">
              {g.photoUrls[0] ? <img src={g.photoUrls[0]} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-3xl">{GW_CATEGORY[g.category]?.emoji}</span>}
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-xs text-mute">{gwNo(g.item_no)}</span>
                <span className={`badge ${GW_STATUS[g.status].tone}`}>{GW_STATUS[g.status].label}</span>
              </div>
              <p className="mt-1 truncate font-semibold">{g.title}</p>
              <p className="text-mute">{g.giver_name} · {g.giver_phone}</p>
              <p className="text-xs text-mute">{formatDate(g.created_at)}</p>
              {reqCount[g.id] > 0 && (
                <p className="mt-1 text-xs font-semibold text-[#2F7D4F]">
                  🙋 {reqCount[g.id]} {reqCount[g.id] === 1 ? 'request' : 'requests'}{newReq[g.id] ? ` · ${newReq[g.id]} new` : ''}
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
