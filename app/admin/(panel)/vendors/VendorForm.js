'use client';

import { useState } from 'react';
import Link from 'next/link';
import ImageField from '../ImageUpload';
import { saveVendorAction } from '../../actions';

export default function VendorForm({ vendor }) {
  const v = vendor || {};
  const [allDay, setAllDay] = useState(v.id ? !v.opens_at : false);
  return (
    <form action={saveVendorAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={v.id || ''} />
      <input type="hidden" name="back" value="/admin/vendors" />
      <div>
        <label className="label">Name *</label>
        <input name="name" defaultValue={v.name || ''} required className="input" />
      </div>
      <div>
        <label className="label">Type *</label>
        <select name="type" defaultValue={v.type || 'shop'} className="input">
          <option value="shop">Shop</option>
          <option value="cafe">Café</option>
          <option value="rashu">Rashu Products (nationwide)</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="label">Description</label>
        <textarea name="description" defaultValue={v.description || ''} rows={2} className="input" />
      </div>
      <ImageField name="logo_url" label="Logo" defaultValue={v.logo_url} round />
      <ImageField name="cover_url" label="Cover photo" defaultValue={v.cover_url} />
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="all_day" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-4 w-4 accent-black" />
          Open 24 hours
        </label>
      </div>
      {!allDay && (
        <>
          <div>
            <label className="label">Opens at</label>
            <input type="time" name="opens_at" defaultValue={(v.opens_at || '07:00').slice(0, 5)} className="input" />
          </div>
          <div>
            <label className="label">Closes at</label>
            <input type="time" name="closes_at" defaultValue={(v.closes_at || '23:00').slice(0, 5)} className="input" />
          </div>
        </>
      )}
      <div>
        <label className="label">URL name (slug)</label>
        <input name="slug" defaultValue={v.slug || ''} placeholder="auto from name" className="input" />
      </div>
      <div>
        <label className="label">Display order</label>
        <input name="sort_order" type="number" defaultValue={v.sort_order || 0} className="input" />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="is_active" defaultChecked={v.id ? v.is_active : true} className="h-4 w-4 accent-black" />
        Active (visible on website)
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <Link href="/admin/vendors" className="btn-ghost">Cancel</Link>
        <button className="btn-dark">Save</button>
      </div>
    </form>
  );
}
