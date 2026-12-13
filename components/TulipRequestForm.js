'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createTulipRequest, getTulipImageUploadUrl } from '@/app/tulip-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressProductImage } from '@/lib/compress';
import { MAX_ITEMS } from '@/lib/tulip';

const ROSE = '#E0456B';
const newItem = () => ({ key: Math.random().toString(36).slice(2), link: '', quantity: 1, size: '', color: '', notes: '', image_path: '', preview: '', uploading: false, imgError: '' });

export default function TulipRequestForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', island: 'Hdh. Nellaidhoo', address: '', notes: '', agreed: false });
  const [items, setItems] = useState([newItem()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setItem = (key, patch) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const itemField = (key, k) => (e) => setItem(key, { [k]: e.target.value });

  async function onPhoto(key, e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setItem(key, { imgError: 'Please choose a photo.' });
    if (file.size > 15 * 1024 * 1024) return setItem(key, { imgError: 'Photo must be smaller than 15 MB.' });
    setItem(key, { uploading: true, imgError: '' });
    try {
      const small = await compressProductImage(file);
      const mime = small.type || 'image/webp';
      const signed = await getTulipImageUploadUrl(mime);
      if (signed.error) throw new Error(signed.error);
      const { error: upErr } = await browserClient().storage.from('tulip').uploadToSignedUrl(signed.path, signed.token, small, { contentType: mime });
      if (upErr) throw new Error(upErr.message);
      setItem(key, { image_path: signed.path, preview: URL.createObjectURL(small), uploading: false });
    } catch (err) {
      setItem(key, { uploading: false, imgError: err.message || 'Upload failed. Please try again.' });
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (items.some((x) => x.uploading)) return setError('Please wait for the photos to finish uploading.');
    setBusy(true);
    setError('');
    const res = await createTulipRequest({
      ...f,
      items: items.map(({ link, quantity, size, color, notes, image_path }) => ({ link, quantity, size, color, notes, image_path })),
    });
    if (res.error) {
      setBusy(false);
      setError(res.error);
      return;
    }
    router.push(`/tulip/${res.requestNo}?t=${res.token}&new=1`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <section className="card space-y-4 p-5">
        <h2 className="text-xl">1. Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Name *</label>
            <input value={f.name} onChange={set('name')} required autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label">Contact number *</label>
            <input value={f.phone} onChange={set('phone')} required inputMode="tel" placeholder="7XXXXXX" autoComplete="tel" className="input" />
          </div>
          <div>
            <label className="label">Island *</label>
            <input value={f.island} onChange={set('island')} required className="input" />
          </div>
          <div>
            <label className="label">Address *</label>
            <input value={f.address} onChange={set('address')} required placeholder="House name / street" className="input" />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl">2. Items from Temu</h2>
        {items.map((it, i) => (
          <div key={it.key} className="card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Item {i + 1}</p>
              {items.length > 1 && (
                <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))} className="text-sm text-red-700 hover:underline">
                  Remove
                </button>
              )}
            </div>
            <div>
              <label className="label">Item link (from Temu) *</label>
              <input value={it.link} onChange={itemField(it.key, 'link')} required inputMode="url" placeholder="https://www.temu.com/…" className="input" />
              <p className="mt-1 text-xs text-mute">In the Temu app, open the item, tap Share, then Copy link, and paste it here.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Quantity *</label>
                <input type="number" min="1" max="99" value={it.quantity} onChange={itemField(it.key, 'quantity')} required className="input" />
              </div>
              <div>
                <label className="label">Size</label>
                <input value={it.size} onChange={itemField(it.key, 'size')} placeholder="e.g. M, 42, 2-3Y" className="input" />
              </div>
              <div>
                <label className="label">Colour</label>
                <input value={it.color} onChange={itemField(it.key, 'color')} placeholder="e.g. Black" className="input" />
              </div>
            </div>
            <div>
              <label className="label">Note for this item</label>
              <input value={it.notes} onChange={itemField(it.key, 'notes')} placeholder="Optional" className="input" />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {it.preview && <img src={it.preview} alt={`Item ${i + 1} photo`} className="h-24 w-24 rounded-lg border border-line object-cover" />}
              <label className={`btn-light cursor-pointer ${it.uploading ? 'pointer-events-none opacity-60' : ''}`}>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(it.key, e)} />
                {it.uploading ? 'Uploading photo…' : it.preview ? 'Change photo' : 'Add product photo'}
              </label>
              <p className="text-xs text-mute">A screenshot of the item helps us order the right one.</p>
              {it.imgError && <p className="w-full text-sm text-red-700">{it.imgError}</p>}
            </div>
          </div>
        ))}
        {items.length < MAX_ITEMS && (
          <button type="button" onClick={() => setItems((xs) => [...xs, newItem()])} className="w-full rounded-2xl border-2 border-dashed px-4 py-4 text-sm font-semibold" style={{ borderColor: ROSE, color: ROSE }}>
            + Add another item
          </button>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="text-xl">3. Anything else?</h2>
        <textarea value={f.notes} onChange={set('notes')} rows={3} className="input" placeholder="Optional note for Tulip" />
      </section>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={f.agreed} onChange={set('agreed')} className="mt-0.5 h-4 w-4 accent-black" />
        <span>
          I understand that Tulip will check my items and send me the total price (items, shipping and service). Tulip orders from Temu
          <b> only after I pay</b> by bank transfer.
        </span>
      </label>

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl px-10 py-3 font-semibold text-white disabled:opacity-60 sm:w-auto" style={{ background: ROSE }}>
        {busy ? 'Sending…' : 'Send request to Tulip'}
      </button>
    </form>
  );
}
