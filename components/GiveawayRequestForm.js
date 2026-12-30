'use client';

import { useState } from 'react';
import { requestGiveaway } from '@/app/giveaway-actions';

export default function GiveawayRequestForm({ itemNo }) {
  const [f, setF] = useState({ name: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await requestGiveaway({ ...f, item_no: itemNo });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[#CFE5D4] bg-[#EEF7F0] p-6">
        <p className="text-lg font-semibold">✓ Request sent</p>
        <p className="mt-1 text-sm text-[#3D5A45]">We will call you to arrange the pickup. Items usually go to the first person who asks, so please keep your phone close.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-white p-5">
      <p className="text-lg font-semibold">I&apos;d like this item</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={f.name} onChange={set('name')} required maxLength={80} className="input" placeholder="Your name *" />
        <input value={f.phone} onChange={set('phone')} required inputMode="tel" className="input" placeholder="Phone (7XXXXXX) *" />
      </div>
      <textarea value={f.message} onChange={set('message')} rows={2} maxLength={300} className="input" placeholder="Message (optional), e.g. who it is for" />
      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn w-full bg-[#2F7D4F] py-3 text-white hover:bg-[#256641]">{busy ? 'Sending…' : 'Request this item, it’s free'}</button>
      <p className="text-xs text-mute">It&apos;s free. Goshi MV connects you with the giver; you collect the item from them.</p>
    </form>
  );
}
