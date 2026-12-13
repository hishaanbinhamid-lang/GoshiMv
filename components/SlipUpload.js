'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSlipUploadUrl, confirmSlip } from '@/app/actions';
import { getDeliverySlipUploadUrl, confirmDeliverySlip } from '@/app/delivery-actions';
import { getTulipSlipUploadUrl, confirmTulipSlip } from '@/app/tulip-actions';
import { browserClient } from '@/lib/supabase/browser';
import { compressReceipt } from '@/lib/compress';

// kind="delivery" / "tulip" uploads a receipt for a Goshi Delivery or Tulip request (orderNo is then the request number).
export default function SlipUpload({ orderNo, token, hasSlip, kind = 'order' }) {
  const getUrl = kind === 'delivery' ? getDeliverySlipUploadUrl : kind === 'tulip' ? getTulipSlipUploadUrl : getSlipUploadUrl;
  const confirm = kind === 'delivery' ? confirmDeliverySlip : kind === 'tulip' ? confirmTulipSlip : confirmSlip;
  const bucket = kind === 'tulip' ? 'tulip' : 'receipts';
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [preview, setPreview] = useState(null);

  async function onFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setMsg('');
    try {
      setBusy(true);
      let upload = file;
      if (file.type === 'application/pdf') {
        if (file.size > 2 * 1024 * 1024) throw new Error('PDF must be smaller than 2 MB.');
      } else if (file.type.startsWith('image/')) {
        if (file.size > 10 * 1024 * 1024) throw new Error('Image must be smaller than 10 MB.');
        setMsg('Compressing…');
        upload = await compressReceipt(file);
        setPreview(URL.createObjectURL(upload));
      } else {
        throw new Error('Please choose a photo or PDF of your receipt.');
      }
      const mime = upload.type || (file.type === 'application/pdf' ? 'application/pdf' : 'image/webp');
      setMsg('Uploading…');
      const signed = await getUrl(orderNo, token, mime);
      if (signed.error) throw new Error(signed.error);
      const { error } = await browserClient().storage.from(bucket).uploadToSignedUrl(signed.path, signed.token, upload, { contentType: mime });
      if (error) throw new Error(error.message);
      const res = await confirm(orderNo, token, signed.path, mime, upload.size);
      if (res.error) throw new Error(res.error);
      setMsg('Receipt uploaded. We will check it shortly.');
      router.refresh();
    } catch (e2) {
      setErr(e2.message || 'Upload failed. Please try again.');
      setMsg('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5">
      <label className={`btn-dark w-full cursor-pointer py-3 sm:w-auto ${busy ? 'pointer-events-none opacity-60' : ''}`}>
        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} disabled={busy} />
        {busy ? 'Please wait…' : hasSlip ? 'Upload a different receipt' : 'Upload payment receipt'}
      </label>
      <p className="mt-2 text-xs text-mute">Photo, screenshot or PDF of your bank transfer receipt.</p>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      {preview && <img src={preview} alt="Receipt preview" className="mt-3 max-h-48 rounded-lg border border-line" />}
    </div>
  );
}
