'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useCart } from './CartProvider';
import { hoursLabel, isVendorOpen, mvr, primaryImage } from '@/lib/utils';

export default function AddToCart({ product }) {
  const { add } = useCart();
  const variants = product.has_variants ? product.variants || [] : [];

  // Group options: { Weight: ['1kg','5kg'], Colour: [...] }
  const optionNames = useMemo(() => {
    const names = [];
    variants.forEach((v) => Object.keys(v.options || {}).forEach((k) => !names.includes(k) && names.push(k)));
    return names;
  }, [variants]);

  const firstInStock = variants.find((v) => v.stock > 0) || variants[0];
  const [selected, setSelected] = useState(firstInStock ? { ...(firstInStock.options || {}) } : {});
  const [variantId, setVariantId] = useState(firstInStock ? firstInStock.id : null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === variantId) || null;
  const price = variant ? Number(variant.price) : Number(product.base_price);
  const stock = product.has_variants ? (variant ? variant.stock : 0) : product.stock;
  const open = isVendorOpen(product.vendor);
  const img = primaryImage(product.images);

  function pickOption(name, value) {
    const next = { ...selected, [name]: value };
    setSelected(next);
    const match =
      variants.find((v) => optionNames.every((n) => (v.options || {})[n] === next[n])) ||
      variants.find((v) => (v.options || {})[name] === value);
    if (match) {
      setVariantId(match.id);
      setSelected({ ...(match.options || {}) });
    }
    setQty(1);
  }

  function handleAdd() {
    add(
      {
        product_id: product.id,
        variant_id: variant ? variant.id : null,
        name: product.name,
        variant_name: variant ? variant.name : null,
        slug: product.slug,
        price,
        image: img ? img.thumb_url || img.url : null,
        vendor_id: product.vendor.id,
        vendor_name: product.vendor.name,
        vendor_type: product.vendor.type,
        vendor_slug: product.vendor.slug,
        nationwide: !!product.nationwide,
        opens_at: product.vendor.opens_at,
        closes_at: product.vendor.closes_at,
        max: stock,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="mt-6 space-y-5">
      <p className="text-3xl font-semibold">{mvr(price)}</p>

      {optionNames.map((name) => {
        const values = [];
        variants.forEach((v) => {
          const val = (v.options || {})[name];
          if (val && !values.includes(val)) values.push(val);
        });
        return (
          <div key={name}>
            <p className="label">{name}</p>
            <div className="flex flex-wrap gap-2">
              {values.map((val) => {
                const active = selected[name] === val;
                const anyStock = variants.some((v) => (v.options || {})[name] === val && v.stock > 0);
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => pickOption(name, val)}
                    className={`rounded-lg border px-4 py-2 text-sm transition ${
                      active ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'
                    } ${anyStock ? '' : 'line-through opacity-50'}`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Variants without option names (e.g. added manually) */}
      {optionNames.length === 0 && variants.length > 0 && (
        <div>
          <p className="label">Option</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => { setVariantId(v.id); setQty(1); }}
                className={`rounded-lg border px-4 py-2 text-sm ${v.id === variantId ? 'border-ink bg-ink text-white' : 'border-line'} ${v.stock > 0 ? '' : 'line-through opacity-50'}`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm">
        {stock > 0 ? (
          <span className={stock <= 5 ? 'font-medium text-red-700' : 'text-mute'}>
            {stock <= 5 ? `Only ${stock} left` : 'In stock'}
          </span>
        ) : (
          <span className="font-medium">Out of stock</span>
        )}
      </p>

      {!open && (
        <p className="rounded-lg border border-ink p-3 text-sm">
          {product.vendor.name} is closed now ({hoursLabel(product.vendor)}). You can order when it opens.
        </p>
      )}

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-lg border border-line">
          <button type="button" className="px-3 py-2.5 text-lg" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button>
          <span className="w-10 text-center text-sm font-medium">{qty}</span>
          <button type="button" className="px-3 py-2.5 text-lg" onClick={() => setQty(Math.min(stock || 1, qty + 1))} aria-label="More">+</button>
        </div>
        <button type="button" onClick={handleAdd} disabled={stock <= 0 || !open} className="btn-dark flex-1 py-3">
          {stock <= 0 ? 'Out of stock' : !open ? 'Closed now' : 'Add to cart'}
        </button>
      </div>

      {added && (
        <p className="flex items-center justify-between rounded-lg bg-sand p-3 text-sm">
          Added to your cart.
          <Link href="/cart" className="font-semibold underline">View cart</Link>
        </p>
      )}
    </div>
  );
}
