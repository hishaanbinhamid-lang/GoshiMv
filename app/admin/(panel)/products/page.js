import Link from 'next/link';
import { requirePerm, can, shopScope } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { mvr, primaryImage, cleanSearch } from '@/lib/utils';
import Pagination from '@/components/Pagination';
import { quickUpdateProduct, productToggleAction, productDuplicateAction, productDeleteAction } from '../../actions';
import CsvImport from './CsvImport';

export const dynamic = 'force-dynamic';
const PER = 40;

export default async function ProductsPage({ searchParams }) {
  const admin = await requirePerm('products_view');
  const edit = can(admin.role, 'products_edit');
  const scope = shopScope(admin); // Shop Staff: only their own shop
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const db = adminDb();

  let q = db
    .from('products')
    .select('id,name,slug,base_price,stock,has_variants,is_active,is_featured,is_sample,nationwide,low_stock_threshold,vendor:vendors(id,name,type),category:categories(name),images:product_images(url,thumb_url,is_primary,sort_order)', { count: 'exact' })
    .is('deleted_at', null);
  const term = cleanSearch(sp.q);
  if (term) q = q.ilike('name', `%${term}%`);
  if (scope) q = q.eq('vendor_id', scope);
  else if (sp.vendor) q = q.eq('vendor_id', sp.vendor);
  if (sp.category) q = q.eq('category_id', sp.category);
  if (sp.status === 'active') q = q.eq('is_active', true);
  if (sp.status === 'hidden') q = q.eq('is_active', false);
  if (sp.status === 'out') q = q.lte('stock', 0);
  if (sp.status === 'low') q = q.lte('stock', 5);
  q = q.order('created_at', { ascending: false }).range((page - 1) * PER, page * PER - 1);

  const [{ data: products, count }, { data: vendors }, { data: categories }] = await Promise.all([
    q,
    scope ? db.from('vendors').select('id,name').eq('id', scope) : db.from('vendors').select('id,name').order('sort_order'),
    db.from('categories').select('id,name').order('name'),
  ]);
  const pages = Math.ceil((count || 0) / PER);
  const back = `/admin/products?${new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && !['ok', 'error'].includes(k))).toString()}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Products</h1>
          {scope && <p className="text-sm text-mute">{vendors && vendors[0] ? vendors[0].name : 'No shop linked to your account yet. Ask Goshi MV to link your shop.'}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/admin/export/products" className="btn-light">Export CSV</a>
          {edit && <CsvImport />}
          {edit && <Link href="/admin/products/new" className="btn-dark">+ Add product</Link>}
        </div>
      </div>

      <form className="card grid grid-cols-2 gap-3 p-4 md:grid-cols-5">
        <div className="col-span-2">
          <label className="label">Search</label>
          <input name="q" defaultValue={sp.q || ''} placeholder="Product name" className="input" />
        </div>
        {!scope && <div>
          <label className="label">Shop / Café</label>
          <select name="vendor" defaultValue={sp.vendor || ''} className="input">
            <option value="">All</option>
            {(vendors || []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>}
        <div>
          <label className="label">Category</label>
          <select name="category" defaultValue={sp.category || ''} className="input">
            <option value="">All</option>
            {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Status</label>
          <select name="status" defaultValue={sp.status || ''} className="input">
            <option value="">All</option>
            <option value="active">Visible</option>
            <option value="hidden">Hidden</option>
            <option value="low">Low stock (≤5)</option>
            <option value="out">Out of stock</option>
          </select>
        </div>
        <div className="col-span-2 flex justify-end gap-2 md:col-span-5">
          <Link href="/admin/products" className="btn-ghost">Clear</Link>
          <button className="btn-dark">Filter</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead>
            <tr><th></th><th>Product</th><th>Shop</th><th>Price (MVR)</th><th>Stock</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {(products || []).map((p) => {
              const img = primaryImage(p.images);
              return (
                <tr key={p.id} className={p.is_active ? '' : 'opacity-60'}>
                  <td className="w-14">{img ? <img src={img.thumb_url || img.url} alt="" className="h-11 w-11 rounded object-cover" /> : <div className="h-11 w-11 rounded bg-sand" />}</td>
                  <td>
                    {edit ? <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">{p.name}</Link> : <span className="font-medium">{p.name}</span>}
                    <div className="text-xs text-mute">
                      {p.category?.name || 'No category'}
                      {p.has_variants && ' · has options'}
                      {p.is_featured && ' · featured'}
                      {p.vendor?.type === 'rashu' && (p.nationwide ? ' · nationwide' : ' · Nellaidhoo only')}
                      {p.is_sample && ' · sample'}
                    </div>
                  </td>
                  <td className="text-xs">{p.vendor?.name}</td>
                  <td colSpan={2}>
                    {edit && !p.has_variants ? (
                      <form action={quickUpdateProduct} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <input name="price" type="number" step="0.01" min="0" defaultValue={p.base_price} className="input w-24 py-1" aria-label="Price" />
                        <input name="stock" type="number" min="0" defaultValue={p.stock} className={`input w-20 py-1 ${p.stock <= p.low_stock_threshold ? 'border-red-400' : ''}`} aria-label="Stock" />
                        <button className="btn-ghost px-2 py-1 text-xs">Save</button>
                      </form>
                    ) : (
                      <span className="flex gap-6 tabular-nums">
                        <span>{p.has_variants ? 'from ' : ''}{mvr(p.base_price)}</span>
                        <span className={p.stock <= p.low_stock_threshold ? 'font-semibold text-red-700' : ''}>{p.stock}</span>
                      </span>
                    )}
                  </td>
                  <td><span className={`badge ${p.is_active ? 'border-ink' : 'border-line text-mute'}`}>{p.is_active ? 'Visible' : 'Hidden'}</span></td>
                  <td className="whitespace-nowrap text-right">
                    {edit && (
                      <form action={productToggleAction} className="inline-flex gap-1">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <button formAction={productToggleAction} className="btn-ghost px-2 py-1 text-xs">{p.is_active ? 'Hide' : 'Show'}</button>
                        <button formAction={productDuplicateAction} className="btn-ghost px-2 py-1 text-xs">Duplicate</button>
                        <button formAction={productDeleteAction} className="btn-ghost px-2 py-1 text-xs text-red-700">Delete</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {(!products || products.length === 0) && <tr><td colSpan={7} className="py-10 text-center text-mute">No products found</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-mute">{count || 0} products</p>
      <Pagination page={page} pages={pages} basePath="/admin/products" params={sp} />
    </div>
  );
}
