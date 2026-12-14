import { Suspense } from 'react';
import Image from 'next/image';
import { getCategories, listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/ProductCard';
import Filters from '@/components/Filters';
import Pagination from '@/components/Pagination';
import Wave, { Palm } from '@/components/Wave';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Rashu Products',
  description: 'Goshi MV products and local Nellaidhoo goods, delivered nationwide across the Maldives.',
};

export default async function RashuPage({ searchParams }) {
  const sp = await searchParams;
  const [{ products, page, pages, count }, categories] = await Promise.all([
    listProducts({ ...sp, type: 'rashu' }),
    getCategories(),
  ]);
  return (
    <>
      <section className="relative overflow-hidden bg-[#F5E9D3] text-ink">
        <Palm className="pointer-events-none absolute -left-10 bottom-0 h-64 w-64 text-ink/5" />
        <div className="container-x relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-2">
          <div>
            <span className="badge border-ink/30 bg-white/60 text-ink">Open 24 hours · Many items delivered nationwide</span>
            <h1 className="mt-5 text-5xl leading-none md:text-7xl">Rashu Products</h1>
            <p className="mt-4 text-2xl text-[#8A5A14] md:text-3xl">
              <em className="font-serif">Tastes of Nellaidhoo, sent to every island.</em>
            </p>
            <p className="mt-4 max-w-xl text-[#5C4A36]">
              Goshi MV&apos;s own products and goods made on Nellaidhoo: valhoamas, rihaakuru, snacks and more. Items marked
              Nationwide can be ordered from any island in the Maldives, with a freight-based delivery charge.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#products" className="rounded-xl bg-ink px-6 py-3 font-semibold text-white hover:bg-ink/85">Shop Rashu Products</a>
              <span className="text-sm text-[#6B5640]">Made on Nellaidhoo · Delivered nationwide</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            {/* warm glow + rings behind the photo */}
            <div className="absolute inset-[-8%] rounded-full bg-[#E9B864]/35 blur-3xl" aria-hidden="true" />
            <div className="absolute inset-[-4%] rounded-full border border-dashed border-[#8A5A14]/35" aria-hidden="true" />
            <div className="relative aspect-square overflow-hidden rounded-full border-4 border-white shadow-2xl">
              <Image
                src="/rashu/kanamadhu-metaa.webp"
                alt="Kanamadhu metaa, a traditional sweet made on Nellaidhoo"
                fill
                priority
                sizes="(min-width: 1024px) 460px, 90vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-3 left-1/2 w-max -translate-x-1/2 rounded-2xl bg-white px-5 py-3 text-center text-ink shadow-lg sm:left-auto sm:right-0 sm:translate-x-0">
              <p className="font-serif text-xl leading-tight">Kanamadhu Metaa</p>
              <p className="text-xs font-medium uppercase tracking-widest text-mute">A Nellaidhoo speciality</p>
            </div>
          </div>
        </div>
        <Wave className="text-white" />
      </section>
      <section id="products" className="container-x mt-8 scroll-mt-24 space-y-6">
        <Suspense fallback={null}>
          <Filters categories={categories} />
        </Suspense>
        <p className="text-sm text-mute">{count} product{count === 1 ? '' : 's'}</p>
        <ProductGrid products={products} />
        <Pagination page={page} pages={pages} basePath="/rashu" params={sp} />
      </section>
    </>
  );
}
