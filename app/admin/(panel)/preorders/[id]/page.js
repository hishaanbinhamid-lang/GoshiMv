import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePerm } from '@/lib/auth';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos, signMarket } from '@/lib/marketPhotos';
import { formatDate, mvr } from '@/lib/utils';
import { PO_STATUS, PO_ORDER_STATUS, PO_ACTIVE, poItemNo, poNo } from '@/lib/market';
import {
  poItemSaveAction,
  poItemApproveAction,
  poItemRejectAction,
  poItemOpenAction,
  poItemCloseAction,
  poItemArrivedAction,
  poItemDeleteAction,
  poOrderStatusAction,
} from '../../../market-actions';

export const dynamic = 'force-dynamic';

// Next steps offered for a customer's pre-order, by its current status.
const NEXT = {
  checking: [['confirmed', '✓ Payment OK'], ['cancelled', 'Cancel']],
  confirmed: [['arrived', 'Arrived'], ['delivered', 'Delivered'], ['cancelled', 'Cancel']],
  arrived: [['delivered', 'Delivered'], ['cancelled', 'Cancel']],
  delivered: [['arrived', 'Undo delivered']],
  cancelled: [['checking', 'Restore']],
};

export default async function AdminPreorderItemPage({ params, searchParams }) {
  await requirePerm('preorder');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = adminDb();
  const [{ data: raw }, { data: orders }] = await Promise.all([
    db.from('preorder_items').select('*').eq('id', id).maybeSingle(),
    db.from('preorder_orders').select('*').eq('item_id', id).order('created_at'),
  ]);
  if (!raw) notFound();
  const [[i], slips] = await Promise.all([withMarketPhotos([raw], 60 * 30), signMarket((orders || []).map((o) => o.slip_path), 60 * 30)]);
  const st = PO_STATUS[i.status];
  const active = (orders || []).filter((o) => PO_ACTIVE.includes(o.status));
  const qty = active.reduce((s, o) => s + o.qty, 0);
  const total = active.reduce((s, o) => s + Number(o.amount), 0);
  const filter = PO_ORDER_STATUS[sp.o] ? sp.o : '';
  const list = (orders || []).filter((o) => !filter || o.status === filter);

  return (
    <div className="space-y-5">
      <Link href={`/admin/preorders?status=${i.status}`} className="text-sm text-mute underline">← Pre-orders</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">{poItemNo(i.item_no)}</h1>
        <span className={`badge ${st.tone}`}>{st.label}</span>
        {['open', 'closed', 'arrived'].includes(i.status) && <a href={`/preorder/${i.item_no}`} target="_blank" className="text-sm underline">View on website ↗</a>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><p className="text-xs text-mute">Pieces pre-ordered</p><p className="text-2xl font-semibold">{qty}{i.max_qty ? ` / ${i.max_qty}` : ''}</p></div>
        <div className="card p-4"><p className="text-xs text-mute">Total paid</p><p className="text-2xl font-semibold">{mvr(total)}</p></div>
        <div className="card p-4"><p className="text-xs text-mute">Payments to check</p><p className="text-2xl font-semibold">{(orders || []).filter((o) => o.status === 'checking').length}</p></div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">Customers</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link href={`/admin/preorders/${i.id}`} className={`rounded-full border px-3 py-1 ${!filter ? 'border-ink bg-ink text-white' : 'border-line'}`}>All</Link>
            {Object.entries(PO_ORDER_STATUS).map(([k, v]) => (
              <Link key={k} href={`/admin/preorders/${i.id}?o=${k}`} className={`rounded-full border px-3 py-1 ${filter === k ? 'border-ink bg-ink text-white' : 'border-line'}`}>{v.label}</Link>
            ))}
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {list.map((o) => (
            <div key={o.id} className="flex flex-wrap gap-4 rounded-xl border border-line p-3 text-sm">
              <a href={slips[o.slip_path]} target="_blank" rel="noreferrer" className="flex h-20 w-16 flex-none items-center justify-center overflow-hidden rounded border border-line bg-sand text-xs">
                {o.slip_path.endsWith('.pdf') ? '📄 PDF' : slips[o.slip_path] ? <img src={slips[o.slip_path]} alt="Receipt" className="h-full w-full object-cover" /> : 'Receipt'}
              </a>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{poNo(o.order_no)}</span>
                  <span className={`badge ${PO_ORDER_STATUS[o.status].tone}`}>{PO_ORDER_STATUS[o.status].label}</span>
                  <span className="text-xs text-mute">{formatDate(o.created_at)}</span>
                </div>
                <p className="mt-1"><b>{o.qty}</b> × · <b>{mvr(o.amount)}</b> · {o.name} · <a href={`tel:${o.phone}`} className="underline">{o.phone}</a> · <a href={`https://wa.me/960${o.phone}`} target="_blank" className="underline">WhatsApp</a></p>
                <p className="text-mute">{[o.island, o.address].filter(Boolean).join(', ')}{o.note ? ` · “${o.note}”` : ''}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {NEXT[o.status].map(([s, label]) => (
                    <form key={s} action={poOrderStatusAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="order_id" value={o.id} />
                      <input type="hidden" name="status" value={s} />
                      <button className={`${s === 'cancelled' ? 'btn-light text-red-700' : s === 'confirmed' ? 'btn-dark' : 'btn-light'} px-3 py-1.5 text-xs`}>{label}</button>
                    </form>
                  ))}
                </div>
              </div>
            </div>
          ))}
          {!list.length && <p className="text-sm text-mute">No pre-orders yet</p>}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <form action={poItemSaveAction} className="card space-y-4 p-5 lg:col-span-2">
          <input type="hidden" name="id" value={i.id} />
          <div className="flex flex-wrap gap-3">
            {i.photoUrls.map((u, k) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${k + 1}`} className="h-28 w-28 rounded-lg border border-line object-cover" /></a>)}
          </div>
          <p className="font-semibold">Item details <span className="text-xs font-normal text-mute">(you can correct anything before approving)</span></p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label">Title</label>
              <input name="title" defaultValue={i.title} maxLength={80} className="input" />
            </div>
            <div>
              <label className="label">Price each (MVR)</label>
              <input name="price" defaultValue={i.price} inputMode="decimal" className="input" />
            </div>
            <div>
              <label className="label">Arrives</label>
              <input name="arrives" defaultValue={i.arrives || ''} maxLength={60} className="input" />
            </div>
            <div>
              <label className="label">Last day to order</label>
              <input name="closes_on" type="date" defaultValue={i.closes_on || ''} className="input" />
            </div>
            <div>
              <label className="label">Max quantity</label>
              <input name="max_qty" type="number" min={1} defaultValue={i.max_qty || ''} className="input" placeholder="No limit" />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" defaultValue={i.description || ''} rows={4} maxLength={1000} className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Island</label>
              <input name="island" defaultValue={i.island} maxLength={60} className="input" />
            </div>
            <div>
              <label className="label">Admin note (not shown on website)</label>
              <input name="admin_note" defaultValue={i.admin_note || ''} maxLength={300} className="input" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {i.status === 'pending' && <button formAction={poItemApproveAction} className="btn bg-[#2B5FA8] text-white hover:bg-[#224C88]">✓ Approve & open pre-orders</button>}
            <button formAction={poItemSaveAction} className="btn-light">Save changes</button>
            {i.status !== 'rejected' && <button formAction={poItemRejectAction} className="btn-danger">Hide / reject</button>}
          </div>
        </form>

        <div className="space-y-5">
          <div className="card space-y-1 p-5 text-sm">
            <p className="label">Seller</p>
            <p className="text-lg font-semibold">{i.seller_name}</p>
            <p><a href={`tel:${i.seller_phone}`} className="underline">{i.seller_phone}</a> · <a href={`https://wa.me/960${i.seller_phone}`} target="_blank" className="underline">WhatsApp</a></p>
            <p className="text-mute">{i.island}</p>
            <p className="pt-2 text-xs text-mute">Sent {formatDate(i.created_at)}</p>
          </div>
          <form action={poItemCloseAction} className="card space-y-2 p-5">
            <input type="hidden" name="id" value={i.id} />
            <p className="label">Status</p>
            {['closed', 'arrived', 'rejected'].includes(i.status) && <button formAction={poItemOpenAction} className="btn-light w-full">Open pre-orders again</button>}
            {i.status === 'open' && <button formAction={poItemCloseAction} className="btn-light w-full">Close pre-orders</button>}
            {['open', 'closed'].includes(i.status) && <button formAction={poItemArrivedAction} className="btn-dark w-full">📦 Stock arrived</button>}
            <button formAction={poItemDeleteAction} className="w-full pt-2 text-xs text-red-700 underline">Delete item (only if no pre-orders)</button>
          </form>
        </div>
      </div>
    </div>
  );
}
