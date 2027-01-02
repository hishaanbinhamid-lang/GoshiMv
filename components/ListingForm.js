'use client';

import { useState } from 'react';
import Link from 'next/link';
import { submitListing } from '@/app/market-actions';
import { MK_CATEGORIES, MK_KINDS } from '@/lib/market';
import MarketPhotoPicker from './MarketPhotoPicker';

const EMPTY = { title: '', category: '', kind: 'used', price: '', negotiable: false, quantity: 1, description: '' };

export default function ListingForm() {
  const [f, setF] = useState({ ...EMPTY, seller_name: '', seller_phone: '', island: 'Hdh. Nellaidhoo' });
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    if (uploading) return setError('Please wait for the photos to finish uploading.');
    if (!f.category) return setError('Please choose a category.');
    if (!photos.length) return setError('Please add at least one photo.');
    setBusy(true);
    setError('');
    const res = await submitListing({ ...f, photos: photos.map((p) => p.path) });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(res.listing_no);
  }

  if (done) {
    return (
      <div className="rounded-3xl border border-[#F6D3B8] bg-[#FDF0E6] p-8 text-center">
        <p className="text-5xl">🛍️</p>
        <h2 className="mt-3 text-3xl">Your item is sent!</h2>
        <p className="mx-auto mt-2 max-w-md text-[#6B4A33]">
          Listing <b>MK-{done}</b> will appear on the Marketplace once our team approves it. When a buyer is interested, we will call you.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => { setDone(null); setPhotos([]); setF({ ...f, ...EMPTY }); }} className="btn-dark">Sell another item</button>
          <Link href="/market" className="btn-light">Go to Marketplace</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-6 p-6">
      <div>
        <label className="label">Photos * (up to 5, the first one is the cover)</label>
        <MarketPhotoPicker photos={photos} setPhotos={setPhotos} onUploading={setUploading} onError={setError} />
      </div>

      <div>
        <label className="label">What are you selling? *</label>
        <input value={f.title} onChange={set('title')} required maxLength={80} className="input" placeholder="e.g. Samsung A15, 128GB, black" />
      </div>

      <div>
        <label className="label">Category *</label>
        <div className="flex flex-wrap gap-2">
          {MK_CATEGORIES.map((c) => (
            <button key={c.key} type="button" onClick={() => setF({ ...f, category: c.key })}
              className={`rounded-full border px-4 py-2 text-sm ${f.category === c.key ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">It is</label>
        <div className="flex flex-wrap gap-2">
          {MK_KINDS.map((k) => (
            <button key={k.key} type="button" onClick={() => setF({ ...f, kind: k.key })}
              className={`rounded-full border px-4 py-2 text-sm ${f.kind === k.key ? 'border-[#E8772E] bg-[#E8772E] text-white' : 'border-line bg-white hover:border-ink'}`}>
              {k.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label">Price (MVR) *</label>
          <input value={f.price} onChange={set('price')} required inputMode="decimal" className="input" placeholder="e.g. 1500" />
        </div>
        <div>
          <label className="label">How many?</label>
          <input type="number" min={1} max={999} value={f.quantity} onChange={set('quantity')} className="input" />
        </div>
        <label className="mt-6 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.negotiable} onChange={set('negotiable')} className="h-4 w-4" />
          Price can be discussed
        </label>
      </div>

      <div>
        <label className="label">Details (optional)</label>
        <textarea value={f.description} onChange={set('description')} rows={4} maxLength={1000} className="input" placeholder="Condition, size, colour, how long it was used, what's included…" />
      </div>

      <div className="rounded-2xl bg-sand p-4">
        <p className="text-sm font-semibold">Your details</p>
        <p className="text-xs text-mute">Your phone number is never shown on the website. We call you when a buyer is interested.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Your name *</label>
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
      <button disabled={busy || uploading > 0} className="btn w-full bg-[#E8772E] py-3 text-white hover:bg-[#CF6420] sm:w-auto sm:px-10">{busy ? 'Sending…' : 'Send for approval'}</button>
      <p className="text-xs text-mute">Listing is free. No illegal, dangerous or fake items.</p>
    </form>
  );
}
