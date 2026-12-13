import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr, cleanSearch } from '@/lib/utils';
import { TL_STATUS } from '@/lib/tulip';
import { getSettings } from '@/lib/settings';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';
const PER = 30;

const TABS = [
  ['', 'All'],
  ['requested', 'New (send price)'],
  ['quoted', 'Waiting for payment'],
  ['slip_uploaded', 'Check receipt'],
  ['paid', 'To order on Temu'],
  ['ordered', 'Ordered'],
  ['arrived', 'To deliver'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
];

export default async function TulipList({ searchParams }) {
  await requirePerm('tulip');
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const db = adminDb();

  let q = db.from('tulip_requests').select('id,request_no,status,customer_name,phone,island,total,created_at,tulip_items(count)', { count: 'exact' });
  if (sp.status && TL_STATUS[sp.status]) q = q.eq('status', sp.status);
  const term = cleanSearch(sp.q);
  if (term) q = q.or(`request_no.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  q = q.order('created_at', { ascending: false }).range((page - 1) * PER, page * PER - 1);

  const counted = ['requested', 'slip_uploaded', 'paid', 'arrived'];
  const [{ data: rows, count }, settings, ...counts] = await Promise.all([
    q,
    getSettings(),
    ...counted.map((s) => db.from('tulip_requests').select('id', { count: 'exact', head: true }).eq('status', s)),
  ]);
  const badge = Object.fromEntries(counted.map((s, i) => [s, counts[i].count]));
  const t = settings.tulip || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Tulip · Temu orders</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/tulip/settings" className="btn-light">Bank details &amp; settings</Link>
          <a href="/tulip" target="_blank" className="btn-light">Customer page ↗</a>
        </div>
      </div>
      {(!t.bank_accounts || t.bank_accounts.length === 0) && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Add Tulip&apos;s bank account in <Link href="/admin/tulip/settings" className="underline">Bank details &amp; settings</Link> so customers know where to pay.
        </p>
      )}
      {t.is_open === false && <p className="rounded-lg border border-line bg-sand p-3 text-sm">Tulip is closed for new requests (change in settings).</p>}

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={k ? `/admin/tulip?status=${k}` : '/admin/tulip'}
            className={`rounded-full border px-3 py-1.5 text-sm ${(sp.status || '') === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
          >
            {label}
            {badge[k] > 0 && <span className="ml-1.5 font-semibold">{badge[k]}</span>}
          </Link>
        ))}
      </div>

      <form className="flex gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q || ''} placeholder="Search TL number, name or phone" className="input max-w-sm" />
        <button className="btn-dark">Search</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th>Request</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {(rows || []).map((r) => {
              const st = TL_STATUS[r.status] || { label: r.status, tone: '' };
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/admin/tulip/${r.id}`} className="font-medium hover:underline">{r.request_no}</Link>
                    <div className="text-xs text-mute">{formatDate(r.created_at)}</div>
                  </td>
                  <td className="text-sm">{r.customer_name}<div className="text-xs text-mute">{r.phone} · {r.island}</div></td>
                  <td className="text-sm">{r.tulip_items?.[0]?.count ?? '–'}</td>
                  <td className="whitespace-nowrap text-sm">{r.total === null ? <span className="font-semibold text-red-700">Not priced</span> : mvr(r.total)}</td>
                  <td><span className={`badge ${st.tone}`}>{st.label}</span></td>
                </tr>
              );
            })}
            {(!rows || rows.length === 0) && <tr><td colSpan={5} className="py-10 text-center text-mute">No requests</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.ceil((count || 0) / PER)} basePath="/admin/tulip" params={sp} />
    </div>
  );
}
