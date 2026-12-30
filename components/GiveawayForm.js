'use client';

import { useState } from 'react';
import Link from 'next/link';
import { submitGiveaway, getGiveawayPhotoUploadUrl } from '@/app/giveaway-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressProductImage } from '@/lib/compress';
import { GW_CATEGORIES, GW_CONDITIONS } from '@/lib/giveaway';

const MAX_PHOTOS = 4;

export default function GiveawayForm() {
  const [f, setF] = useState({ title: '', category: '', condition: 'good', size: '', description: '', giver_name: '', giver_phone: '', island: 'Hdh. Nellaidhoo', pickup_note: '' });
  const [photos, setPhotos] = useState([]); // { path, preview }
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onFiles(e) {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - photos.length);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    setUploading((n) => n + files.length);
    for (const file of files) {
      try {
        if (!file.type.startsWith('image/')) throw new Error('Please choose photos only.');
        const small = await compressProductImage(file);
        const mime = small.type || 'image/webp';
        const signed = await getGiveawayPhotoUploadUrl(mime);
        if (signed.error) throw new Error(signed.error);
        const { error: upErr } = await browserClient().storage.from('giveaway').uploadToSignedUrl(signed.path, signed.token, small, { contentType: mime });
        if (upErr) throw new Error(upErr.message);
        setPhotos((p) => [...p, { path: signed.path, preview: URL.createObjectURL(small) }].slice(0, MAX_PHOTOS));
      } catch (err) {
        setError(err.message || 'Upload failed. Please try again.');
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (uploading) return setError('Please wait for the photos to finish uploading.');
    if (!f.category) return setError('Please choose a category.');
    if (!photos.length) return setError('Please add at least one photo of the item.');
    setBusy(true);
    setError('');
    const res = await submitGiveaway({ ...f, photos: photos.map((p) => p.path) });
    setBusy(false);
    if (res.error) return setError(res.error);
    setDone(res.item_no);
  }

  if (done) {
    return (
      <div className="rounded-3xl border border-[#CFE5D4] bg-[#EEF7F0] p-8 text-center">
        <p className="text-5xl">🎁</p>
        <h2 className="mt-3 text-3xl">Thank you for giving!</h2>
        <p className="mx-auto mt-2 max-w-md text-[#3D5A45]">
          We received your item <b>GA-{done}</b>. Our team will check it and put it on the Giveaway page soon. When someone would like it,
          we will call you to arrange the pickup.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => { setDone(null); setPhotos([]); setF({ ...f, title: '', size: '', description: '' }); }} className="btn-dark">Give another item</button>
          <Link href="/giveaway" className="btn-light">See the Giveaway page</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-6 p-6">
      <div>
        <label className="label">Photos of the item * (up to {MAX_PHOTOS})</label>
        <div className="flex flex-wrap gap-3">
          {photos.map((p, i) => (
            <div key={p.path} className="relative">
              <img src={p.preview} alt={`Photo ${i + 1}`} className="h-24 w-24 rounded-xl border border-line object-cover" />
              <button type="button" onClick={() => setPhotos(photos.filter((x) => x.path !== p.path))} className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-white" aria-label="Remove photo">×</button>
            </div>
          ))}
          {Array.from({ length: uploading }).map((_, i) => (
            <div key={`u${i}`} className="flex h-24 w-24 animate-pulse items-center justify-center rounded-xl border border-line bg-sand text-xs text-mute">Uploading…</div>
          ))}
          {photos.length + uploading < MAX_PHOTOS && (
            <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line text-mute transition hover:border-ink hover:text-ink">
              <input type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
              <span className="text-2xl leading-none">+</span>
              <span className="mt-1 text-xs">Add photo</span>
            </label>
          )}
        </div>
        <p className="mt-1 text-xs text-mute">Clear photos in good light help the item find a new home faster.</p>
      </div>

      <div>
        <label className="label">What are you giving away? *</label>
        <input value={f.title} onChange={set('title')} required maxLength={80} className="input" placeholder="e.g. Girls' school shoes, size 32" />
      </div>

      <div>
        <label className="label">Category *</label>
        <div className="flex flex-wrap gap-2">
          {GW_CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setF({ ...f, category: c.key })}
              className={`rounded-full border px-4 py-2 text-sm ${f.category === c.key ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Condition</label>
          <select value={f.condition} onChange={set('condition')} className="input">
            {GW_CONDITIONS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Size or age (optional)</label>
          <input value={f.size} onChange={set('size')} maxLength={40} className="input" placeholder="e.g. M, 3–4 years" />
        </div>
      </div>

      <div>
        <label className="label">More details (optional)</label>
        <textarea value={f.description} onChange={set('description')} rows={3} maxLength={600} className="input" placeholder="Colour, how many pieces, anything missing…" />
      </div>

      <div className="rounded-2xl bg-sand p-4">
        <p className="text-sm font-semibold">Your details</p>
        <p className="text-xs text-mute">Your phone number is never shown on the website. We call you when someone would like your item.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Your name *</label>
            <input value={f.giver_name} onChange={set('giver_name')} required maxLength={80} className="input" />
          </div>
          <div>
            <label className="label">Phone *</label>
            <input value={f.giver_phone} onChange={set('giver_phone')} required inputMode="tel" className="input" placeholder="7XXXXXX" />
          </div>
          <div>
            <label className="label">Island</label>
            <input value={f.island} onChange={set('island')} maxLength={60} className="input" />
          </div>
          <div>
            <label className="label">Pickup note (optional)</label>
            <input value={f.pickup_note} onChange={set('pickup_note')} maxLength={200} className="input" placeholder="e.g. Evenings after 5pm" />
          </div>
        </div>
      </div>

      {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={busy || uploading > 0} className="btn w-full bg-[#2F7D4F] py-3 text-white hover:bg-[#256641] sm:w-auto sm:px-10">{busy ? 'Sending…' : 'Send for approval'}</button>
    </form>
  );
}
