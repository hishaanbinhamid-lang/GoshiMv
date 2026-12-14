import Link from 'next/link';
import { getVendors, listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/ProductCard';
import VendorCard from '@/components/VendorCard';
import Wave, { Palm } from '@/components/Wave';

export const dynamic = 'force-dynamic';

const ENTRIES = [
  { href: '/shops', title: 'Shops', text: 'Groceries, fresh produce, household, gas, fashion and more from every shop on the island.' },
  { href: '/cafes', title: 'Cafés', text: 'Takeaway meals, short eats, coffee and fresh juices, ready when you are.' },
  { href: '/rashu', title: 'Rashu Products', text: 'Goshi MV products and local Nellaidhoo goods, delivered nationwide.' },
];

export default async function Home() {
  const [{ products: featured }, { products: latest }, shops] = await Promise.all([
    listProducts({ featured: true, limit: 8 }),
    listProducts({ sort: 'newest', limit: 8 }),
    getVendors('shop'),
  ]);

  return (
    <>
      <section className="relative overflow-hidden bg-sand">
        <Palm className="pointer-events-none absolute -right-6 bottom-0 h-64 w-64 text-ink/10 md:h-96 md:w-96" />
        <div className="container-x relative grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Hdh. Nellaidhoo · Maldives</p>
            <h1 className="mt-4 text-4xl leading-tight md:text-6xl">
              The whole island,
              <br />
              <em className="font-normal">in one cart.</em>
            </h1>
            <p className="mt-5 max-w-md text-mute">
              Order from every shop and café on Nellaidhoo together. We collect it all and deliver to your doorstep or
              boat.
            </p>
            <form action="/search" className="mt-7 flex max-w-md gap-2">
              <input name="q" placeholder="Search rice, coffee, gas…" className="input rounded-full" />
              <button className="btn-dark rounded-full px-6">Search</button>
            </form>
          </div>
          <div className="hidden justify-center md:flex">
            <img src="/logo-black.png" alt="Goshi MV" className="w-80" />
          </div>
        </div>
        <Wave />
      </section>

      <section className="container-x mt-12 grid gap-4 md:grid-cols-3">
        {ENTRIES.map((e) => (
          <Link key={e.href} href={e.href} className="group card relative overflow-hidden p-6 transition hover:bg-ink hover:text-white">
            <h2 className="text-2xl">{e.title}</h2>
            <p className="mt-2 text-sm text-mute group-hover:text-white/70">{e.text}</p>
            <span className="mt-6 inline-block text-sm font-medium">Browse →</span>
          </Link>
        ))}
      </section>

      {featured.length > 0 && (
        <section className="container-x mt-16">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-3xl">Featured</h2>
            <Link href="/search" className="text-sm underline-offset-4 hover:underline">See all</Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      <section className="container-x mt-16">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-3xl">Shops on Nellaidhoo</h2>
          <Link href="/shops" className="text-sm underline-offset-4 hover:underline">All shops</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shops.slice(0, 4).map((v) => (
            <VendorCard key={v.id} vendor={v} />
          ))}
        </div>
      </section>

      {latest.length > 0 && (
        <section className="container-x mt-16">
          <h2 className="mb-5 text-3xl">New arrivals</h2>
          <ProductGrid products={latest} />
        </section>
      )}

      <section className="container-x mt-20">
        <div className="rounded-2xl bg-ink p-8 text-white md:p-12">
          <h2 className="text-3xl">How it works</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {[
              ['1', 'Add to cart', 'Pick products from any shops and cafés. They all go in one cart.'],
              ['2', 'Pay & upload slip', 'Transfer the total to our BML account and upload your receipt.'],
              ['3', 'We deliver', 'We collect from each shop and bring it to your door or boat. Track every step.'],
            ].map(([n, t, d]) => (
              <div key={n}>
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 font-serif text-lg">{n}</span>
                <h3 className="mt-4 text-xl">{t}</h3>
                <p className="mt-2 text-sm text-white/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x mt-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-line bg-sand p-8 md:flex-row md:items-center md:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Support Goshi MV</p>
            <h2 className="mt-2 text-3xl">Like what we&apos;re building for Nellaidhoo?</h2>
            <p className="mt-2 text-mute">Help us keep improving the website with a small contribution. Transfer any amount and upload your slip.</p>
          </div>
          <Link href="/support" className="btn-dark whitespace-nowrap px-6 py-3">♥ Support us</Link>
        </div>
      </section>
    </>
  );
}
