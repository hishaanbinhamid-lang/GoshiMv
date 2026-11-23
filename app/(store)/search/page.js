import { Suspense } from 'react';
import { getCategories, getVendors, listProducts } from '@/lib/catalog';
import { ProductGrid } from '@/components/ProductCard';
import Filters from '@/components/Filters';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search' };

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const [{ products, page, pages, count }, categories, vendors] = await Promise.all([
    listProducts(sp),
    getCategories(),
    getVendors(),
  ]);
  return (
    <section className="container-x mt-8 space-y-6">
      <h1 className="text-3xl md:text-4xl">{sp.q ? <>Results for &ldquo;{sp.q}&rdquo;</> : 'All products'}</h1>
      <Suspense fallback={null}>
        <Filters categories={categories} vendors={vendors} showType showVendor />
      </Suspense>
      <p className="text-sm text-mute">{count} product{count === 1 ? '' : 's'}</p>
      <ProductGrid products={products} empty="No products match your search. Try other words or clear the filters." />
      <Pagination page={page} pages={pages} basePath="/search" params={sp} />
    </section>
  );
}
