'use client';

import { useState } from 'react';
import { placePreorder, getMarketUploadUrl } from '@/app/market-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressReceipt } from '@/lib/compress';
import { mvr } from '@/lib/utils';

export default function PreorderOrderForm({ itemNo, price, left, banks = [] }) {
  const maxQty = Math.max(1, Math.min(left ?? 20, 20));
  const [f, setF] = useState({ qty: 1, name: '', phone: '', island: 'Hdh. Nellaidhoo', address: '', note: '' });
  const [slip, setSlip] = useState(null); // { path, preview, name }
  const [upBusy, setUpBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = Math.round(Number(price) * Number(f.qty || 1) * 100) / 100;

  async function onSlip(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      setUpBusy(true);
      let upload = file;
      if (file.type === 'application/pdf') {
        if (file.size > 2 * 1024 * 1024) throw new Error('PDF must be smaller than 2 MB.');
      } else if (file.type.startsWith('image/')) {
        upload = await compressReceipt(file);
      } else throw new Error('Please choose a photo or PDF of your receipt.');
      const mime = upload.type || 'image/webp';
      const signed = await getMarketUploadUrl(mime, 'slip');
      if (signed.error) throw new Error(signed.error);
      const { error: upErr } = await browserClient().storage.from('market').uploadToSignedUrl(signed.path, signed.token, upload, { contentType: mime });
      if (upErr) throw new Error(upErr.message);
      setSlip({ path: signed.path, preview: mime.startsWith('image/') ? URL.createObjectURL(upload) : null, name: file.name });
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUpBusy(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!slip) return setError('Please upload your payment receipt first.');
    setBusy(true);
    setError('');
    const res = await placePreorder({ ...f, item_no: itemNo, slip: slip.path });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(res);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[#C9DAF0] bg-[#EAF1FA] p-6">
        <p className="text-lg font-semibold">✓ Pre-order placed: PO-{done.order_no}</p>
        <p className="mt-1 text-sm text-[#2F4A6B]">
          We are checking your payment of <b>{mvr(done.amount)}</b>. We will call you to confirm, and again when your item arrives. Please save your
          pre-order number.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-white p-5">
      <p className="text-lg font-semibold">Pre-order now</p>

      <div className="flex items-end gap-4">
        <div className="w-28">
          <label className="label">Quantity</label>
          <select value={f.qty} onChange={set('qty')} className="input">
            {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="pb-2">
          <p className="text-xs text-mute">Total to pay</p>
          <p className="text-2xl font-semibold">{mvr(total)}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input value={f.name} onChange={set('name')} required maxLength={80} className="input" placeholder="Your name *" />
        <input value={f.phone} onChange={set('phone')} required inputMode="tel" className="input" placeholder="Phone (7XXXXXX) *" />
        <input value={f.island} onChange={set('island')} maxLength={60} className="input" placeholder="Island" />
        <input value={f.address} onChange={set('address')} maxLength={200} className="input" placeholder="House / address" />
      </div>
      <input value={f.note} onChange={set('note')} maxLength={300} className="input" placeholder="Note (optional), e.g. size or colour" />

      <div className="rounded-xl bg-[#EAF1FA] p-4">
        <p className="text-sm font-semibold">1. Transfer {mvr(total)} to</p>
        <div className="mt-2 space-y-2">
          {banks.map((b, i) => (
            <div key={i} className="rounded-lg bg-white p-3 text-sm">
              <p className="text-xs uppercase tracking-wide text-mute">{b.bank}</p>
              <p className="font-mono text-base font-semibold">{b.number}</p>
              <p className="text-mute">{b.name}{b.currency ? ` · ${b.currency}` : ''}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold">2. Upload the receipt</p>
        <label className={`btn-light mt-2 cursor-pointer ${upBusy ? 'pointer-events-none opacity-60' : ''}`}>
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={onSlip} disabled={upBusy} />
          {upBusy ? 'Uploading…' : slip ? 'Change receipt' : 'Upload payment receipt'}
        </label>
        {slip && (
          <div className="mt-2 flex items-center gap-3 text-sm">
            {slip.preview ? <img src={slip.preview} alt="Receipt" className="h-16 rounded border border-line" /> : <span>📄 {slip.name}</span>}
            <span className="text-green-700">✓ Receipt added</span>
          </div>
        )}
      </div>

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy || upBusy} className="btn w-full bg-[#2B5FA8] py-3 text-white hover:bg-[#224C88]">{busy ? 'Placing…' : `3. Place pre-order (${mvr(total)})`}</button>
      <p className="text-xs text-mute">Pre-orders are paid in full. If the item can&apos;t be supplied, we refund you.</p>
    </form>
  );
}
