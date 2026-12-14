'use client';

import { useState } from 'react';
import { submitDonation, getDonationSlipUploadUrl } from '@/app/donation-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressReceipt } from '@/lib/compress';

const AMOUNTS = [50, 100, 250, 500];

export default function DonationForm() {
  const [f, setF] = useState({ amount: '', name: '', phone: '', message: '', show_name: false });
  const [slip, setSlip] = useState({ path: '', preview: '', label: '', uploading: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function onFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      setSlip({ path: '', preview: '', label: '', uploading: true });
      let upload = file;
      if (file.type === 'application/pdf') {
        if (file.size > 2 * 1024 * 1024) throw new Error('PDF must be smaller than 2 MB.');
      } else if (file.type.startsWith('image/')) {
        upload = await compressReceipt(file);
      } else {
        throw new Error('Please choose a photo or PDF of your receipt.');
      }
      const mime = upload.type || 'image/webp';
      const signed = await getDonationSlipUploadUrl(mime);
      if (signed.error) throw new Error(signed.error);
      const { error: upErr } = await browserClient().storage.from('receipts').uploadToSignedUrl(signed.path, signed.token, upload, { contentType: mime });
      if (upErr) throw new Error(upErr.message);
      setSlip({ path: signed.path, preview: mime.startsWith('image/') ? URL.createObjectURL(upload) : '', label: file.name, uploading: false });
    } catch (err) {
      setSlip({ path: '', preview: '', label: '', uploading: false });
      setError(err.message || 'Upload failed. Please try again.');
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!slip.path) return setError('Please upload your transfer receipt first.');
    setBusy(true);
    setError('');
    const res = await submitDonation({ ...f, slip_path: slip.path });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(true);
  }

  if (done) {
    return (
      <div className="card p-8 text-center">
        <p className="text-4xl">♥</p>
        <h2 className="mt-2 text-3xl">Thank you for your support!</h2>
        <p className="mt-2 text-mute">We received your receipt. Every contribution helps us keep improving Goshi MV for Nellaidhoo.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6">
      <div>
        <label className="label">Amount you transferred (MVR) *</label>
        <div className="mb-2 flex flex-wrap gap-2">
          {AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setF({ ...f, amount: String(a) })}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${String(a) === f.amount ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
            >
              MVR {a}
            </button>
          ))}
        </div>
        <input type="number" min="1" step="0.01" value={f.amount} onChange={set('amount')} required placeholder="Any amount" className="input max-w-xs" />
      </div>

      <div>
        <label className="label">Transfer receipt *</label>
        <div className="flex flex-wrap items-center gap-4">
          {slip.preview && <img src={slip.preview} alt="Receipt preview" className="h-24 rounded-lg border border-line" />}
          <label className={`btn-light cursor-pointer ${slip.uploading ? 'pointer-events-none opacity-60' : ''}`}>
            <input type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} />
            {slip.uploading ? 'Uploading…' : slip.path ? 'Change receipt' : 'Upload receipt'}
          </label>
          {slip.path && !slip.preview && <span className="text-sm">✓ {slip.label}</span>}
        </div>
        <p className="mt-1 text-xs text-mute">Photo, screenshot or PDF of your bank transfer.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Your name (optional)</label>
          <input value={f.name} onChange={set('name')} className="input" placeholder="Leave empty to stay anonymous" />
        </div>
        <div>
          <label className="label">Phone (optional)</label>
          <input value={f.phone} onChange={set('phone')} inputMode="tel" className="input" placeholder="7XXXXXX" />
        </div>
      </div>
      <div>
        <label className="label">Message (optional)</label>
        <textarea value={f.message} onChange={set('message')} rows={3} className="input" placeholder="Ideas or wishes for the website are welcome" />
      </div>
      {f.name && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.show_name} onChange={set('show_name')} className="h-4 w-4 accent-black" /> Goshi MV may thank me by name
        </label>
      )}

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy || slip.uploading} className="btn-dark w-full py-3 sm:w-auto sm:px-10">{busy ? 'Sending…' : 'Send'}</button>
    </form>
  );
}
