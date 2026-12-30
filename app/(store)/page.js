import Link from 'next/link';
import { getVendors, listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/ProductCard';
import VendorCard from '@/components/VendorCard';
import Image from 'next/image';
import Wave, { Palm } from '@/components/Wave';
import DeliveryArt from '@/components/DeliveryArt';
import { TulipMark } from '@/components/TulipLogo';
import GiveawayArt from '@/components/GiveawayArt';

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
        <Palm className="pointer-events-none absolute -left-10 bottom-0 h-64 w-64 text-ink/5 md:h-80 md:w-80" />
        <div className="container-x relative grid items-center gap-10 py-10 md:py-14 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Hdh. Nellaidhoo · Maldives</p>
            <h1 className="mt-4 text-4xl leading-tight md:text-6xl">
              The whole island,
              <br />
              <em className="font-normal">in one cart.</em>
            </h1>
            <p className="mt-5 max-w-md text-mute">
              Shop every store and café on Nellaidhoo, get Rashu Products delivered nationwide, send anything with Goshi Delivery
              and order from Temu with Tulip, all in one place.
            </p>
            <form action="/search" className="mt-7 flex max-w-md gap-2">
              <input name="q" placeholder="Search rice, coffee, gas…" className="input rounded-full" />
              <button className="btn-dark rounded-full px-6">Search</button>
            </form>
            <p className="mt-4 text-xs text-mute">Shops &amp; cafés 7am–11pm · Rashu Products 24 hours</p>
          </div>

          {/* Services */}
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <Link href="/shops" className="group relative overflow-hidden rounded-3xl bg-[#2E8B8B] p-5 text-white transition hover:-translate-y-1 hover:shadow-xl md:p-6">
              <svg viewBox="0 0 64 64" className="h-12 w-12 md:h-14 md:w-14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 26h48v30H8z" fill="#fff" fillOpacity="0.15" />
                <path d="M6 14h52l-4 12H10z" fill="#F4B740" stroke="#fff" />
                <path d="M19 14l-3 12M32 14v12M45 14l3 12" />
                <path d="M24 56V40h16v16" />
              </svg>
              <p className="mt-6 font-serif text-2xl md:text-3xl">Shops</p>
              <p className="mt-1 text-sm text-white/80">Groceries, household, gas &amp; more</p>
              <span className="mt-3 inline-block text-sm font-semibold">Browse →</span>
            </Link>

            <Link href="/cafes" className="group relative overflow-hidden rounded-3xl bg-[#F4B740] p-5 text-ink transition hover:-translate-y-1 hover:shadow-xl md:p-6">
              <svg viewBox="0 0 64 64" className="h-12 w-12 md:h-14 md:w-14" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 26h36v14a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z" fill="#fff" />
                <path d="M46 30h4a6 6 0 0 1 0 12h-5" />
                <path d="M20 8c-3 4 3 7 0 11M30 8c-3 4 3 7 0 11" />
              </svg>
              <p className="mt-6 font-serif text-2xl md:text-3xl">Cafés</p>
              <p className="mt-1 text-sm text-ink/75">Meals, short eats &amp; drinks</p>
              <span className="mt-3 inline-block text-sm font-semibold">Browse →</span>
            </Link>

            <Link href="/rashu" className="group relative col-span-2 flex items-center gap-4 overflow-hidden rounded-3xl bg-[#F5E9D3] p-5 text-ink ring-1 ring-[#E8D6B4] transition hover:-translate-y-1 hover:shadow-xl md:p-6">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A5A14]">Delivered nationwide</p>
                <p className="mt-1 font-serif text-2xl md:text-3xl">Rashu Products</p>
                <p className="mt-1 text-sm text-[#5C4A36]">Tastes of Nellaidhoo, like kanamadhu metaa, sent to every island.</p>
                <span className="mt-3 inline-block text-sm font-semibold">Shop now →</span>
              </div>
              <div className="relative h-24 w-24 flex-none overflow-hidden rounded-full border-4 border-white shadow-lg md:h-32 md:w-32">
                <Image src="/rashu/kanamadhu-metaa.webp" alt="Kanamadhu metaa" fill sizes="128px" className="object-cover transition duration-500 group-hover:scale-110" />
              </div>
            </Link>

            <Link href="/delivery" className="group relative col-span-2 overflow-hidden rounded-3xl bg-ink p-5 text-white transition hover:-translate-y-1 hover:shadow-xl sm:col-span-1 md:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#F4B740]">Pick up &amp; drop</p>
              <p className="mt-1 font-serif text-2xl md:text-3xl">Goshi Delivery</p>
              <p className="mt-1 text-sm text-white/75">We collect it and deliver it, on Nellaidhoo or to any island.</p>
              <div className="mt-3 rounded-2xl bg-[#F7F5F0] p-1">
                <DeliveryArt className="w-full" />
              </div>
            </Link>

            <Link href="/tulip" className="group relative col-span-2 flex flex-col overflow-hidden rounded-3xl bg-[#FFF1F3] p-5 text-[#2a1020] ring-1 ring-[#F3D3DB] transition hover:-translate-y-1 hover:shadow-xl sm:col-span-1 md:p-6">
              <TulipMark className="absolute right-4 top-4 h-11 w-11 transition duration-500 group-hover:-rotate-6 md:h-12 md:w-12" />
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#B8325A]">With Tulip</p>
              <p className="mt-1 font-serif text-2xl md:text-3xl">Temu Orders</p>
              <p className="mt-1 pr-10 text-sm text-[#5e4852]">Send us the item link. Tulip orders it and delivers to your door.</p>
              <ol className="mt-4 mb-5 space-y-2 text-sm font-medium">
                {['Paste the Temu link', 'Get your total price', 'Pay & we deliver'].map((t, i) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white text-xs font-bold text-[#E0456B] ring-1 ring-[#F3D3DB]">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
              <span className="mt-auto inline-block self-start rounded-full bg-[#E0456B] px-4 py-2 text-sm font-semibold text-white">Start a request →</span>
            </Link>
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

      <section className="container-x mt-16">
        <Link href="/giveaway" className="group grid items-center gap-6 overflow-hidden rounded-3xl bg-[#EEF7F0] p-6 transition hover:shadow-lg md:grid-cols-[1.3fr_1fr] md:p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#2F7D4F]">New · Goshi Giveaway</p>
            <h2 className="mt-2 text-3xl md:text-4xl">Give it a <em className="font-normal text-[#2F7D4F]">second home.</em></h2>
            <p className="mt-2 max-w-lg text-[#3D5A45]">
              Pre-loved clothes, toys, books and more, free for anyone on the island. Give what you no longer need, or find something you do.
            </p>
            <span className="btn mt-5 bg-[#2F7D4F] px-6 py-3 text-white group-hover:bg-[#256641]">🎁 See free items</span>
          </div>
          <GiveawayArt className="mx-auto w-full max-w-xs" />
        </Link>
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
