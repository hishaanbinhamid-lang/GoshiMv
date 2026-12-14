import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { formatDate, mvr } from '@/lib/utils';
import { donationReceivedAction, donationNotReceivedAction, donationPendingAction } from '../../donation-actions';

export const dynamic = 'force-dynamic';

const TONE = {
  pending: 'bg-amber-50 text-amber-800 border-amber-300',
  confirmed: 'bg-green-50 text-green-800 border-green-300',
  rejected: 'bg-red-50 text-red-700 border-red-300',
};
const LABEL = { pending: 'To check', confirmed: 'Received', rejected: 'Not received' };

export default async function DonationsPage({ searchParams }) {
  await requirePerm('donations');
  const sp = await searchParams;
  const db = adminDb();
  let q = db.from('donations').select('*').order('created_at', { ascending: false }).limit(200);
  if (LABEL[sp.status]) q = q.eq('status', sp.status);
  const [{ data: rows }, { data: all }] = await Promise.all([q, db.from('donations').select('amount,status').limit(10000)]);
  const received = (all || []).filter((d) => d.status === 'confirmed');
  const total = received.reduce((s, d) => s + Number(d.amount), 0);
  const pending = (all || []).filter((d) => d.status === 'pending').length;
  const withSlips = await Promise.all(
    (rows || []).map(async (d) => ({ ...d, url: (await db.storage.from('receipts').createSignedUrl(d.slip_path, 60 * 30)).data?.signedUrl }))
  );
  const back = `/admin/donations${sp.status ? `?status=${sp.status}` : ''}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Donations</h1>
        <a href="/support" target="_blank" className="btn-light">Support page ↗</a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><p className="text-xs uppercase tracking-wide text-mute">Received in total</p><p className="mt-1 text-3xl font-semibold">{mvr(total)}</p></div>
        <div className="card p-5"><p className="text-xs uppercase tracking-wide text-mute">Supporters</p><p className="mt-1 text-3xl font-semibold">{received.length}</p></div>
        <div className="card p-5"><p className="text-xs uppercase tracking-wide text-mute">Receipts to check</p><p className="mt-1 text-3xl font-semibold">{pending}</p></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[['', 'All'], ['pending', 'To check'], ['confirmed', 'Received'], ['rejected', 'Not received']].map(([k, l]) => (
          <Link key={k} href={k ? `/admin/donations?status=${k}` : '/admin/donations'} className={`rounded-full border px-3 py-1.5 text-sm ${(sp.status || '') === k ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{l}</Link>
        ))}
      </div>

      <div className="space-y-4">
        {withSlips.map((d) => (
          <div key={d.id} className="card flex flex-wrap gap-5 p-5">
            <a href={d.url} target="_blank" className="flex h-32 w-28 flex-none items-center justify-center overflow-hidden rounded-lg border border-line bg-sand text-xs text-mute">
              {d.slip_mime === 'application/pdf' ? 'Open PDF' : d.url ? <img src={d.url} alt="Receipt" className="h-full w-full object-cover" /> : 'No receipt'}
            </a>
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl font-semibold">{mvr(d.amount)}</p>
                <span className={`badge ${TONE[d.status]}`}>{LABEL[d.status]}</span>
              </div>
              <p><b>{d.name || 'Anonymous'}</b>{d.phone ? ` · ${d.phone}` : ''}{d.show_name ? ' · may be thanked by name' : ''}</p>
              {d.message && <p className="text-mute">“{d.message}”</p>}
              <p className="text-xs text-mute">{formatDate(d.created_at)}{d.admin_note ? ` · Note: ${d.admin_note}` : ''}</p>
            </div>
            <form action={donationReceivedAction} className="flex w-full flex-wrap items-end gap-2 sm:w-auto sm:flex-col sm:items-stretch">
              <input type="hidden" name="id" value={d.id} />
              <input type="hidden" name="back" value={back} />
              <input name="admin_note" defaultValue={d.admin_note || ''} placeholder="Note (optional)" className="input w-48" />
              {d.status !== 'confirmed' && <button formAction={donationReceivedAction} className="btn-dark">✓ Received</button>}
              {d.status !== 'rejected' && <button formAction={donationNotReceivedAction} className="btn-light">Not received</button>}
              {d.status !== 'pending' && <button formAction={donationPendingAction} className="text-xs text-mute underline">Back to “to check”</button>}
            </form>
          </div>
        ))}
        {withSlips.length === 0 && <p className="card p-10 text-center text-mute">No donations yet</p>}
      </div>
    </div>
  );
}
