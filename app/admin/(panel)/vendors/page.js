import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { hoursLabel, VENDOR_TYPE } from '@/lib/utils';
import VendorForm from './VendorForm';

export const dynamic = 'force-dynamic';

export default async function VendorsPage({ searchParams }) {
  await requirePerm('vendors');
  const sp = await searchParams;
  const db = adminDb();
  const [{ data: vendors }, { data: prods }] = await Promise.all([
    db.from('vendors').select('*').order('type').order('sort_order'),
    db.from('products').select('vendor_id').is('deleted_at', null).limit(10000),
  ]);
  const count = {};
  (prods || []).forEach((p) => { count[p.vendor_id] = (count[p.vendor_id] || 0) + 1; });
  const editing = sp.edit === 'new' ? {} : (vendors || []).find((v) => v.id === sp.edit);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl">Shops &amp; Cafés</h1>
        <Link href="/admin/vendors?edit=new" className="btn-dark">+ Add shop / café</Link>
      </div>

      {editing && (
        <section className="card p-5">
          <h2 className="mb-4 text-xl">{editing.id ? `Edit ${editing.name}` : 'Add shop / café'}</h2>
          <VendorForm vendor={editing} />
        </section>
      )}

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th></th><th>Name</th><th>Type</th><th>Hours</th><th>Products</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {(vendors || []).map((v) => (
              <tr key={v.id} className={v.is_active ? '' : 'opacity-60'}>
                <td className="w-12">{v.logo_url ? <img src={v.logo_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm text-white">{v.name[0]}</div>}</td>
                <td className="font-medium">{v.name}<div className="text-xs text-mute">/{v.slug}</div></td>
                <td>{VENDOR_TYPE[v.type]}</td>
                <td className="text-xs">{hoursLabel(v)}</td>
                <td className="tabular-nums"><Link href={`/admin/products?vendor=${v.id}`} className="underline">{count[v.id] || 0}</Link></td>
                <td><span className={`badge ${v.is_active ? 'border-ink' : 'border-line text-mute'}`}>{v.is_active ? 'Active' : 'Hidden'}</span></td>
                <td className="text-right"><Link href={`/admin/vendors?edit=${v.id}`} className="btn-ghost px-2 py-1 text-xs">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
