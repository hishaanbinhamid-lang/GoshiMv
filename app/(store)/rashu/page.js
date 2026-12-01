import { Suspense } from 'react';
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
      <section className="relative overflow-hidden bg-ink text-white">
        <Palm className="pointer-events-none absolute -right-4 bottom-0 h-72 w-72 text-white/10" />
        <div className="container-x relative py-14">
          <span className="badge border-white/40 text-white">Open 24 hours · Many items delivered nationwide</span>
          <h1 className="mt-4 text-4xl md:text-6xl">Rashu Products</h1>
          <p className="mt-3 max-w-xl text-white/70">
            Goshi MV&apos;s own products and goods made on Nellaidhoo: valhoamas, rihaakuru, snacks and more. Items marked
            Nationwide can be ordered from any island in the Maldives, with a freight-based delivery charge.
          </p>
        </div>
        <Wave className="text-white" />
      </section>
      <section className="container-x mt-8 space-y-6">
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
