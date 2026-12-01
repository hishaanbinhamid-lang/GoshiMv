'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { saveProduct } from '../../actions';
import { uploadProductImage } from '../ImageUpload';

export default function ProductForm({ product, vendors, categories, canFeature = true }) {
  const router = useRouter();
  const p = product || {};
  const firstOpt = p.variants && p.variants[0] ? Object.keys(p.variants[0].options || {})[0] : '';
  const [f, setF] = useState({
    name: p.name || '',
    vendor_id: p.vendor_id || (vendors.length === 1 ? vendors[0].id : ''),
    category_id: p.category_id || '',
    description: p.description || '',
    base_price: p.base_price ?? '',
    stock: p.has_variants ? '' : p.stock ?? 0,
    low_stock_threshold: p.low_stock_threshold ?? 5,
    is_active: p.is_active !== false,
    is_featured: !!p.is_featured,
    nationwide: p.id ? !!p.nationwide : true,
  });
  const [optionName, setOptionName] = useState(firstOpt || 'Size');
  const [variants, setVariants] = useState(
    (p.variants || []).map((v) => ({ id: v.id, name: v.name, price: v.price, stock: v.stock, sku: v.sku || '', is_active: v.is_active }))
  );
  const [images, setImages] = useState(p.images || []);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState('');
  const [error, setError] = useState('');

  const selectedVendor = vendors.find((v) => v.id === f.vendor_id);
  const isRashu = selectedVendor && selectedVendor.type === 'rashu';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setVar = (i, k, v) => setVariants(variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function onImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setUploading(true);
    setImageError('');
    const added = [];
    const failed = [];
    for (const file of files.slice(0, 6 - images.length)) {
      try {
        added.push(await uploadProductImage(file, true));
      } catch (err) {
        failed.push(`${file.name}: ${err.message || 'upload failed'}`);
      }
    }
    // Keep every photo that did upload, even if another one failed.
    if (added.length) setImages((prev) => [...prev, ...added]);
    if (failed.length) setImageError(`Some photos could not be uploaded. Please try again. ${failed.join(' · ')}`);
    setUploading(false);
  }

  function moveImage(i, dir) {
    const next = [...images];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setImages(next);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await saveProduct({ ...f, id: p.id, option_name: optionName, variants, images });
    setBusy(false);
    if (res.error) {
      setError(res.error);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    router.push('/admin/products?ok=' + encodeURIComponent('Product saved'));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {error && <p className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        <section className="card space-y-4 p-5">
          <div>
            <label className="label">Product name *</label>
            <input value={f.name} onChange={set('name')} required className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Shop / Café *</label>
              <select value={f.vendor_id} onChange={set('vendor_id')} required className="input">
                <option value="">Choose…</option>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Category</label>
              <select value={f.category_id || ''} onChange={set('category_id')} className="input">
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea value={f.description} onChange={set('description')} rows={4} className="input" />
          </div>
        </section>

        {isRashu && (
          <section className="card space-y-3 p-5">
            <h2 className="font-sans text-sm font-semibold">Delivery</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { v: false, t: 'Nellaidhoo only', d: 'Doorstep or boat delivery on Hdh. Nellaidhoo (e.g. ice cream, fresh food).' },
                { v: true, t: 'Nationwide', d: 'Nellaidhoo and any island in the Maldives, freight-based charge.' },
              ].map((o) => (
                <label
                  key={o.t}
                  className={`cursor-pointer rounded-xl border p-4 transition ${f.nationwide === o.v ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}
                >
                  <input
                    type="radio"
                    name="delivery_scope"
                    className="sr-only"
                    checked={f.nationwide === o.v}
                    onChange={() => setF({ ...f, nationwide: o.v })}
                  />
                  <span className="block font-semibold">{o.t}</span>
                  <span className={`mt-1 block text-xs ${f.nationwide === o.v ? 'text-white/70' : 'text-mute'}`}>{o.d}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        <section className="card space-y-4 p-5">
          <h2 className="font-sans text-sm font-semibold">Images (max 6, first one is the main image)</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {images.map((m, i) => (
              <div key={m.id || m.url} className="group relative aspect-square overflow-hidden rounded-lg border border-line">
                <img src={m.thumb_url || m.url} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-ink px-1.5 text-[10px] text-white">Main</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-1 text-xs text-white">
                  <button type="button" onClick={() => moveImage(i, -1)} aria-label="Move left">←</button>
                  <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} aria-label="Remove">✕</button>
                  <button type="button" onClick={() => moveImage(i, 1)} aria-label="Move right">→</button>
                </div>
              </div>
            ))}
            {images.length < 6 && (
              <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-ink/40 text-center text-xs text-mute hover:bg-sand ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
                <input type="file" accept="image/*" multiple className="hidden" onChange={onImages} />
                {uploading ? 'Compressing & uploading…' : '+ Add images'}
              </label>
            )}
          </div>
          {imageError && <p className="rounded-lg border border-red-300 bg-red-50 p-2 text-sm text-red-800">{imageError}</p>}
          <p className="text-xs text-mute">Images are converted to WebP and compressed without visible quality loss.</p>
        </section>

        <section className="card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-sm font-semibold">Options / variants (optional)</h2>
            <button type="button" className="btn-light py-1.5" onClick={() => setVariants([...variants, { name: '', price: f.base_price || '', stock: 0, sku: '', is_active: true }])}>
              + Add option
            </button>
          </div>
          {variants.length === 0 ? (
            <p className="text-sm text-mute">No options. Use this for sizes, weights, flavours, etc. Each option has its own price and stock.</p>
          ) : (
            <>
              <div className="max-w-xs">
                <label className="label">Option name</label>
                <input value={optionName} onChange={(e) => setOptionName(e.target.value)} placeholder="Size, Weight, Flavour…" className="input" />
              </div>
              <div className="overflow-x-auto">
                <table className="table-x">
                  <thead><tr><th>Value *</th><th>Price (MVR) *</th><th>Stock</th><th>SKU</th><th>Active</th><th></th></tr></thead>
                  <tbody>
                    {variants.map((v, i) => (
                      <tr key={v.id || i}>
                        <td><input value={v.name} onChange={(e) => setVar(i, 'name', e.target.value)} placeholder="e.g. 1kg" className="input py-1.5" required /></td>
                        <td><input type="number" step="0.01" min="0" value={v.price} onChange={(e) => setVar(i, 'price', e.target.value)} className="input w-28 py-1.5" required /></td>
                        <td><input type="number" min="0" value={v.stock} onChange={(e) => setVar(i, 'stock', e.target.value)} className="input w-24 py-1.5" /></td>
                        <td><input value={v.sku} onChange={(e) => setVar(i, 'sku', e.target.value)} className="input w-28 py-1.5" /></td>
                        <td><input type="checkbox" checked={v.is_active !== false} onChange={(e) => setVar(i, 'is_active', e.target.checked)} className="h-4 w-4 accent-black" /></td>
                        <td><button type="button" className="text-xs text-red-700" onClick={() => setVariants(variants.filter((_, j) => j !== i))}>Remove</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card space-y-4 p-5">
          {variants.length === 0 ? (
            <>
              <div>
                <label className="label">Price (MVR) *</label>
                <input type="number" step="0.01" min="0" value={f.base_price} onChange={set('base_price')} required className="input" />
              </div>
              <div>
                <label className="label">Stock</label>
                <input type="number" min="0" value={f.stock} onChange={set('stock')} className="input" />
              </div>
            </>
          ) : (
            <p className="text-sm text-mute">Price and stock are set per option.</p>
          )}
          <div>
            <label className="label">Low stock alert at</label>
            <input type="number" min="0" value={f.low_stock_threshold} onChange={set('low_stock_threshold')} className="input" />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} className="h-4 w-4 accent-black" /> Visible on website</label>
          {canFeature && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} className="h-4 w-4 accent-black" /> Featured on home page</label>}
        </section>
        <div className="flex gap-2">
          <Link href="/admin/products" className="btn-ghost flex-1">Cancel</Link>
          <button disabled={busy || uploading} className="btn-dark flex-1">{busy ? 'Saving…' : 'Save product'}</button>
        </div>
        {p.slug && <a href={`/product/${p.slug}`} target="_blank" className="block text-center text-xs underline">View on website ↗</a>}
      </aside>
    </form>
  );
}
