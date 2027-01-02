import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { formatDate } from '@/lib/utils';
import { MK_CATEGORIES, MK_KINDS, MK_STATUS, mkNo } from '@/lib/market';
import {
  listingSaveAction,
  listingApproveAction,
  listingRejectAction,
  listingAvailableAction,
  listingReserveAction,
  listingSoldAction,
  listingDeleteAction,
  marketRequestContactedAction,
  marketRequestChosenAction,
} from '../../../market-actions';

export const dynamic = 'force-dynamic';

const REQ = { new: 'New', contacted: 'Called', chosen: 'Chosen' };

export default async function AdminListingPage({ params }) {
  await requirePerm('market');
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = adminDb();
  const [{ data: raw }, { data: reqs }] = await Promise.all([
    db.from('market_listings').select('*').eq('id', id).maybeSingle(),
    db.from('market_requests').select('*').eq('listing_id', id).order('created_at'),
  ]);
  if (!raw) notFound();
  const [l] = await withMarketPhotos([raw], 60 * 30);
  const st = MK_STATUS[l.status];

  return (
    <div className="space-y-5">
      <Link href={`/admin/market?status=${l.status}`} className="text-sm text-mute underline">← Marketplace</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{mkNo(l.listing_no)}</h1>
        <span className={`badge ${st.tone}`}>{st.label}</span>
        {['available', 'reserved', 'sold'].includes(l.status) && <a href={`/market/${l.listing_no}`} target="_blank" className="text-sm underline">View on website ↗</a>}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="card flex flex-wrap gap-3 p-5">
            {l.photoUrls.map((u, i) => (
              <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${i + 1}`} className="h-36 w-36 rounded-lg border border-line object-cover" /></a>
            ))}
          </div>

          <form action={listingSaveAction} className="card space-y-4 p-5">
            <input type="hidden" name="id" value={l.id} />
            <p className="font-semibold">Listing details <span className="text-xs font-normal text-mute">(you can correct anything before approving)</span></p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="label">Title</label>
                <input name="title" defaultValue={l.title} maxLength={80} className="input" />
              </div>
              <div>
                <label className="label">Price (MVR)</label>
                <input name="price" defaultValue={l.price} inputMode="decimal" className="input" />
              </div>
              <div>
                <label className="label">Category</label>
                <select name="category" defaultValue={l.category} className="input">
                  {MK_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.emoji} {c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Type</label>
                <select name="kind" defaultValue={l.kind} className="input">
                  {MK_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Quantity</label>
                <input name="quantity" type="number" min={1} defaultValue={l.quantity} className="input" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="negotiable" defaultChecked={l.negotiable} className="h-4 w-4" /> Price can be discussed</label>
            <div>
              <label className="label">Description</label>
              <textarea name="description" defaultValue={l.description || ''} rows={4} maxLength={1000} className="input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Island</label>
                <input name="island" defaultValue={l.island} maxLength={60} className="input" />
              </div>
              <div>
                <label className="label">Admin note (not shown on website)</label>
                <input name="admin_note" defaultValue={l.admin_note || ''} maxLength={300} className="input" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              {l.status === 'pending' && <button formAction={listingApproveAction} className="btn bg-[#E8772E] text-white hover:bg-[#CF6420]">✓ Approve & publish</button>}
              <button formAction={listingSaveAction} className="btn-light">Save changes</button>
              {l.status !== 'rejected' && <button formAction={listingRejectAction} className="btn-danger">Hide / reject</button>}
            </div>
          </form>
        </div>

        <div className="space-y-5">
          <div className="card space-y-1 p-5 text-sm">
            <p className="label">Seller</p>
            <p className="text-lg font-semibold">{l.seller_name}</p>
            <p><a href={`tel:${l.seller_phone}`} className="underline">{l.seller_phone}</a> · <a href={`https://wa.me/960${l.seller_phone}`} target="_blank" className="underline">WhatsApp</a> · <a href={`viber://chat?number=%2B960${l.seller_phone}`} className="underline">Viber</a></p>
            <p className="text-mute">{l.island}</p>
            <p className="pt-2 text-xs text-mute">Sent {formatDate(l.created_at)}{l.sold_at ? ` · Sold ${formatDate(l.sold_at)}` : ''}</p>
          </div>

          <form action={listingSoldAction} className="card space-y-2 p-5">
            <input type="hidden" name="id" value={l.id} />
            <p className="label">Status</p>
            {!['available', 'pending'].includes(l.status) && <button formAction={listingAvailableAction} className="btn-light w-full">Put back on sale</button>}
            {l.status === 'available' && <button formAction={listingReserveAction} className="btn-light w-full">Mark as reserved</button>}
            {['available', 'reserved'].includes(l.status) && <button formAction={listingSoldAction} className="btn-dark w-full">Mark as sold</button>}
            <button formAction={listingDeleteAction} className="w-full pt-2 text-xs text-red-700 underline">Delete listing and photos</button>
          </form>

          <div className="card p-5">
            <p className="label">Interested buyers ({(reqs || []).length})</p>
            <div className="mt-2 space-y-3">
              {(reqs || []).map((r) => (
                <div key={r.id} className={`rounded-xl border p-3 text-sm ${r.status === 'chosen' ? 'border-[#E8772E] bg-[#FDF0E6]' : 'border-line'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{r.name}</p>
                    <span className="badge border-line">{REQ[r.status]}</span>
                  </div>
                  <p><a href={`tel:${r.phone}`} className="underline">{r.phone}</a> · <a href={`https://wa.me/960${r.phone}`} target="_blank" className="underline">WhatsApp</a></p>
                  {r.message && <p className="text-mute">“{r.message}”</p>}
                  <p className="text-xs text-mute">{formatDate(r.created_at)}</p>
                  {r.status !== 'chosen' && ['available', 'reserved'].includes(l.status) && (
                    <form action={marketRequestContactedAction} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="request_id" value={r.id} />
                      {r.status === 'new' && <button formAction={marketRequestContactedAction} className="btn-light px-3 py-1.5 text-xs">Called</button>}
                      <button formAction={marketRequestChosenAction} className="btn-dark px-3 py-1.5 text-xs">Sell to this buyer</button>
                    </form>
                  )}
                </div>
              ))}
              {!(reqs || []).length && <p className="text-sm text-mute">No buyers yet</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
