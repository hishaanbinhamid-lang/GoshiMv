'use client';

import { useState } from 'react';
import { getMarketUploadUrl } from '@/app/market-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressProductImage } from '@/lib/compress';

// Photo picker for Marketplace and Pre-order forms. photos: [{ path, preview }]
export default function MarketPhotoPicker({ photos, setPhotos, max = 5, onUploading, onError }) {
  const [uploading, setUploading] = useState(0);

  async function onFiles(e) {
    const files = Array.from(e.target.files || []).slice(0, max - photos.length);
    e.target.value = '';
    if (!files.length) return;
    onError?.('');
    setUploading((n) => n + files.length);
    onUploading?.(1);
    for (const file of files) {
      try {
        if (!file.type.startsWith('image/')) throw new Error('Please choose photos only.');
        const small = await compressProductImage(file);
        const mime = small.type || 'image/webp';
        const signed = await getMarketUploadUrl(mime, 'photo');
        if (signed.error) throw new Error(signed.error);
        const { error } = await browserClient().storage.from('market').uploadToSignedUrl(signed.path, signed.token, small, { contentType: mime });
        if (error) throw new Error(error.message);
        setPhotos((p) => [...p, { path: signed.path, preview: URL.createObjectURL(small) }].slice(0, max));
      } catch (err) {
        onError?.(err.message || 'Upload failed. Please try again.');
      } finally {
        setUploading((n) => {
          if (n - 1 === 0) onUploading?.(0);
          return n - 1;
        });
      }
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      {photos.map((p, i) => (
        <div key={p.path} className="relative">
          <img src={p.preview} alt={`Photo ${i + 1}`} className="h-24 w-24 rounded-xl border border-line object-cover" />
          {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1.5 text-[10px] text-white">Cover</span>}
          <button type="button" onClick={() => setPhotos(photos.filter((x) => x.path !== p.path))} className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-white" aria-label="Remove photo">×</button>
        </div>
      ))}
      {Array.from({ length: uploading }).map((_, i) => (
        <div key={`u${i}`} className="flex h-24 w-24 animate-pulse items-center justify-center rounded-xl border border-line bg-sand text-xs text-mute">Uploading…</div>
      ))}
      {photos.length + uploading < max && (
        <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line text-mute transition hover:border-ink hover:text-ink">
          <input type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
          <span className="text-2xl leading-none">+</span>
          <span className="mt-1 text-xs">Add photo</span>
        </label>
      )}
    </div>
  );
}
