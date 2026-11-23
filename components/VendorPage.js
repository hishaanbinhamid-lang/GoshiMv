import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getCategories, getVendorBySlug, listProducts } from '@/lib/catalog';
import { ProductGrid } from './ProductCard';
import Filters from './Filters';
import Pagination from './Pagination';
import Wave from './Wave';
import { hoursLabel, isVendorOpen, VENDOR_TYPE } from '@/lib/utils';

export default async function VendorPage({ slug, type, basePath, searchParams }) {
  const vendor = await getVendorBySlug(slug);
  if (!vendor || vendor.type !== type) notFound();
  const sp = searchParams || {};
  const [{ products, page, pages, count }, categories] = await Promise.all([
    listProducts({ ...sp, vendor: slug }),
    getCategories(),
  ]);
  const open = isVendorOpen(vendor);

  return (
    <>
      <section className="relative bg-sand">
        {vendor.cover_url && (
          <img src={vendor.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 grayscale" />
        )}
        <div className="container-x relative flex flex-col gap-5 py-12 sm:flex-row sm:items-center">
          {vendor.logo_url ? (
            <img src={vendor.logo_url} alt="" className="h-24 w-24 rounded-full border-4 border-white object-cover shadow" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-ink font-serif text-4xl text-white">{vendor.name[0]}</div>
          )}
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-mute">{VENDOR_TYPE[vendor.type]}</p>
            <h1 className="text-4xl md:text-5xl">{vendor.name}</h1>
            {vendor.description && <p className="mt-2 max-w-xl text-mute">{vendor.description}</p>}
            <p className="mt-3 flex items-center gap-2 text-sm">
              <span className={`badge ${open ? 'border-ink bg-white' : 'border-ink bg-ink text-white'}`}>{open ? 'Open now' : 'Closed now'}</span>
              <span className="text-mute">{hoursLabel(vendor)}</span>
            </p>
          </div>
        </div>
        <Wave />
      </section>

      <section className="container-x mt-8 space-y-6">
        {!open && (
          <p className="rounded-xl border border-ink bg-white p-4 text-sm">
            {vendor.name} is closed right now. You can browse, but orders open at {hoursLabel(vendor).split(' – ')[0]}.
          </p>
        )}
        <Suspense fallback={null}>
          <Filters categories={categories} />
        </Suspense>
        <p className="text-sm text-mute">{count} product{count === 1 ? '' : 's'}</p>
        <ProductGrid products={products} />
        <Pagination page={page} pages={pages} basePath={basePath} params={sp} />
      </section>
    </>
  );
}
