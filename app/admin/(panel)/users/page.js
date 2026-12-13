import { requirePerm, ROLES } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/utils';
import { createUserAction, updateUserAction } from '../../actions';

export const dynamic = 'force-dynamic';

const ROLE_HELP = {
  super_admin: 'Everything, including users and settings',
  manager: 'Dashboard, orders, products, shops, delivery',
  order_staff: 'Check slips, approve / reject orders',
  delivery: 'Delivery list, mark out for delivery / delivered',
  shop_staff: "Only their own shop's products: add, edit, price & stock",
  tulip_staff: 'Only Tulip (Temu orders): prices, payments, status & bank details',
};

export default async function UsersPage() {
  const me = await requirePerm('users');
  const db = adminDb();
  const [{ data: users }, { data: vendors }] = await Promise.all([
    db.from('profiles').select('*').order('created_at'),
    db.from('vendors').select('id,name').order('sort_order'),
  ]);
  const shopName = (id) => (vendors || []).find((v) => v.id === id)?.name;
  const ShopSelect = ({ value }) => (
    <select name="vendor_id" defaultValue={value || ''} className="input py-1.5">
      <option value="">— Shop (Shop Staff only) —</option>
      {(vendors || []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
    </select>
  );

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Users</h1>

      <form action={createUserAction} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="back" value="/admin/users" />
        <div>
          <label className="label">Full name</label>
          <input name="full_name" className="input" placeholder="Not needed for Shop Staff" />
        </div>
        <div>
          <label className="label">Email</label>
          <input name="email" type="email" required className="input" />
        </div>
        <div>
          <label className="label">Password (min 8)</label>
          <input name="password" type="text" minLength={8} required className="input" autoComplete="new-password" />
        </div>
        <div>
          <label className="label">Role</label>
          <select name="role" className="input" defaultValue="order_staff">
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Shop / Café</label>
          <ShopSelect />
        </div>
        <div className="flex items-end"><button className="btn-dark w-full">Add user</button></div>
        <p className="text-xs text-mute sm:col-span-2 lg:col-span-6">Share the email and password with the new staff member. They log in at goshimv.com/admin. For a <b>Shop Staff</b> account, choose their shop or café: they will only see and edit that shop&apos;s products, and the account is named after the shop automatically.</p>
      </form>

      <div className="grid gap-2 text-xs text-mute sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(ROLES).map(([k, v]) => (
          <p key={k} className="rounded-lg bg-white p-3"><b className="text-ink">{v}:</b> {ROLE_HELP[k]}</p>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Added</th><th>Change password</th><th></th></tr></thead>
          <tbody>
            {(users || []).map((u) => (
              <tr key={u.id} className={u.is_active ? '' : 'opacity-60'}>
                <td>
                  <p className="font-medium">{u.full_name || '—'}{u.id === me.id && <span className="text-xs text-mute"> (you)</span>}</p>
                  <p className="text-xs text-mute">{u.email}</p>
                </td>
                <td>
                  <form action={updateUserAction} className="flex flex-wrap items-center gap-1">
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="action" value="role" />
                    <input type="hidden" name="back" value="/admin/users" />
                    <select name="role" defaultValue={u.role} className="input w-36 py-1.5">
                      {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <div className="w-44"><ShopSelect value={u.vendor_id} /></div>
                    <button className="btn-ghost px-2 py-1 text-xs">Save</button>
                  </form>
                  {u.role === 'shop_staff' && <p className="mt-1 text-xs text-mute">Shop: {shopName(u.vendor_id) || 'none linked'}</p>}
                </td>
                <td><span className={`badge ${u.is_active ? 'border-ink' : 'border-line'}`}>{u.is_active ? 'Active' : 'Deactivated'}</span></td>
                <td className="text-xs text-mute">{formatDate(u.created_at)}</td>
                <td>
                  <form action={updateUserAction} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="action" value="password" />
                    <input type="hidden" name="back" value="/admin/users" />
                    <input name="password" type="text" minLength={8} placeholder="New password" className="input w-36 py-1.5" autoComplete="new-password" />
                    <button className="btn-ghost px-2 py-1 text-xs">Set</button>
                  </form>
                </td>
                <td className="text-right">
                  {u.id !== me.id && (
                    <form action={updateUserAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="action" value="toggle" />
                      <input type="hidden" name="back" value="/admin/users" />
                      <button className="btn-ghost px-2 py-1 text-xs">{u.is_active ? 'Deactivate' : 'Activate'}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
