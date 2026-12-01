'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from './CartProvider';
import { groupByVendor, canShipNationwide } from './CartView';
import { placeOrder } from '@/app/actions';
import { isVendorOpen, mvr } from '@/lib/utils';

const TYPES = [
  { id: 'doorstep', title: 'Island doorstep', sub: 'Delivered to your house on Nellaidhoo' },
  { id: 'boat', title: 'Boat', sub: 'Delivered to your boat at Nellaidhoo harbour' },
  { id: 'nationwide', title: 'Nationwide', sub: 'Nationwide Rashu Products to any island · freight-based charge' },
];

export default function CheckoutForm({ fees = {}, storeOpen = true, minOrder = 0 }) {
  const { items, ready, subtotal, clear, removeMany } = useCart();
  const router = useRouter();
  const [type, setType] = useState('doorstep');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  if (!ready) return <p className="mt-8 text-mute">Loading…</p>;
  if (items.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-sand p-10 text-center">
        <p>Your cart is empty.</p>
        <Link href="/shops" className="btn-dark mt-4">Start shopping</Link>
      </div>
    );
  }

  const nonRashu = items.filter((i) => !canShipNationwide(i));
  const closedGroups = groupByVendor(items).filter((g) => !isVendorOpen(g));
  const fee = type === 'nationwide' ? null : Number(fees[type] || 0);
  const total = subtotal + (fee || 0);
  const blocked = (type === 'nationwide' && nonRashu.length > 0) || closedGroups.length > 0 || !storeOpen || subtotal < minOrder;

  function onSubmit(e) {
    e.preventDefault();
    setError('');
    const fd = new FormData(e.currentTarget);
    const get = (k) => String(fd.get(k) || '').trim();
    const payload = {
      customer: { name: get('name'), phone: get('phone'), email: get('email') },
      delivery_type: type,
      address:
        type === 'doorstep'
          ? { house: get('house'), landmark: get('landmark'), notes: get('notes') }
          : type === 'boat'
          ? { boat_name: get('boat_name'), boat_contact: get('boat_contact'), notes: get('notes') }
          : {
              atoll: get('atoll'),
              island: get('island'),
              address: get('address'),
              receiver_name: get('receiver_name'),
              receiver_phone: get('receiver_phone'),
              notes: get('notes'),
            },
      items: items.map((i) => ({ product_id: i.product_id, variant_id: i.variant_id, qty: i.qty })),
      agreed: fd.get('agree') === 'on',
    };
    startTransition(async () => {
      const res = await placeOrder(payload);
      if (res.error) {
        setError(res.error);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      clear();
      router.push(`/order/${res.orderNo}?t=${res.token}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {error && <p className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

        <section className="card p-5">
          <h2 className="text-xl">1. Your details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Full name *</label>
              <input name="name" required maxLength={80} className="input" />
            </div>
            <div>
              <label className="label">Phone number *</label>
              <input name="phone" required inputMode="tel" placeholder="7XXXXXX" className="input" />
              <p className="mt-1 text-xs text-mute">We send order updates to this number.</p>
            </div>
            <div>
              <label className="label">Email (optional)</label>
              <input name="email" type="email" className="input" />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-xl">2. Delivery</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {TYPES.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setType(t.id)}
                className={`rounded-xl border p-4 text-left transition ${type === t.id ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}
              >
                <p className="font-semibold">{t.title}</p>
                <p className={`mt-1 text-xs ${type === t.id ? 'text-white/70' : 'text-mute'}`}>{t.sub}</p>
                <p className="mt-2 text-sm font-medium">{t.id === 'nationwide' ? 'Fee confirmed later' : mvr(fees[t.id] || 0)}</p>
              </button>
            ))}
          </div>

          {type === 'nationwide' && nonRashu.length > 0 && (
            <div className="mt-4 rounded-xl border border-ink p-4 text-sm">
              <p className="font-semibold">Some items in your cart can only be delivered on Nellaidhoo.</p>
              <p className="mt-1 text-mute">Remove these items to continue: {nonRashu.map((i) => i.name).join(', ')}</p>
              <button type="button" className="btn-light mt-3" onClick={() => removeMany(nonRashu.map((i) => i.key))}>
                Remove {nonRashu.length} item{nonRashu.length > 1 ? 's' : ''}
              </button>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {type === 'doorstep' && (
              <>
                <div className="sm:col-span-2">
                  <label className="label">House name / street *</label>
                  <input name="house" required className="input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Landmark (optional)</label>
                  <input name="landmark" placeholder="e.g. near the school" className="input" />
                </div>
              </>
            )}
            {type === 'boat' && (
              <>
                <div>
                  <label className="label">Boat name *</label>
                  <input name="boat_name" required className="input" />
                </div>
                <div>
                  <label className="label">Boat contact number *</label>
                  <input name="boat_contact" required inputMode="tel" className="input" />
                </div>
              </>
            )}
            {type === 'nationwide' && (
              <>
                <div>
                  <label className="label">Atoll *</label>
                  <input name="atoll" required placeholder="e.g. Haa Dhaalu" className="input" />
                </div>
                <div>
                  <label className="label">Island *</label>
                  <input name="island" required className="input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Address *</label>
                  <input name="address" required className="input" />
                </div>
                <div>
                  <label className="label">Receiver name *</label>
                  <input name="receiver_name" required className="input" />
                </div>
                <div>
                  <label className="label">Receiver phone *</label>
                  <input name="receiver_phone" required inputMode="tel" className="input" />
                </div>
              </>
            )}
            <div className="sm:col-span-2">
              <label className="label">Notes (optional)</label>
              <textarea
                name="notes"
                rows={2}
                className="input"
                placeholder={type === 'nationwide' ? 'Preferred ferry / cargo, delivery instructions…' : 'Delivery instructions…'}
              />
            </div>
          </div>
        </section>
      </div>

      <aside className="card h-fit p-5 lg:sticky lg:top-24">
        <h2 className="text-xl">3. Order summary</h2>
        <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto text-sm">
          {items.map((i) => (
            <li key={i.key} className="flex justify-between gap-3">
              <span className="min-w-0 truncate">
                {i.qty} × {i.name}
                {i.variant_name ? ` (${i.variant_name})` : ''}
              </span>
              <span className="shrink-0">{mvr(i.qty * i.price)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{mvr(subtotal)}</span></div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{fee === null ? 'To be confirmed' : mvr(fee)}</span>
          </div>
          <div className="flex justify-between pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{mvr(total)}{fee === null ? ' + delivery' : ''}</span>
          </div>
        </div>
        {type === 'nationwide' && (
          <p className="mt-3 rounded-lg bg-sand p-3 text-xs">
            We&apos;ll check the freight charge to your island and SMS you the final total before you pay.
          </p>
        )}
        {closedGroups.length > 0 && (
          <p className="mt-3 rounded-lg bg-sand p-3 text-xs">
            {closedGroups.map((g) => g.vendor_name).join(', ')} closed now. Please go back to your cart and remove those items.
          </p>
        )}
        {subtotal < minOrder && <p className="mt-3 text-xs text-red-700">Minimum order is {mvr(minOrder)}.</p>}
        {!storeOpen && <p className="mt-3 text-xs text-red-700">We are not taking orders right now.</p>}
        <label className="mt-4 flex items-start gap-2 text-xs">
          <input type="checkbox" name="agree" required className="mt-0.5 h-4 w-4 accent-black" />
          <span>I will pay by bank transfer and upload the receipt. Orders without a receipt are cancelled automatically.</span>
        </label>
        <button type="submit" disabled={pending || blocked} className="btn-dark mt-4 w-full py-3">
          {pending ? 'Placing order…' : 'Place order'}
        </button>
        <p className="mt-3 text-center text-xs text-mute">After placing the order you&apos;ll see our bank details.</p>
      </aside>
    </form>
  );
}
