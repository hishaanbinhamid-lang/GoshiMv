'use client';

import { useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import { compressProductImage, compressThumbnail } from '@/lib/compress';
import { getImageUploadUrl } from '../actions';

async function uploadOne(blob) {
  const signed = await getImageUploadUrl('webp');
  if (signed.error) throw new Error(signed.error);
  const { error } = await browserClient().storage.from('product-images').uploadToSignedUrl(signed.path, signed.token, blob, { contentType: 'image/webp' });
  if (error) throw new Error(error.message);
  return { path: signed.path, url: signed.publicUrl };
}

// Compresses (WebP, high quality) and uploads; optionally also a 400px thumbnail.
export async function uploadProductImage(file, withThumb = false) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Image must be smaller than 10 MB.');
  const main = await uploadOne(await compressProductImage(file));
  if (!withThumb) return { url: main.url, path: main.path, thumb_url: main.url, thumb_path: null };
  const thumb = await uploadOne(await compressThumbnail(file));
  return { url: main.url, path: main.path, thumb_url: thumb.url, thumb_path: thumb.path };
}

// Form field: uploads an image and stores its URL in a hidden input.
export default function ImageField({ name, label, defaultValue = '', round = false }) {
  const [url, setUrl] = useState(defaultValue || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function onFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      const res = await uploadProductImage(file, false);
      setUrl(res.url);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label className="label">{label}</label>
      <input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-3">
        <div className={`h-16 w-16 shrink-0 overflow-hidden border border-line bg-sand ${round ? 'rounded-full' : 'rounded-lg'}`}>
          {url && <img src={url} alt="" className="h-full w-full object-cover" />}
        </div>
        <label className={`btn-light cursor-pointer py-1.5 ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          <input type="file" accept="image/*" className="hidden" onChange={onFile} />
          {busy ? 'Uploading…' : url ? 'Change' : 'Upload'}
        </label>
        {url && <button type="button" className="text-xs text-mute underline" onClick={() => setUrl('')}>Remove</button>}
      </div>
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
    </div>
  );
}
