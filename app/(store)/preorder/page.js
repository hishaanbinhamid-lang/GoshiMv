import Link from 'next/link';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { PO_ACTIVE, poIsOpen, poDate } from '@/lib/market';
import { mvr } from '@/lib/utils';
import { PreorderArt } from '@/components/MarketArt';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Pre-order',
  description: 'Reserve products before they arrive on Hdh. Nellaidhoo. Pay now, collect when it arrives.',
};

export default async function PreorderPage() {
  const db = adminDb();
  const { data } = await db.from('preorder_items').select('*').in('status', ['open', 'closed', 'arrived']).order('approved_at', { ascending: false }).limit(100);
  const ids = (data || []).map((i) => i.id);
  const { data: orders } = ids.length ? await db.from('preorder_orders').select('item_id,qty').in('item_id', ids).in('status', PO_ACTIVE) : { data: [] };
  const taken = (orders || []).reduce((m, o) => ({ ...m, [o.item_id]: (m[o.item_id] || 0) + o.qty }), {});
  const items = await withMarketPhotos(data || []);
  const open = items.filter((i) => poIsOpen(i));
  const past = items.filter((i) => !poIsOpen(i)).slice(0, 8);

  const Card = ({ i, dim }) => {
    const n = taken[i.id] || 0;
    const left = i.max_qty ? Math.max(0, i.max_qty - n) : null;
    return (
      <Link href={`/preorder/${i.item_no}`} className={`group overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-lg ${dim ? 'opacity-70' : ''}`}>
        <div className="relative aspect-[4/3] bg-sand">
          {i.photoUrls[0] && <img src={i.photoUrls[0]} alt={i.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
          <span className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold text-white ${dim ? 'bg-ink' : 'bg-[#2B5FA8]'}`}>
            {dim ? (i.status === 'arrived' ? 'Arrived' : 'Closed') : 'Pre-order'}
          </span>
        </div>
        <div className="space-y-1 p-4">
          <p className="line-clamp-2 font-semibold leading-snug">{i.title}</p>
          <p className="text-lg font-semibold text-[#2B5FA8]">{mvr(i.price)}</p>
          {i.arrives && <p className="text-xs text-mute">📦 Arrives: {i.arrives}</p>}
          {!dim && i.closes_on && <p className="text-xs text-mute">⏳ Order by {poDate(i.closes_on)}</p>}
          {!dim && (
            <p className="text-xs font-semibold text-[#2B5FA8]">
              {n > 0 ? `${n} pre-ordered` : 'Be the first to pre-order'}{left !== null ? ` · ${left} left` : ''}
            </p>
          )}
        </div>
      </Link>
    );
  };

  return (
    <>
      <section className="bg-[#EAF1FA]">
        <div className="container-x grid items-center gap-8 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#2B5FA8]">Goshi Pre-order</p>
            <h1 className="mt-3 text-4xl leading-tight md:text-6xl">
              Reserve it now.
              <br />
              <em className="font-normal text-[#2B5FA8]">Get it first.</em>
            </h1>
            <p className="mt-4 max-w-md text-[#2F4A6B]">
              Products coming to the island soon: festive clothes, special orders and more. Pay now to secure yours, and we&apos;ll call you when
              it arrives.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#items" className="btn bg-[#2B5FA8] px-6 py-3 text-white hover:bg-[#224C88]">See pre-orders</a>
              <Link href="/preorder/submit" className="btn-light px-6 py-3">Offer a product for pre-order</Link>
            </div>
          </div>
          <PreorderArt className="mx-auto w-full max-w-[280px] md:max-w-md" />
        </div>
      </section>

      <section className="container-x mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ['1', 'Choose & pay', 'Pick the quantity, transfer the full amount and upload the receipt.'],
          ['2', 'We confirm', 'We check your payment and call you to confirm your pre-order.'],
          ['3', 'It arrives', 'When it arrives we call you for delivery or pickup.'],
        ].map(([n, t, d]) => (
          <div key={n} className="flex gap-4 rounded-2xl border border-line p-5">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#2B5FA8] font-semibold text-white">{n}</span>
            <div>
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-mute">{d}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="items" className="container-x mt-12 scroll-mt-20">
        <h2 className="text-3xl">Open for pre-order</h2>
        {open.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.map((i) => <Card key={i.id} i={i} />)}</div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="text-4xl">📦</p>
            <p className="mt-2 font-semibold">No pre-orders open right now</p>
            <p className="mt-1 text-sm text-mute">Check back soon, or offer a product for pre-order.</p>
            <Link href="/preorder/submit" className="btn-dark mt-4">Offer a product</Link>
          </div>
        )}
        {past.length > 0 && (
          <>
            <h2 className="mt-12 text-2xl">Recently closed</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{past.map((i) => <Card key={i.id} i={i} dim />)}</div>
          </>
        )}
      </section>
    </>
  );
}
