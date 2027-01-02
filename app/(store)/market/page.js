import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { MK_CATEGORIES, MK_CATEGORY, MK_KIND, mkNo } from '@/lib/market';
import { mvr } from '@/lib/utils';
import { MarketArt } from '@/components/MarketArt';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Marketplace: buy & sell locally',
  description: 'Buy and sell used, new and handmade items with people on Hdh. Nellaidhoo. Listing is free.',
};

export default async function MarketPage({ searchParams }) {
  const sp = await searchParams;
  const cat = MK_CATEGORY[sp.c] ? sp.c : '';
  const q = String(sp.q || '').replace(/[%,()]/g, ' ').trim().slice(0, 60);
  let query = adminDb().from('market_listings').select('*').in('status', ['available', 'reserved']).order('status').order('approved_at', { ascending: false }).limit(150);
  if (cat) query = query.eq('category', cat);
  if (q) query = query.ilike('title', `%${q}%`);
  const { data } = await query;
  const items = await withMarketPhotos(data || []);
  const href = (c) => `/market?${new URLSearchParams({ ...(c ? { c } : {}), ...(q ? { q } : {}) })}#items`;

  return (
    <>
      <section className="bg-[#FDF0E6]">
        <div className="container-x grid items-center gap-8 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#CF6420]">Goshi Marketplace</p>
            <h1 className="mt-3 text-4xl leading-tight md:text-6xl">
              Sell what you have.
              <br />
              <em className="font-normal text-[#CF6420]">Find what you need.</em>
            </h1>
            <p className="mt-4 max-w-md text-[#6B4A33]">
              Used phones, furniture, clothes, handmade crafts and homemade food, sold by people on the island. Listing your item is free.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/market/sell" className="btn bg-[#E8772E] px-6 py-3 text-white hover:bg-[#CF6420]">🏷️ Sell an item</Link>
              <a href="#items" className="btn-light px-6 py-3">Browse items</a>
            </div>
          </div>
          <MarketArt className="mx-auto w-full max-w-[280px] md:max-w-md" />
        </div>
      </section>

      <section className="container-x mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ['1', 'List your item', 'Add photos, a price and your details. Your phone number stays private.'],
          ['2', 'We approve it', 'Our team checks it and puts it on the Marketplace.'],
          ['3', 'We connect you', 'When a buyer is interested, we call you both. You agree the pickup and payment.'],
        ].map(([n, t, d]) => (
          <div key={n} className="flex gap-4 rounded-2xl border border-line p-5">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#E8772E] font-semibold text-white">{n}</span>
            <div>
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-mute">{d}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="items" className="container-x mt-12 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl">For sale</h2>
          <form action="/market" className="flex w-full max-w-sm gap-2">
            {cat && <input type="hidden" name="c" value={cat} />}
            <input name="q" defaultValue={q} placeholder="Search the Marketplace…" className="input rounded-full" />
            <button className="btn-dark rounded-full px-5">Search</button>
          </form>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={href('')} className={`rounded-full border px-4 py-2 text-sm ${!cat ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>All</Link>
          {MK_CATEGORIES.map((c) => (
            <Link key={c.key} href={href(c.key)} className={`rounded-full border px-4 py-2 text-sm ${cat === c.key ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
              {c.emoji} {c.label}
            </Link>
          ))}
        </div>

        {items.length ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {items.map((l) => (
              <Link key={l.id} href={`/market/${l.listing_no}`} className="group overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative aspect-square bg-sand">
                  {l.photoUrls[0] ? (
                    <img src={l.photoUrls[0]} alt={l.title} loading="lazy" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${l.status === 'reserved' ? 'opacity-60' : ''}`} />
                  ) : (
                    <span className="flex h-full items-center justify-center text-4xl">{MK_CATEGORY[l.category]?.emoji || '📦'}</span>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold">{MK_KIND[l.kind]}</span>
                  {l.status === 'reserved' && <span className="absolute right-2 top-2 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">Reserved</span>}
                </div>
                <div className="p-3">
                  <p className="text-lg font-semibold text-[#CF6420]">{mvr(l.price)}{l.negotiable && <span className="ml-1 text-xs font-normal text-mute">or offer</span>}</p>
                  <p className="line-clamp-2 font-medium leading-snug">{l.title}</p>
                  <p className="mt-1 text-xs text-mute">{l.island} · {mkNo(l.listing_no)}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="text-4xl">🏷️</p>
            <p className="mt-2 font-semibold">{cat || q ? 'Nothing found' : 'No items yet'}</p>
            <p className="mt-1 text-sm text-mute">Have something to sell? Be the first to list it.</p>
            <Link href="/market/sell" className="btn-dark mt-4">Sell an item</Link>
          </div>
        )}
      </section>
    </>
  );
}
