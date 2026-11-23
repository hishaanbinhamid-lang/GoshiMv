import { NextResponse } from 'next/server';
import { getAdmin, can } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { toCSV } from '@/lib/csv';
import { cleanSearch, DELIVERY, STATUS } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const admin = await getAdmin();
  if (!admin || !can(admin.role, 'orders')) return new NextResponse('Not allowed', { status: 403 });
  const sp = Object.fromEntries(new URL(request.url).searchParams.entries());
  let q = adminDb().from('orders').select('*').order('created_at', { ascending: false }).limit(5000);
  if (sp.status === 'fee_needed') q = q.eq('status', 'pending').is('delivery_fee', null);
  else if (sp.status) q = q.eq('status', sp.status);
  if (sp.type) q = q.eq('delivery_type', sp.type);
  if (sp.from) q = q.gte('created_at', new Date(sp.from + 'T00:00:00+05:00').toISOString());
  if (sp.to) q = q.lte('created_at', new Date(sp.to + 'T23:59:59+05:00').toISOString());
  const term = cleanSearch(sp.q);
  if (term) q = q.or(`order_no.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data } = await q;
  const rows = (data || []).map((o) => ({
    order_no: o.order_no,
    date: o.created_at,
    status: STATUS[o.status]?.label || o.status,
    customer: o.customer_name,
    phone: o.phone,
    email: o.email || '',
    delivery: DELIVERY[o.delivery_type],
    address: Object.values(o.address || {}).filter(Boolean).join(' | '),
    subtotal: o.subtotal,
    delivery_fee: o.delivery_fee ?? '',
    total: o.total,
    rejection_reason: o.rejection_reason || '',
  }));
  const csv = toCSV(rows, ['order_no', 'date', 'status', 'customer', 'phone', 'email', 'delivery', 'address', 'subtotal', 'delivery_fee', 'total', 'rejection_reason']);
  return new NextResponse('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="goshimv-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
