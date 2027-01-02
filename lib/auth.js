import { redirect } from 'next/navigation';
import { sessionClient } from './supabase/server';
import { adminDb } from './supabase/admin';

export const ROLES = {
  super_admin: 'Super Admin',
  manager: 'Manager',
  order_staff: 'Order Staff',
  delivery: 'Delivery',
  shop_staff: 'Shop Staff',
  tulip_staff: 'Tulip Staff',
};

// Order-handling staff. Shop Staff is deliberately not included: they only manage their own products.
const ALL = ['super_admin', 'manager', 'order_staff', 'delivery'];

export const PERMS = {
  dashboard: ['super_admin', 'manager'],
  orders: ['super_admin', 'manager', 'order_staff'],
  approve: ['super_admin', 'manager', 'order_staff'],
  edit_order: ['super_admin', 'manager', 'order_staff'],
  products_view: ['super_admin', 'manager', 'order_staff', 'shop_staff'],
  products_edit: ['super_admin', 'manager', 'shop_staff'],
  vendors: ['super_admin', 'manager'],
  categories: ['super_admin', 'manager'],
  delivery: ['super_admin', 'manager', 'delivery'],
  goshi_delivery: ['super_admin', 'manager', 'order_staff', 'delivery'],
  tulip: ['super_admin', 'manager', 'tulip_staff'],
  users: ['super_admin'],
  donations: ['super_admin'],
  giveaway: ['super_admin', 'manager'],
  market: ['super_admin', 'manager'],
  preorder: ['super_admin', 'manager'],
  telegram: ['super_admin', 'manager', 'order_staff', 'delivery', 'shop_staff', 'tulip_staff'],
  settings: ['super_admin'],
  any: ALL,
};

export function can(role, perm) {
  return !!PERMS[perm] && PERMS[perm].includes(role);
}

export function homeFor(role) {
  if (role === 'delivery') return '/admin/delivery';
  if (role === 'order_staff') return '/admin/orders';
  if (role === 'shop_staff') return '/admin/products';
  if (role === 'tulip_staff') return '/admin/tulip';
  return '/admin';
}

export async function getAdmin() {
  try {
    const sb = await sessionClient();
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return null;
    const { data: profile } = await adminDb().from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!profile || !profile.is_active) return null;
    return { ...profile, email: profile.email || user.email };
  } catch {
    return null;
  }
}

// For pages: redirects if not allowed.
export async function requirePerm(perm) {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  if (!can(admin.role, perm)) redirect(homeFor(admin.role));
  return admin;
}

// For server actions: throws if not allowed.
export async function assertPerm(perm) {
  const admin = await getAdmin();
  if (!admin) throw new Error('Please log in again.');
  if (!can(admin.role, perm)) throw new Error('You do not have permission for this.');
  return admin;
}

// ----- Shop Staff: limited to the one shop / café linked to their account -----

// The shop this admin is limited to, or null if they can work with every shop.
// A Shop Staff account with no shop linked gets a value that matches nothing.
export function shopScope(admin) {
  if (!admin || admin.role !== 'shop_staff') return null;
  return admin.vendor_id || '00000000-0000-0000-0000-000000000000';
}

// Throws unless this admin may work with products of the given shop.
export function assertShop(admin, vendorId) {
  const scope = shopScope(admin);
  if (scope && scope !== vendorId) throw new Error('You can only manage products of your own shop.');
}

// Throws unless this admin may change the given product. Returns the product's vendor_id.
export async function assertProductAccess(admin, productId) {
  const { data: p } = await adminDb().from('products').select('vendor_id').eq('id', productId).maybeSingle();
  if (!p) throw new Error('Product not found');
  assertShop(admin, p.vendor_id);
  return p.vendor_id;
}
