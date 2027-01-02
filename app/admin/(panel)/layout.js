import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdmin, can, ROLES } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { logout } from '../actions';
import AdminNav from './AdminNav';
import Flash from './Flash';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false } };

const ITEMS = [
  { href: '/admin', label: 'Dashboard', perm: 'dashboard' },
  { href: '/admin/orders', label: 'Orders', perm: 'orders', badge: 'orders' },
  { href: '/admin/delivery', label: 'Delivery', perm: 'delivery', badge: 'delivery' },
  { href: '/admin/goshi-delivery', label: 'Goshi Delivery', perm: 'goshi_delivery', badge: 'gd' },
  { href: '/admin/tulip', label: 'Tulip (Temu)', perm: 'tulip', badge: 'tl' },
  { href: '/admin/feedback', label: 'Feedback', perm: 'orders' },
  { href: '/admin/products', label: 'Products', perm: 'products_view' },
  { href: '/admin/categories', label: 'Categories', perm: 'categories' },
  { href: '/admin/vendors', label: 'Shops & Cafés', perm: 'vendors' },
  { href: '/admin/users', label: 'Users', perm: 'users' },
  { href: '/admin/giveaway', label: 'Giveaway', perm: 'giveaway', badge: 'gw' },
  { href: '/admin/market', label: 'Marketplace', perm: 'market', badge: 'mk' },
  { href: '/admin/preorders', label: 'Pre-orders', perm: 'preorder', badge: 'po' },
  { href: '/admin/donations', label: 'Donations', perm: 'donations', badge: 'dn' },
  { href: '/admin/settings', label: 'Settings', perm: 'settings' },
  { href: '/admin/telegram', label: 'Telegram alerts', perm: 'telegram' },
];

export default async function PanelLayout({ children }) {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');

  const db = adminDb();
  await db.rpc('expire_unpaid_orders');
  const [{ count: slips }, { count: feeNeeded }, { count: toDeliver }, { count: gdOpen }, { count: tlOpen }, { count: dnNew }, { count: gwNew }, { count: mkNew }, { count: poNew }, { count: poPay }] = await Promise.all([
    db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'slip_uploaded'),
    db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending').is('delivery_fee', null),
    db.from('orders').select('id', { count: 'exact', head: true }).in('status', ['approved', 'out_for_delivery']),
    // Goshi Delivery: new requests needing a charge, jobs to move, and payments to confirm
    db.from('delivery_requests').select('id', { count: 'exact', head: true }).in('status', ['requested', 'accepted', 'picked_up', 'delivered']),
    // Tulip: new requests to price and receipts to check
    db.from('tulip_requests').select('id', { count: 'exact', head: true }).in('status', ['requested', 'slip_uploaded']),
    db.from('donations').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    // Giveaway: items waiting for approval
    db.from('giveaways').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    // Marketplace listings waiting for approval
    db.from('market_listings').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    // Pre-order items to approve, and payments to check
    db.from('preorder_items').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    db.from('preorder_orders').select('id', { count: 'exact', head: true }).eq('status', 'checking'),
  ]);
  const badges = { orders: (slips || 0) + (feeNeeded || 0), delivery: toDeliver || 0, gd: gdOpen || 0, tl: tlOpen || 0, dn: dnNew || 0, gw: gwNew || 0, mk: mkNew || 0, po: (poNew || 0) + (poPay || 0) };
  const items = ITEMS.filter((i) => can(admin.role, i.perm)).map((i) => ({ ...i, count: i.badge ? badges[i.badge] : 0 }));

  return (
    <div className="min-h-screen bg-sand/60 lg:flex">
      <aside className="no-print border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 p-4 lg:block">
          <Link href="/admin" className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="" className="h-9 w-9" />
            <span className="font-serif text-lg font-semibold">Goshi MV</span>
          </Link>
          <Link href="/" target="_blank" className="text-xs text-mute underline lg:mt-2 lg:block">View website ↗</Link>
        </div>
        <AdminNav items={items} />
        <div className="hidden border-t border-line p-4 text-xs lg:absolute lg:bottom-0 lg:block lg:w-full">
          <p className="truncate font-medium">{admin.full_name || admin.email}</p>
          <p className="text-mute">{ROLES[admin.role]}</p>
          <form action={logout} className="mt-2">
            <button className="underline">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="no-print flex items-center justify-end gap-3 border-b border-line bg-white px-4 py-2 text-xs lg:hidden">
          <span>{admin.full_name || admin.email} · {ROLES[admin.role]}</span>
          <form action={logout}><button className="underline">Sign out</button></form>
        </div>
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <Suspense fallback={null}>
            <Flash />
          </Suspense>
          {children}
        </div>
      </div>
    </div>
  );
}
