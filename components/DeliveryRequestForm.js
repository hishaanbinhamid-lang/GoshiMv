'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createDeliveryRequest } from '@/app/delivery-actions';
import { ITEM_SIZES, ISLAND_SUGGESTIONS } from '@/lib/goshiDelivery';

const HOME = 'Hdh. Nellaidhoo';

export default function DeliveryRequestForm() {
  const router = useRouter();
  const [f, setF] = useState({
    name: '', phone: '',
    item_description: '', item_size: 'small',
    pickup_island: HOME, pickup_address: '', pickup_contact_name: '', pickup_contact_phone: '',
    dropoff_island: HOME, dropoff_address: '', dropoff_contact_name: '', dropoff_contact_phone: '',
    preferred_time: 'As soon as possible', notes: '', agreed: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await createDeliveryRequest(f);
    if (res.error) {
      setBusy(false);
      setError(res.error);
      return;
    }
    router.push(`/delivery/${res.requestNo}?t=${res.token}&new=1`);
  }

  const Field = ({ label, k, required, ...rest }) => (
    <div>
      <label className="label">{label}{required ? ' *' : ''}</label>
      <input value={f[k]} onChange={set(k)} required={required} className="input" {...rest} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <datalist id="gd-islands">{ISLAND_SUGGESTIONS.map((i) => <option key={i} value={i} />)}</datalist>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">1. Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {Field({ label: 'Your name', k: 'name', required: true, autoComplete: 'name' })}
          {Field({ label: 'Your phone', k: 'phone', required: true, inputMode: 'tel', placeholder: '7XXXXXX', autoComplete: 'tel' })}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">2. The item</h2>
        <div>
          <label className="label">What should we deliver? *</label>
          <textarea value={f.item_description} onChange={set('item_description')} required rows={2} className="input" placeholder="e.g. A parcel from Vonamart, a phone charger from my house, a cake box" />
        </div>
        <div>
          <label className="label">Size</label>
          <select value={f.item_size} onChange={set('item_size')} className="input">
            {Object.entries(ITEM_SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <p className="text-xs text-mute">We only deliver. If the item is from a shop, it must already be paid for.</p>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">3. Pick up from</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {Field({ label: 'Island', k: 'pickup_island', required: true, list: 'gd-islands' })}
          {Field({ label: 'Place / address', k: 'pickup_address', required: true, placeholder: 'Shop name, house name or street' })}
          {Field({ label: 'Contact person there', k: 'pickup_contact_name', placeholder: 'Optional' })}
          {Field({ label: 'Their phone', k: 'pickup_contact_phone', inputMode: 'tel', placeholder: 'Optional' })}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">4. Deliver to</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {Field({ label: 'Island', k: 'dropoff_island', required: true, list: 'gd-islands' })}
          {Field({ label: 'Place / address', k: 'dropoff_address', required: true, placeholder: 'House name, street or boat' })}
          {Field({ label: 'Receiver’s name', k: 'dropoff_contact_name', required: true })}
          {Field({ label: 'Receiver’s phone', k: 'dropoff_contact_phone', required: true, inputMode: 'tel' })}
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">5. When & notes</h2>
        {Field({ label: 'Preferred time', k: 'preferred_time', placeholder: 'e.g. Today after 4pm' })}
        <div>
          <label className="label">Notes for us</label>
          <textarea value={f.notes} onChange={set('notes')} rows={3} className="input" placeholder="Anything that helps us: landmarks, fragile item, ferry name…" />
        </div>
      </section>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={f.agreed} onChange={set('agreed')} className="mt-0.5 h-4 w-4 accent-black" />
        <span>I understand that Goshi MV will confirm the delivery charge for this request, and I will pay it <b>after the item is delivered</b> (bank transfer or cash).</span>
      </label>

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn-dark w-full py-3 sm:w-auto sm:px-10">{busy ? 'Sending…' : 'Send delivery request'}</button>
    </form>
  );
}
