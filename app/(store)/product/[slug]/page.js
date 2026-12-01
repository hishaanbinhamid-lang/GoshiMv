import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug, listProducts } from '@/lib/catalog';
import AddToCart from '@/components/AddToCart';
import Gallery from '@/components/Gallery';
import { ProductGrid } from '@/components/ProductCard';
import ShareProduct from '@/components/ShareProduct';
import { hoursLabel, mvr, priceInfo, SITE_URL, vendorPath, VENDOR_TYPE } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: 'Product not found' };
  const pr = priceInfo(p);
  const price = (pr.from ? 'from ' : '') + mvr(pr.min);
  const description = `${price} · ${p.vendor.name}${p.nationwide ? ' · Delivered nationwide' : ' · Delivered on Hdh. Nellaidhoo'}. ${p.description || ''}`.trim();
  const url = `${SITE_URL}/product/${p.slug}`;
  const image = p.images[0] ? p.images[0].url : `${SITE_URL}/logo-black.png`;
  return {
    title: p.name,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, siteName: 'Goshi MV', title: `${p.name} – ${price}`, description, images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', title: `${p.name} – ${price}`, description, images: [image] },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const { products: related } = await listProducts({ vendor: product.vendor.slug, limit: 5 });
  const pr = priceInfo(product);

  return (
    <div className="container-x mt-8">
      <nav className="mb-6 text-sm text-mute">
        <Link href="/" className="hover:text-ink">Home</Link> /{' '}
        <Link href={vendorPath(product.vendor)} className="hover:text-ink">{product.vendor.name}</Link>
        {product.category && <> / <span>{product.category.name}</span></>}
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <Gallery images={product.images} name={product.name} />
        <div>
          <Link href={vendorPath(product.vendor)} className="text-sm text-mute hover:text-ink">
            {VENDOR_TYPE[product.vendor.type]} · {product.vendor.name}
          </Link>
          <h1 className="mt-2 text-3xl md:text-4xl">{product.name}</h1>
          {product.nationwide ? (
            <p className="mt-2"><span className="badge border-ink bg-ink text-white">Nationwide delivery available</span></p>
          ) : (
            <p className="mt-2 text-sm text-mute">Delivered on Nellaidhoo only{product.vendor.type !== 'rashu' ? ` · ${hoursLabel(product.vendor)}` : ''}</p>
          )}
          <AddToCart product={product} />
          {product.description && (
            <div className="mt-8 border-t border-line pt-6">
              <h2 className="text-lg">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-mute">{product.description}</p>
            </div>
          )}
          <ShareProduct
            url={`${SITE_URL}/product/${product.slug}`}
            title={product.name}
            price={(pr.from ? 'from ' : '') + mvr(pr.min)}
          />
        </div>
      </div>

      {related.filter((r) => r.id !== product.id).length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl">More from {product.vendor.name}</h2>
          <ProductGrid products={related.filter((r) => r.id !== product.id).slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
