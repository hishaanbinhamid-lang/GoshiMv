import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminDb } from '@/lib/supabase/admin';
import { withPhotoUrls } from '@/lib/giveawayPhotos';
import { GW_CATEGORY, GW_CONDITION, gwNo } from '@/lib/giveaway';
import GiveawayRequestForm from '@/components/GiveawayRequestForm';

export const dynamic = 'force-dynamic';

async function load(itemNo) {
  const n = parseInt(itemNo, 10);
  if (!Number.isFinite(n)) return null;
  const { data } = await adminDb().from('giveaways').select('*').eq('item_no', n).maybeSingle();
  if (!data || !['available', 'reserved', 'given'].includes(data.status)) return null;
  return data;
}

export async function generateMetadata({ params }) {
  const { itemNo } = await params;
  const g = await load(itemNo);
  return g ? { title: `Free: ${g.title} | Giveaway` } : { title: 'Giveaway' };
}

export default async function GiveawayItemPage({ params }) {
  const { itemNo } = await params;
  const raw = await load(itemNo);
  if (!raw) notFound();
  const [g] = await withPhotoUrls([raw]);
  const cat = GW_CATEGORY[g.category];

  return (
    <div className="container-x mt-8">
      <Link href="/giveaway#items" className="text-sm text-mute underline">← All free items</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          {g.photoUrls.length ? (
            <>
              <img src={g.photoUrls[0]} alt={g.title} className="aspect-square w-full rounded-3xl border border-line object-cover" />
              {g.photoUrls.length > 1 && (
                <div className="grid grid-cols-3 gap-3">
                  {g.photoUrls.slice(1).map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noreferrer">
                      <img src={u} alt={`${g.title}, photo ${i + 2}`} className="aspect-square w-full rounded-2xl border border-line object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-3xl bg-sand text-7xl">{cat?.emoji || '🎁'}</div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${g.status === 'available' ? 'bg-[#2F7D4F]' : 'bg-ink'}`}>
                {g.status === 'available' ? 'Free' : g.status === 'reserved' ? 'Reserved' : 'Given away'}
              </span>
              <span className="text-xs text-mute">{gwNo(g.item_no)}</span>
            </div>
            <h1 className="mt-3 text-3xl leading-tight md:text-4xl">{g.title}</h1>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Category</dt><dd className="font-medium">{cat ? `${cat.emoji} ${cat.label}` : '-'}</dd></div>
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Condition</dt><dd className="font-medium">{GW_CONDITION[g.condition] || '-'}</dd></div>
            {g.size && <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Size / age</dt><dd className="font-medium">{g.size}</dd></div>}
            <div className="rounded-xl bg-sand p-3"><dt className="text-xs text-mute">Pickup on</dt><dd className="font-medium">{g.island}</dd></div>
          </dl>
          {g.description && <p className="whitespace-pre-line text-mute">{g.description}</p>}
          <p className="text-sm">Given by <b>{g.giver_name.split(' ')[0]}</b> ♥</p>

          {g.status === 'available' && <GiveawayRequestForm itemNo={g.item_no} />}
          {g.status === 'reserved' && (
            <div className="rounded-2xl bg-sand p-5">
              <p className="font-semibold">This item is reserved</p>
              <p className="mt-1 text-sm text-mute">Someone is collecting it. Have a look at the other free items.</p>
            </div>
          )}
          {g.status === 'given' && (
            <div className="rounded-2xl bg-sand p-5">
              <p className="font-semibold">This item has found a new home ♥</p>
              <p className="mt-1 text-sm text-mute">Thank you for giving. Have a look at the other free items.</p>
            </div>
          )}

          <div className="rounded-2xl border border-[#CFE5D4] bg-[#EEF7F0] p-5">
            <p className="font-semibold">Have something to give away?</p>
            <p className="mt-1 text-sm text-[#3D5A45]">Clothes, toys, books and more can make someone happy.</p>
            <Link href="/giveaway/give" className="btn mt-3 bg-[#2F7D4F] text-white hover:bg-[#256641]">🎁 Give an item</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
