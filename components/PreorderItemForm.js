'use client';

import { useState } from 'react';
import Link from 'next/link';
import { submitPreorderItem } from '@/app/market-actions';
import MarketPhotoPicker from './MarketPhotoPicker';

const EMPTY = { title: '', description: '', price: '', arrives: '', closes_on: '', max_qty: '' };

export default function PreorderItemForm() {
  const [f, setF] = useState({ ...EMPTY, seller_name: '', seller_phone: '', island: 'Hdh. Nellaidhoo' });
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    if (uploading) return setError('Please wait for the photos to finish uploading.');
    if (!photos.length) return setError('Please add at least one photo.');
    setBusy(true);
    setError('');
    const res = await submitPreorderItem({ ...f, photos: photos.map((p) => p.path) });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(res.item_no);
  }

  if (done) {
    return (
      <div className="rounded-3xl border border-[#C9DAF0] bg-[#EAF1FA] p-8 text-center">
        <p className="text-5xl">📦</p>
        <h2 className="mt-3 text-3xl">Thank you!</h2>
        <p className="mx-auto mt-2 max-w-md text-[#2F4A6B]">
          We received <b>PI-{done}</b>. Our team will check it and call you before it opens for pre-orders.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => { setDone(null); setPhotos([]); setF({ ...f, ...EMPTY }); }} className="btn-dark">Add another item</button>
          <Link href="/preorder" className="btn-light">See pre-orders</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-6 p-6">
      <div>
        <label className="label">Photos * (up to 5)</label>
        <MarketPhotoPicker photos={photos} setPhotos={setPhotos} onUploading={setUploading} onError={setError} />
      </div>
      <div>
        <label className="label">Product name *</label>
        <input value={f.title} onChange={set('title')} required maxLength={80} className="input" placeholder="e.g. Eid dress (kids), all sizes" />
      </div>
      <div>
        <label className="label">Details</label>
        <textarea value={f.description} onChange={set('description')} rows={4} maxLength={1000} className="input" placeholder="Sizes, colours, what the customer gets…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Price per item (MVR) *</label>
          <input value={f.price} onChange={set('price')} required inputMode="decimal" className="input" placeholder="e.g. 350" />
        </div>
        <div>
          <label className="label">When will it arrive / be ready?</label>
          <input value={f.arrives} onChange={set('arrives')} maxLength={60} className="input" placeholder="e.g. End of February" />
        </div>
        <div>
          <label className="label">Last day to pre-order</label>
          <input type="date" value={f.closes_on} onChange={set('closes_on')} className="input" />
        </div>
        <div>
          <label className="label">Maximum quantity (optional)</label>
          <input type="number" min={1} value={f.max_qty} onChange={set('max_qty')} className="input" placeholder="No limit" />
        </div>
      </div>

      <div className="rounded-2xl bg-sand p-4">
        <p className="text-sm font-semibold">Your details (seller / shop)</p>
        <p className="text-xs text-mute">Your phone number is never shown on the website.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Name or shop *</label>
            <input value={f.seller_name} onChange={set('seller_name')} required maxLength={80} className="input" />
          </div>
          <div>
            <label className="label">Phone *</label>
            <input value={f.seller_phone} onChange={set('seller_phone')} required inputMode="tel" className="input" placeholder="7XXXXXX" />
          </div>
          <div>
            <label className="label">Island</label>
            <input value={f.island} onChange={set('island')} maxLength={60} className="input" />
          </div>
        </div>
      </div>

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy || uploading > 0} className="btn w-full bg-[#2B5FA8] py-3 text-white hover:bg-[#224C88] sm:w-auto sm:px-10">{busy ? 'Sending…' : 'Send for approval'}</button>
      <p className="text-xs text-mute">Customers pay Goshi MV in full when they pre-order. We pay you as agreed once the items are delivered.</p>
    </form>
  );
}
