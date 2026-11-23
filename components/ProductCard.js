import Link from 'next/link';
import { mvr, primaryImage, priceInfo, VENDOR_TYPE } from '@/lib/utils';

export default function ProductCard({ product }) {
  const img = primaryImage(product.images);
  const price = priceInfo(product);
  const out = Number(product.stock) <= 0;
  return (
    <Link href={`/product/${product.slug}`} className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-sand">
        {img ? (
          <img
            src={img.thumb_url || img.url}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${out ? 'opacity-50 grayscale' : ''}`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-mute">No image</div>
        )}
        {out && <span className="badge absolute left-2 top-2 border-ink bg-white">Out of stock</span>}
        {product.vendor?.type === 'rashu' && (
          <span className="badge absolute right-2 top-2 border-ink bg-ink text-white">Nationwide</span>
        )}
      </div>
      <div className="p-3">
        <p className="truncate text-xs text-mute">
          {product.vendor?.name || VENDOR_TYPE[product.vendor?.type]}
        </p>
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] font-sans text-sm font-medium leading-5">{product.name}</h3>
        <p className="mt-1 text-sm font-semibold">
          {price.from && <span className="text-xs font-normal text-mute">from </span>}
          {mvr(price.min)}
        </p>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, empty = 'No products found.' }) {
  if (!products || products.length === 0) {
    return <p className="rounded-xl border border-dashed border-line p-10 text-center text-mute">{empty}</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
