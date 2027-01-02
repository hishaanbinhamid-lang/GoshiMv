import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { MK_CATEGORY, MK_KIND, mkNo } from '@/lib/market';
import { mvr } from '@/lib/utils';
import ListingRequestForm from '@/components/ListingRequestForm';

export const dynamic = 'force-dynamic';

async function load(no) {
  const n = parseInt(no, 10);
  if (!Number.isFinite(n)) return null;
  const { data } = await adminDb().from('market_listings').select('*').eq('listing_no', n).maybeSingle();
  if (!data || !['available', 'reserved', 'sold'].includes(data.status)) return null;
  return data;
}

export async function generateMetadata({ params }) {
  const { listingNo } = await params;
  const l = await load(listingNo);
  return l ? { title: `${l.title}, ${mvr(l.price)} | Marketplace` } : { title: 'Marketplace' };
}

export default async function ListingPage({ params }) {
  const { listingNo } = await params;
  const raw = await load(listingNo);
  if (!raw) notFound();
  const [l] = await withMarketPhotos([raw]);
  const cat = MK_CATEGORY[l.category];

  return (
    <div className="container-x mt-8">
      <Link href="/market#items" className="text-sm text-mute underline">← Marketplace</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          {l.photoUrls.length ? (
            <>
              <img src={l.photoUrls[0]} alt={l.title} className="aspect-square w-full rounded-3xl border border-line object-cover" />
              {l.photoUrls.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {l.photoUrls.slice(1).map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noreferrer">
                      <img src={u} alt={`${l.title}, photo ${i + 2}`} className="aspect-square w-full rounded-2xl border border-line object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-3xl bg-sand text-7xl">{cat?.emoji || '📦'}</div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FDF0E6] px-3 py-1 text-xs font-semibold text-[#CF6420]">{MK_KIND[l.kind]}</span>
              {l.status !== 'available' && <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">{l.status === 'sold' ? 'Sold' : 'Reserved'}</span>}
              <span className="text-xs text-mute">{mkNo(l.listing_no)}</span>
            </div>
            <h1 className="mt-3 text-3xl leading-tight md:text-4xl">{l.title}</h1>
            <p className="mt-2 text-3xl font-semibold text-[#CF6420]">
              {mvr(l.price)} {l.negotiable && <span className="text-base font-normal text-mute">· price can be discussed</span>}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Category</dt><dd className="font-medium">{cat ? `${cat.emoji} ${cat.label}` : '-'}</dd></div>
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Available</dt><dd className="font-medium">{l.quantity} {l.quantity === 1 ? 'piece' : 'pieces'}</dd></div>
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Location</dt><dd className="font-medium">{l.island}</dd></div>
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Seller</dt><dd className="font-medium">{l.seller_name.split(' ')[0]}</dd></div>
          </dl>
          {l.description && <p className="whitespace-pre-line text-mute">{l.description}</p>}

          {l.status === 'available' && <ListingRequestForm listingNo={l.listing_no} negotiable={l.negotiable} />}
          {l.status !== 'available' && (
            <div className="rounded-2xl bg-sand p-5">
              <p className="font-semibold">{l.status === 'sold' ? 'This item has been sold' : 'This item is reserved'}</p>
              <p className="mt-1 text-sm text-mute">Have a look at the other items on the Marketplace.</p>
            </div>
          )}

          <div className="rounded-2xl border border-[#F6D3B8] bg-[#FDF0E6] p-5">
            <p className="font-semibold">Have something to sell?</p>
            <p className="mt-1 text-sm text-[#6B4A33]">Listing is free and your number stays private.</p>
            <Link href="/market/sell" className="btn mt-3 bg-[#E8772E] text-white hover:bg-[#CF6420]">🏷️ Sell an item</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
