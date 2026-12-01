'use client';

import Link from 'next/link';
import { useCart } from './CartProvider';
import { hoursLabel, isVendorOpen, mvr } from '@/lib/utils';

export function canShipNationwide(i) {
  return i.nationwide !== undefined ? !!i.nationwide : i.vendor_type === 'rashu';
}

export function groupByVendor(items) {
  const groups = [];
  items.forEach((i) => {
    let g = groups.find((x) => x.vendor_id === i.vendor_id);
    if (!g) {
      g = { vendor_id: i.vendor_id, vendor_name: i.vendor_name, vendor_type: i.vendor_type, opens_at: i.opens_at, closes_at: i.closes_at, items: [] };
      groups.push(g);
    }
    g.items.push(i);
  });
  return groups;
}

export default function CartView() {
  const { items, ready, subtotal, setQty, remove } = useCart();

  if (!ready) return <p className="mt-8 text-mute">Loading…</p>;
  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-sand p-10 text-center">
        <p className="text-lg">Your cart is empty.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/shops" className="btn-dark">Browse shops</Link>
          <Link href="/cafes" className="btn-light">Cafés</Link>
        </div>
      </div>
    );
  }

  const groups = groupByVendor(items);
  const closed = groups.filter((g) => !isVendorOpen(g));
  const hasNonRashu = items.some((i) => !canShipNationwide(i));

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {groups.map((g) => {
          const open = isVendorOpen(g);
          const sub = g.items.reduce((s, i) => s + i.qty * Number(i.price), 0);
          return (
            <div key={g.vendor_id} className={`card ${open ? '' : 'border-ink'}`}>
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <h2 className="font-sans text-sm font-semibold">{g.vendor_name}</h2>
                {open ? (
                  <span className="text-xs text-mute">{mvr(sub)}</span>
                ) : (
                  <span className="badge border-ink bg-ink text-white">Closed · {hoursLabel(g)}</span>
                )}
              </div>
              <ul>
                {g.items.map((i) => (
                  <li key={i.key} className="flex gap-3 border-b border-line p-4 last:border-0">
                    <Link href={`/product/${i.slug}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
                      {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${i.slug}`} className="block truncate text-sm font-medium">{i.name}</Link>
                      {i.variant_name && <p className="text-xs text-mute">{i.variant_name}</p>}
                      <p className="mt-1 text-sm">{mvr(i.price)}</p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <div className="flex items-center rounded-lg border border-line">
                        <button className="px-2.5 py-1" onClick={() => setQty(i.key, i.qty - 1)} aria-label="Less">−</button>
                        <span className="w-8 text-center text-sm">{i.qty}</span>
                        <button className="px-2.5 py-1" onClick={() => setQty(i.key, i.qty + 1)} aria-label="More">+</button>
                      </div>
                      <button className="text-xs text-mute underline" onClick={() => remove(i.key)}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <aside className="card h-fit p-5 lg:sticky lg:top-24">
        <h2 className="text-xl">Summary</h2>
        <div className="mt-4 flex justify-between text-sm">
          <span>Subtotal</span>
          <span className="font-semibold">{mvr(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-mute">Delivery charge is added at checkout.</p>
        {closed.length > 0 && (
          <p className="mt-4 rounded-lg bg-sand p-3 text-xs">
            {closed.map((g) => g.vendor_name).join(', ')} {closed.length > 1 ? 'are' : 'is'} closed now. Remove those items
            to check out, or wait until opening time.
          </p>
        )}
        {hasNonRashu && (
          <p className="mt-4 text-xs text-mute">
            Ordering from another island? Only products marked Nationwide can be delivered there.
          </p>
        )}
        <Link href="/checkout" className={`btn-dark mt-5 w-full py-3 ${closed.length ? 'pointer-events-none opacity-50' : ''}`}>
          Checkout
        </Link>
        <Link href="/shops" className="btn-ghost mt-2 w-full">Continue shopping</Link>
      </aside>
    </div>
  );
}
