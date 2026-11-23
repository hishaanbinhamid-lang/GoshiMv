'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';

export default function Filters({ categories = [], vendors = [], showType = false, showVendor = false, showSearch = true }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function apply(form) {
    const fd = new FormData(form);
    const sp = new URLSearchParams();
    for (const [k, v] of fd.entries()) {
      if (v !== '' && v !== null) sp.set(k, String(v));
    }
    router.push(`${pathname}?${sp.toString()}`);
  }

  const v = (k) => params.get(k) || '';

  return (
    <form
      key={params.toString()}
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
      onChange={(e) => {
        if (e.target.name !== 'q' && e.target.name !== 'min' && e.target.name !== 'max') apply(e.currentTarget);
      }}
      className="card grid grid-cols-2 gap-3 p-4 md:grid-cols-6"
    >
      {showSearch && (
        <div className="col-span-2">
          <label className="label">Search</label>
          <input name="q" defaultValue={v('q')} placeholder="What are you looking for?" className="input" />
        </div>
      )}
      {showType && (
        <div>
          <label className="label">Type</label>
          <select name="type" defaultValue={v('type')} className="input">
            <option value="">All</option>
            <option value="shop">Shops</option>
            <option value="cafe">Cafés</option>
            <option value="rashu">Rashu Products</option>
          </select>
        </div>
      )}
      {showVendor && vendors.length > 0 && (
        <div>
          <label className="label">Shop / Café</label>
          <select name="vendor" defaultValue={v('vendor')} className="input">
            <option value="">All</option>
            {vendors.map((x) => (
              <option key={x.id} value={x.slug}>{x.name}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label">Category</label>
        <select name="category" defaultValue={v('category')} className="input">
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="col-span-2 grid grid-cols-2 gap-2 md:col-span-1">
        <div>
          <label className="label">Min MVR</label>
          <input name="min" type="number" min="0" defaultValue={v('min')} className="input" />
        </div>
        <div>
          <label className="label">Max MVR</label>
          <input name="max" type="number" min="0" defaultValue={v('max')} className="input" />
        </div>
      </div>
      <div>
        <label className="label">Sort</label>
        <select name="sort" defaultValue={v('sort')} className="input">
          <option value="">Relevance</option>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      <div className="col-span-2 flex items-end justify-between gap-3 md:col-span-6">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="instock" value="1" defaultChecked={!!v('instock')} className="h-4 w-4 accent-black" />
          In stock only
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" onClick={() => router.push(pathname)}>Clear</button>
          <button type="submit" className="btn-dark">Apply</button>
        </div>
      </div>
    </form>
  );
}
