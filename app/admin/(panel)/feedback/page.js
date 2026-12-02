import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr } from '@/lib/utils';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';
const PER = 30;

const Stars = ({ n }) => (
  <span className="whitespace-nowrap text-amber-400">{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>
);

export default async function FeedbackPage({ searchParams }) {
  await requirePerm('orders');
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);
  const stars = parseInt(sp.stars || '', 10);
  const db = adminDb();

  let q = db
    .from('order_feedback')
    .select('id,rating,comment,created_at,order:orders(id,order_no,customer_name,phone,total)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((page - 1) * PER, page * PER - 1);
  if (stars >= 1 && stars <= 5) q = q.eq('rating', stars);

  const [{ data: rows, count }, { data: all }] = await Promise.all([q, db.from('order_feedback').select('rating').limit(10000)]);
  const total = (all || []).length;
  const avg = total ? (all.reduce((s, r) => s + r.rating, 0) / total).toFixed(1) : '–';
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: (all || []).filter((r) => r.rating === n).length }));

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Customer feedback</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs uppercase tracking-wide text-mute">Average rating</p>
          <p className="mt-1 text-4xl font-semibold">{avg}<span className="text-lg text-mute"> / 5</span></p>
          <p className="text-sm text-mute">{total} review{total === 1 ? '' : 's'}</p>
        </div>
        <div className="card space-y-1 p-5 md:col-span-2">
          {dist.map(({ n, c }) => (
            <Link key={n} href={sp.stars == n ? '/admin/feedback' : `/admin/feedback?stars=${n}`} className={`flex items-center gap-3 rounded px-1 text-sm ${sp.stars == n ? 'bg-sand' : 'hover:bg-sand'}`}>
              <span className="w-8">{n} ★</span>
              <span className="h-2 flex-1 overflow-hidden rounded bg-sand">
                <span className="block h-full bg-amber-400" style={{ width: total ? `${(c / total) * 100}%` : 0 }} />
              </span>
              <span className="w-8 text-right text-mute">{c}</span>
            </Link>
          ))}
        </div>
      </div>

      {sp.stars && <p className="text-sm">Showing {sp.stars}-star feedback · <Link href="/admin/feedback" className="underline">show all</Link></p>}

      <div className="card overflow-x-auto">
        <table className="table-x">
          <thead><tr><th>Rating</th><th>Comment</th><th>Order</th><th>Customer</th><th>Date</th></tr></thead>
          <tbody>
            {(rows || []).map((f) => (
              <tr key={f.id}>
                <td><Stars n={f.rating} /></td>
                <td className="max-w-md text-sm">{f.comment || <span className="text-mute">No comment</span>}</td>
                <td>{f.order ? <Link href={`/admin/orders/${f.order.id}`} className="font-medium hover:underline">{f.order.order_no}</Link> : '—'}<div className="text-xs text-mute">{f.order ? mvr(f.order.total) : ''}</div></td>
                <td className="text-sm">{f.order?.customer_name}<div className="text-xs text-mute">{f.order?.phone}</div></td>
                <td className="whitespace-nowrap text-xs text-mute">{formatDate(f.created_at)}</td>
              </tr>
            ))}
            {(!rows || rows.length === 0) && <tr><td colSpan={5} className="py-10 text-center text-mute">No feedback yet</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.ceil((count || 0) / PER)} basePath="/admin/feedback" params={sp} />
    </div>
  );
}
