'use client';

import { useState } from 'react';
import { requestListing } from '@/app/market-actions';

export default function ListingRequestForm({ listingNo, negotiable }) {
  const [f, setF] = useState({ name: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await requestListing({ ...f, listing_no: listingNo });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[#F6D3B8] bg-[#FDF0E6] p-6">
        <p className="text-lg font-semibold">✓ Request sent</p>
        <p className="mt-1 text-sm text-[#6B4A33]">We will call you and connect you with the seller. Please keep your phone close.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-white p-5">
      <p className="text-lg font-semibold">I&apos;m interested</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={f.name} onChange={set('name')} required maxLength={80} className="input" placeholder="Your name *" />
        <input value={f.phone} onChange={set('phone')} required inputMode="tel" className="input" placeholder="Phone (7XXXXXX) *" />
      </div>
      <textarea value={f.message} onChange={set('message')} rows={2} maxLength={300} className="input"
        placeholder={negotiable ? 'Message (optional), e.g. your offer or a question' : 'Message (optional), e.g. a question for the seller'} />
      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn w-full bg-[#E8772E] py-3 text-white hover:bg-[#CF6420]">{busy ? 'Sending…' : 'Contact the seller'}</button>
      <p className="text-xs text-mute">Goshi MV calls you and connects you with the seller. You agree the pickup and payment with them.</p>
    </form>
  );
}
