import { redirect } from 'next/navigation';
import { sessionClient } from './supabase/server';
import { adminDb } from './supabase/admin';

export const ROLES = {
  super_admin: 'Super Admin',
  manager: 'Manager',
  order_staff: 'Order Staff',
  delivery: 'Delivery',
};

const ALL = ['super_admin', 'manager', 'order_staff', 'delivery'];

export const PERMS = {
  dashboard: ['super_admin', 'manager'],
  orders: ['super_admin', 'manager', 'order_staff'],
  approve: ['super_admin', 'manager', 'order_staff'],
  edit_order: ['super_admin', 'manager', 'order_staff'],
  products_view: ['super_admin', 'manager', 'order_staff'],
  products_edit: ['super_admin', 'manager'],
  vendors: ['super_admin', 'manager'],
  categories: ['super_admin', 'manager'],
  delivery: ['super_admin', 'manager', 'delivery'],
  users: ['super_admin'],
  settings: ['super_admin'],
  any: ALL,
};

export function can(role, perm) {
  return !!PERMS[perm] && PERMS[perm].includes(role);
}

export function homeFor(role) {
  if (role === 'delivery') return '/admin/delivery';
  if (role === 'order_staff') return '/admin/orders';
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
