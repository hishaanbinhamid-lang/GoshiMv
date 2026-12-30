import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withPhotoUrls } from '@/lib/giveawayPhotos';
import { formatDate } from '@/lib/utils';
import { GW_CATEGORIES, GW_CONDITIONS, GW_STATUS, gwNo } from '@/lib/giveaway';
import {
  giveawaySaveAction,
  giveawayApproveAction,
  giveawayRejectAction,
  giveawayAvailableAction,
  giveawayReserveAction,
  giveawayGivenAction,
  giveawayDeleteAction,
  giveawayRequestContactedAction,
  giveawayRequestChosenAction,
} from '../../../giveaway-actions';

export const dynamic = 'force-dynamic';

const REQ = { new: 'New', contacted: 'Called', chosen: 'Chosen' };

export default async function AdminGiveawayItem({ params }) {
  await requirePerm('giveaway');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = adminDb();
  const [{ data: raw }, { data: reqs }] = await Promise.all([
    db.from('giveaways').select('*').eq('id', id).maybeSingle(),
    db.from('giveaway_requests').select('*').eq('giveaway_id', id).order('created_at'),
  ]);
  if (!raw) notFound();
  const [g] = await withPhotoUrls([raw], 60 * 30);
  const st = GW_STATUS[g.status];

  return (
    <div className="space-y-5">
      <Link href={`/admin/giveaway?status=${g.status}`} className="text-sm text-mute underline">← Giveaway</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{gwNo(g.item_no)}</h1>
        <span className={`badge ${st.tone}`}>{st.label}</span>
        {['available', 'reserved', 'given'].includes(g.status) && (
          <a href={`/giveaway/${g.item_no}`} target="_blank" className="text-sm underline">View on website ↗</a>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="card p-5">
            <div className="flex flex-wrap gap-3">
              {g.photoUrls.map((u, i) => (
                <a key={u} href={u} target="_blank" rel="noreferrer">
                  <img src={u} alt={`Photo ${i + 1}`} className="h-36 w-36 rounded-lg border border-line object-cover" />
                </a>
              ))}
              {!g.photoUrls.length && <p className="text-sm text-mute">No photos</p>}
            </div>
          </div>

          <form action={giveawaySaveAction} className="card space-y-4 p-5">
            <input type="hidden" name="id" value={g.id} />
            <p className="font-semibold">Item details <span className="text-xs font-normal text-mute">(you can correct anything before approving)</span></p>
            <div>
              <label className="label">Title</label>
              <input name="title" defaultValue={g.title} maxLength={80} className="input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Category</label>
                <select name="category" defaultValue={g.category} className="input">
                  {GW_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.emoji} {c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Condition</label>
                <select name="condition" defaultValue={g.condition || ''} className="input">
                  <option value="">-</option>
                  {GW_CONDITIONS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Size / age</label>
                <input name="size" defaultValue={g.size || ''} maxLength={40} className="input" />
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea name="description" defaultValue={g.description || ''} rows={3} maxLength={600} className="input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Island (pickup)</label>
                <input name="island" defaultValue={g.island} maxLength={60} className="input" />
              </div>
              <div>
                <label className="label">Admin note (not shown on website)</label>
                <input name="admin_note" defaultValue={g.admin_note || ''} maxLength={300} className="input" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              {g.status === 'pending' && <button formAction={giveawayApproveAction} className="btn bg-[#2F7D4F] text-white hover:bg-[#256641]">✓ Approve & publish</button>}
              <button formAction={giveawaySaveAction} className="btn-light">Save changes</button>
              {g.status !== 'rejected' && <button formAction={giveawayRejectAction} className="btn-danger">Hide / reject</button>}
            </div>
          </form>
        </div>

        <div className="space-y-5">
          <div className="card space-y-1 p-5 text-sm">
            <p className="label">Giver</p>
            <p className="text-lg font-semibold">{g.giver_name}</p>
            <p><a href={`tel:${g.giver_phone}`} className="underline">{g.giver_phone}</a> · <a href={`https://wa.me/960${g.giver_phone}`} target="_blank" className="underline">WhatsApp</a> · <a href={`viber://chat?number=%2B960${g.giver_phone}`} className="underline">Viber</a></p>
            <p className="text-mute">{g.island}</p>
            {g.pickup_note && <p className="text-mute">Pickup: {g.pickup_note}</p>}
            <p className="pt-2 text-xs text-mute">Sent {formatDate(g.created_at)}{g.given_at ? ` · Given ${formatDate(g.given_at)}` : ''}</p>
          </div>

          <form action={giveawayGivenAction} className="card space-y-2 p-5">
            <input type="hidden" name="id" value={g.id} />
            <p className="label">Status</p>
            {g.status !== 'available' && g.status !== 'pending' && <button formAction={giveawayAvailableAction} className="btn-light w-full">Make available again</button>}
            {g.status === 'available' && <button formAction={giveawayReserveAction} className="btn-light w-full">Mark as reserved</button>}
            {['available', 'reserved'].includes(g.status) && <button formAction={giveawayGivenAction} className="btn-dark w-full">♥ Mark as given away</button>}
            <button formAction={giveawayDeleteAction} className="w-full pt-2 text-xs text-red-700 underline">Delete item and photos</button>
          </form>

          <div className="card p-5">
            <p className="label">People who want it ({(reqs || []).length})</p>
            <div className="mt-2 space-y-3">
              {(reqs || []).map((r) => (
                <div key={r.id} className={`rounded-xl border p-3 text-sm ${r.status === 'chosen' ? 'border-[#2F7D4F] bg-[#EEF7F0]' : 'border-line'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{r.name}</p>
                    <span className="badge border-line">{REQ[r.status]}</span>
                  </div>
                  <p><a href={`tel:${r.phone}`} className="underline">{r.phone}</a> · <a href={`https://wa.me/960${r.phone}`} target="_blank" className="underline">WhatsApp</a></p>
                  {r.message && <p className="text-mute">“{r.message}”</p>}
                  <p className="text-xs text-mute">{formatDate(r.created_at)}</p>
                  {r.status !== 'chosen' && ['available', 'reserved'].includes(g.status) && (
                    <form action={giveawayRequestContactedAction} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={g.id} />
                      <input type="hidden" name="request_id" value={r.id} />
                      {r.status === 'new' && <button formAction={giveawayRequestContactedAction} className="btn-light px-3 py-1.5 text-xs">Called</button>}
                      <button formAction={giveawayRequestChosenAction} className="btn-dark px-3 py-1.5 text-xs">Give to this person</button>
                    </form>
                  )}
                </div>
              ))}
              {!(reqs || []).length && <p className="text-sm text-mute">No requests yet</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
