import { NextResponse } from 'next/server';
import { getAdmin, can, shopScope } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { toCSV } from '@/lib/csv';
import { primaryImage } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAdmin();
  if (!admin || !can(admin.role, 'products_view')) return new NextResponse('Not allowed', { status: 403 });
  const scope = shopScope(admin);
  let q = adminDb()
    .from('products')
    .select('*, vendor:vendors(slug), category:categories(name), variants:product_variants(name,options,price,stock,sort_order), images:product_images(url,is_primary,sort_order)')
    .is('deleted_at', null);
  if (scope) q = q.eq('vendor_id', scope);
  const { data } = await q.order('name').limit(10000);
  const rows = (data || []).map((p) => {
    const vars = (p.variants || []).sort((a, b) => a.sort_order - b.sort_order);
    const optName = vars[0] ? Object.keys(vars[0].options || {})[0] || 'Option' : '';
    const img = primaryImage(p.images);
    return {
      vendor_slug: p.vendor?.slug,
      category: p.category?.name || '',
      name: p.name,
      slug: p.slug,
      description: p.description || '',
      base_price_mvr: p.base_price,
      stock: vars.length ? vars[0].stock : p.stock,
      variants: vars.length ? `${optName}:${vars.map((v) => `${v.name}=${v.price}`).join('|')}` : '',
      nationwide: p.nationwide ? 'yes' : 'no',
      featured: p.is_featured ? 'yes' : 'no',
      image_url: img ? img.url : '',
    };
  });
  const csv = toCSV(rows, ['vendor_slug', 'category', 'name', 'slug', 'description', 'base_price_mvr', 'stock', 'variants', 'nationwide', 'featured', 'image_url']);
  return new NextResponse('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="goshimv-products-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
