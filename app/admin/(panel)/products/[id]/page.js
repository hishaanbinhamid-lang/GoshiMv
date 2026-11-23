import { notFound } from 'next/navigation';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import ProductForm from '../ProductForm';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }) {
  await requirePerm('products_edit');
  const { id } = await params;
  const db = adminDb();
  const [{ data: product }, { data: vendors }, { data: categories }] = await Promise.all([
    db.from('products').select('*, variants:product_variants(*), images:product_images(*)').eq('id', id).is('deleted_at', null).maybeSingle(),
    db.from('vendors').select('id,name,type').order('sort_order'),
    db.from('categories').select('id,name').order('name'),
  ]);
  if (!product) notFound();
  product.variants = (product.variants || []).sort((a, b) => a.sort_order - b.sort_order);
  product.images = (product.images || []).sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.sort_order - b.sort_order);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Edit product</h1>
      <ProductForm product={product} vendors={vendors || []} categories={categories || []} />
    </div>
  );
}
