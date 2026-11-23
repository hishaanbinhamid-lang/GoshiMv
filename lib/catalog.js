import { publicDb } from './supabase/admin';
import { cleanSearch } from './utils';

export const PRODUCT_CARD_SELECT =
  'id,name,slug,base_price,stock,has_variants,is_featured,nationwide,created_at,' +
  'vendor:vendors!inner(id,name,slug,type,opens_at,closes_at),' +
  'category:categories(id,name,slug),' +
  'images:product_images(url,thumb_url,is_primary,sort_order),' +
  'variants:product_variants(id,price,stock,is_active)';

export const PER_PAGE = 24;

export async function getVendors(type) {
  let q = publicDb().from('vendors').select('*').order('sort_order').order('name');
  if (type) q = q.eq('type', type);
  const { data } = await q;
  return data || [];
}

export async function getVendorBySlug(slug) {
  const { data } = await publicDb().from('vendors').select('*').eq('slug', slug).maybeSingle();
  return data;
}

export async function getCategories() {
  const { data } = await publicDb().from('categories').select('*').order('sort_order').order('name');
  return data || [];
}

/**
 * List products with search, filters, sorting and pagination.
 * opts: { q, type, vendor (slug), category (slug), min, max, instock, sort, page, featured, limit }
 */
export async function listProducts(opts = {}) {
  const db = publicDb();
  const page = Math.max(1, parseInt(opts.page || '1', 10) || 1);
  const limit = opts.limit || PER_PAGE;

  let query = db
    .from('products')
    .select(PRODUCT_CARD_SELECT, { count: 'exact' })
    .eq('is_active', true)
    .is('deleted_at', null)
    .eq('vendor.is_active', true);

  if (opts.type) query = query.eq('vendor.type', opts.type);
  if (opts.vendor) query = query.eq('vendor.slug', opts.vendor);
  if (opts.featured) query = query.eq('is_featured', true);

  if (opts.category) {
    const { data: cats } = await db.from('categories').select('id,slug,parent_id');
    const parent = (cats || []).find((c) => c.slug === opts.category);
    if (parent) {
      const ids = [parent.id, ...(cats || []).filter((c) => c.parent_id === parent.id).map((c) => c.id)];
      query = query.in('category_id', ids);
    } else {
      return { products: [], count: 0, page, pages: 0 };
    }
  }

  const min = parseFloat(opts.min);
  const max = parseFloat(opts.max);
  if (!Number.isNaN(min)) query = query.gte('base_price', min);
  if (!Number.isNaN(max)) query = query.lte('base_price', max);
  if (opts.instock) query = query.gt('stock', 0);

  const q = cleanSearch(opts.q);
  if (q) {
    const like = `%${q}%`;
    const [{ data: vs }, { data: cs }] = await Promise.all([
      db.from('vendors').select('id').ilike('name', like),
      db.from('categories').select('id').ilike('name', like),
    ]);
    const parts = [`name.ilike.${like}`, `description.ilike.${like}`];
    if (vs && vs.length) parts.push(`vendor_id.in.(${vs.map((v) => v.id).join(',')})`);
    if (cs && cs.length) parts.push(`category_id.in.(${cs.map((c) => c.id).join(',')})`);
    query = query.or(parts.join(','));
  }

  switch (opts.sort) {
    case 'price_asc':
      query = query.order('base_price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('base_price', { ascending: false });
      break;
    case 'name':
      query = query.order('name', { ascending: true });
      break;
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    default:
      query = query.order('is_featured', { ascending: false }).order('name', { ascending: true });
  }

  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data, count, error } = await query;
  if (error) {
    console.error('listProducts', error.message);
    return { products: [], count: 0, page, pages: 0 };
  }
  return { products: data || [], count: count || 0, page, pages: Math.ceil((count || 0) / limit) };
}

export async function getProductBySlug(slug) {
  const { data } = await publicDb()
    .from('products')
    .select(
      '*,vendor:vendors!inner(id,name,slug,type,opens_at,closes_at,is_active),category:categories(id,name,slug),' +
        'images:product_images(id,url,thumb_url,is_primary,sort_order),' +
        'variants:product_variants(id,name,options,price,stock,is_active,sort_order)'
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .is('deleted_at', null)
    .maybeSingle();
  if (!data) return null;
  data.images = (data.images || []).sort(
    (a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.sort_order - b.sort_order
  );
  data.variants = (data.variants || []).filter((v) => v.is_active).sort((a, b) => a.sort_order - b.sort_order);
  return data;
}
