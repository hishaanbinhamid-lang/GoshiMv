import VendorPage from '@/components/VendorPage';
import { getVendorBySlug } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const v = await getVendorBySlug(slug);
  return { title: v ? v.name : 'Shop', description: v?.description || undefined };
}

export default async function ShopPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  return <VendorPage slug={slug} type="shop" basePath={`/shops/${slug}`} searchParams={sp} />;
}
