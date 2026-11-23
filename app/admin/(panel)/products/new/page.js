import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import ProductForm from '../ProductForm';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requirePerm('products_edit');
  const db = adminDb();
  const [{ data: vendors }, { data: categories }] = await Promise.all([
    db.from('vendors').select('id,name,type').order('sort_order'),
    db.from('categories').select('id,name').order('name'),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Add product</h1>
      <ProductForm vendors={vendors || []} categories={categories || []} />
    </div>
  );
}
