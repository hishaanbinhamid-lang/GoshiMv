import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { withMarketPhotos } from '@/lib/marketPhotos';
import { getSettings } from '@/lib/settings';
import { PO_ACTIVE, poIsOpen, poItemNo, poDate } from '@/lib/market';
import { mvr } from '@/lib/utils';
import PreorderOrderForm from '@/components/PreorderOrderForm';

export const dynamic = 'force-dynamic';

async function load(no) {
  const n = parseInt(no, 10);
  if (!Number.isFinite(n)) return null;
  const { data } = await adminDb().from('preorder_items').select('*').eq('item_no', n).maybeSingle();
  if (!data || !['open', 'closed', 'arrived'].includes(data.status)) return null;
  return data;
}

export async function generateMetadata({ params }) {
  const { itemNo } = await params;
  const i = await load(itemNo);
  return i ? { title: `Pre-order: ${i.title}` } : { title: 'Pre-order' };
}

export default async function PreorderItemPage({ params }) {
  const { itemNo } = await params;
  const raw = await load(itemNo);
  if (!raw) notFound();
  const db = adminDb();
  const [[i], { data: orders }, settings] = await Promise.all([
    withMarketPhotos([raw]),
    db.from('preorder_orders').select('qty').eq('item_id', raw.id).in('status', PO_ACTIVE),
    getSettings(),
  ]);
  const taken = (orders || []).reduce((s, o) => s + o.qty, 0);
  const left = i.max_qty ? Math.max(0, i.max_qty - taken) : null;
  const open = poIsOpen(i) && left !== 0;

  return (
    <div className="container-x mt-8">
      <Link href="/preorder#items" className="text-sm text-mute underline">← Pre-order</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          {i.photoUrls[0] && <img src={i.photoUrls[0]} alt={i.title} className="aspect-square w-full rounded-3xl border border-line object-cover" />}
          {i.photoUrls.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {i.photoUrls.slice(1).map((u, k) => (
                <a key={u} href={u} target="_blank" rel="noreferrer">
                  <img src={u} alt={`${i.title}, photo ${k + 2}`} className="aspect-square w-full rounded-2xl border border-line object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${open ? 'bg-[#2B5FA8]' : 'bg-ink'}`}>
                {open ? 'Pre-order open' : i.status === 'arrived' ? 'Arrived' : 'Pre-order closed'}
              </span>
              <span className="text-xs text-mute">{poItemNo(i.item_no)}</span>
            </div>
            <h1 className="mt-3 text-3xl leading-tight md:text-4xl">{i.title}</h1>
            <p className="mt-2 text-3xl font-semibold text-[#2B5FA8]">{mvr(i.price)} <span className="text-base font-normal text-mute">each</span></p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            {i.arrives && <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Arrives</dt><dd className="font-medium">{i.arrives}</dd></div>}
            {i.closes_on && <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Order by</dt><dd className="font-medium">{poDate(i.closes_on)}</dd></div>}
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Pre-ordered</dt><dd className="font-medium">{taken}{left !== null ? ` · ${left} left` : ''}</dd></div>
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">From</dt><dd className="font-medium">{i.seller_name} · {i.island}</dd></div>
          </dl>
          {i.description && <p className="whitespace-pre-line text-mute">{i.description}</p>}

          {open ? (
            <PreorderOrderForm itemNo={i.item_no} price={Number(i.price)} left={left} banks={settings.bank_accounts || []} />
          ) : (
            <div className="rounded-2xl bg-sand p-5">
              <p className="font-semibold">{i.status === 'arrived' ? 'This item has arrived' : 'Pre-orders for this item are closed'}</p>
              <p className="mt-1 text-sm text-mute">If you already pre-ordered, we will call you. Have a look at the other pre-orders.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
