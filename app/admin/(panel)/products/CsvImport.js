'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseCSV } from '@/lib/csv';
import { importProductsCSV } from '../../actions';

export default function CsvImport() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function onFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setResult(null);
    try {
      const rows = parseCSV(await file.text());
      if (!rows.length) throw new Error('The file has no rows.');
      const all = { created: 0, updated: 0, errors: [] };
      // Send in batches of 50 rows
      for (let i = 0; i < rows.length; i += 50) {
        const res = await importProductsCSV(rows.slice(i, i + 50).map((r, k) => ({ ...r, _row: i + k + 2 })));
        if (res.error) throw new Error(res.error);
        all.created += res.created;
        all.updated += res.updated;
        all.errors.push(...res.errors.map((er) => er.replace(/^Row (\d+)/, (_, n) => `Row ${Number(n) + i}`)));
      }
      setResult(all);
      router.refresh();
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="btn-light" onClick={() => setOpen(true)}>Import CSV</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !busy && setOpen(false)}>
          <div className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-2xl">Import products</h2>
            <p className="mt-2 text-sm text-mute">
              Upload a CSV with these columns (same as <code>seed/products.csv</code> and Export CSV):
            </p>
            <code className="mt-2 block rounded bg-sand p-2 text-xs">
              vendor_slug, category, name, slug, description, base_price_mvr, stock, variants, featured, image_url
            </code>
            <ul className="mt-2 list-disc pl-5 text-xs text-mute">
              <li>Rows with an existing <b>slug</b> update that product; others are added.</li>
              <li>variants format: <code>Size:Small=12|Large=25</code> (option name, then value=price).</li>
              <li>New categories are created automatically.</li>
            </ul>
            <label className={`btn-dark mt-5 w-full cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} disabled={busy} />
              {busy ? 'Importing…' : 'Choose CSV file'}
            </label>
            {result && (
              <div className="mt-4 text-sm">
                {result.error ? (
                  <p className="text-red-700">{result.error}</p>
                ) : (
                  <>
                    <p>{result.created} added, {result.updated} updated.</p>
                    {result.errors.length > 0 && (
                      <ul className="mt-2 max-h-40 overflow-y-auto text-xs text-red-700">
                        {result.errors.map((er, i) => <li key={i}>{er}</li>)}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}
            <button type="button" className="btn-ghost mt-3 w-full" onClick={() => setOpen(false)} disabled={busy}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
