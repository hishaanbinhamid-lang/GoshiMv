import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { withPhotoUrls } from '@/lib/giveawayPhotos';
import { GW_CATEGORIES, GW_CATEGORY, GW_CONDITION, gwNo } from '@/lib/giveaway';
import GiveawayArt from '@/components/GiveawayArt';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Giveaway: free pre-loved items',
  description: 'Free pre-loved clothes, toys, books and more, given by people on Hdh. Nellaidhoo. Give what you no longer need, or find something you do.',
};

export default async function GiveawayPage({ searchParams }) {
  const sp = await searchParams;
  const cat = GW_CATEGORY[sp.c] ? sp.c : '';
  const db = adminDb();
  let q = db.from('giveaways').select('*').in('status', ['available', 'reserved']).order('status').order('approved_at', { ascending: false }).limit(120);
  if (cat) q = q.eq('category', cat);
  const [{ data: rows }, { count: given }] = await Promise.all([
    q,
    db.from('giveaways').select('id', { count: 'exact', head: true }).eq('status', 'given'),
  ]);
  const items = await withPhotoUrls(rows || []);

  return (
    <>
      <section className="relative overflow-hidden bg-[#EEF7F0]">
        <div className="container-x grid items-center gap-8 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#2F7D4F]">Goshi Giveaway · Free</p>
            <h1 className="mt-3 text-4xl leading-tight md:text-6xl">
              Give it a
              <br />
              <em className="font-normal text-[#2F7D4F]">second home.</em>
            </h1>
            <p className="mt-4 max-w-md text-[#3D5A45]">
              Clothes your kids have outgrown, toys, books and things you no longer use can still make someone happy. Give them away
              for free, or find something you need.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/giveaway/give" className="btn bg-[#2F7D4F] px-6 py-3 text-white hover:bg-[#256641]">🎁 Give an item</Link>
              <a href="#items" className="btn-light px-6 py-3">Browse free items</a>
            </div>
            {given > 0 && <p className="mt-4 text-sm text-[#3D5A45]"><b>{given}</b> {given === 1 ? 'item has' : 'items have'} found a new home so far ♥</p>}
          </div>
          <GiveawayArt className="mx-auto w-full max-w-[280px] md:max-w-md" />
        </div>
      </section>

      <section className="container-x mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ['1', 'Send your item', 'Add a few photos and your details. Your phone number stays private.'],
          ['2', 'We check & list it', 'Our team approves it and puts it on this page for everyone to see.'],
          ['3', 'Someone collects it', 'When someone asks for it, we call you both to arrange the pickup.'],
        ].map(([n, t, d]) => (
          <div key={n} className="flex gap-4 rounded-2xl border border-line p-5">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#2F7D4F] font-semibold text-white">{n}</span>
            <div>
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-mute">{d}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="items" className="container-x mt-12 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl">Free items</h2>
          <Link href="/giveaway/give" className="text-sm font-semibold text-[#2F7D4F] underline">Give an item →</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/giveaway#items" className={`rounded-full border px-4 py-2 text-sm ${!cat ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>All</Link>
          {GW_CATEGORIES.map((c) => (
            <Link key={c.key} href={`/giveaway?c=${c.key}#items`} className={`rounded-full border px-4 py-2 text-sm ${cat === c.key ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
              {c.emoji} {c.label}
            </Link>
          ))}
        </div>

        {items.length ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((g) => (
              <Link key={g.id} href={`/giveaway/${g.item_no}`} className="group overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative aspect-square bg-sand">
                  {g.photoUrls[0] ? (
                    <img src={g.photoUrls[0]} alt={g.title} loading="lazy" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${g.status === 'reserved' ? 'opacity-60' : ''}`} />
                  ) : (
                    <span className="flex h-full items-center justify-center text-4xl">{GW_CATEGORY[g.category]?.emoji || '🎁'}</span>
                  )}
                  <span className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold ${g.status === 'reserved' ? 'bg-ink text-white' : 'bg-[#2F7D4F] text-white'}`}>
                    {g.status === 'reserved' ? 'Reserved' : 'Free'}
                  </span>
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 font-medium leading-snug">{g.title}</p>
                  <p className="mt-1 text-xs text-mute">
                    {GW_CATEGORY[g.category]?.label}
                    {g.condition ? ` · ${GW_CONDITION[g.condition]}` : ''}
                    {g.size ? ` · ${g.size}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-mute">{g.island} · {gwNo(g.item_no)}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="text-4xl">🎁</p>
            <p className="mt-2 font-semibold">{cat ? 'Nothing in this category right now' : 'No items yet'}</p>
            <p className="mt-1 text-sm text-mute">Be the first to give something away.</p>
            <Link href="/giveaway/give" className="btn-dark mt-4">Give an item</Link>
          </div>
        )}
      </section>
    </>
  );
}
