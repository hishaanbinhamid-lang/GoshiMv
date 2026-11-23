import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { saveCategoryAction, deleteCategoryAction } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  await requirePerm('categories');
  const db = adminDb();
  const [{ data: cats }, { data: counts }] = await Promise.all([
    db.from('categories').select('*').order('sort_order').order('name'),
    db.from('products').select('category_id').is('deleted_at', null).limit(10000),
  ]);
  const count = {};
  (counts || []).forEach((r) => { count[r.category_id] = (count[r.category_id] || 0) + 1; });
  const list = cats || [];
  const nameOf = (id) => list.find((c) => c.id === id)?.name;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Categories</h1>

      <form action={saveCategoryAction} className="card grid gap-3 p-4 sm:grid-cols-4">
        <input type="hidden" name="back" value="/admin/categories" />
        <div className="sm:col-span-2">
          <label className="label">New category name</label>
          <input name="name" required className="input" />
        </div>
        <div>
          <label className="label">Parent (optional)</label>
          <select name="parent_id" className="input">
            <option value="">None</option>
            {list.filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <div className="w-20">
            <label className="label">Order</label>
            <input name="sort_order" type="number" defaultValue={0} className="input" />
          </div>
          <button className="btn-dark flex-1">Add</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th>Name</th><th>Parent</th><th>Order</th><th>Products</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td colSpan={3}>
                  <form action={saveCategoryAction} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="back" value="/admin/categories" />
                    <input name="name" defaultValue={c.name} className="input w-48 py-1.5" />
                    <select name="parent_id" defaultValue={c.parent_id || ''} className="input w-40 py-1.5">
                      <option value="">No parent</option>
                      {list.filter((x) => !x.parent_id && x.id !== c.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                    <input name="sort_order" type="number" defaultValue={c.sort_order} className="input w-20 py-1.5" />
                    <button className="btn-ghost px-2 py-1 text-xs">Save</button>
                    {c.parent_id && <span className="text-xs text-mute">in {nameOf(c.parent_id)}</span>}
                  </form>
                </td>
                <td className="tabular-nums">{count[c.id] || 0}</td>
                <td className="text-right">
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="back" value="/admin/categories" />
                    <button className="btn-ghost px-2 py-1 text-xs text-red-700">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-mute">No categories yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
