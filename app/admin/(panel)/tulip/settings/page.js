import Link from 'next/link';
import { requirePerm } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { tlSettingsAction } from '../../../tulip-actions';

export const dynamic = 'force-dynamic';

export default async function TulipSettings() {
  await requirePerm('tulip');
  const t = (await getSettings()).tulip || {};
  const banks = [...(t.bank_accounts || []), {}, {}, {}].slice(0, 3);
  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/admin/tulip" className="text-sm text-mute hover:text-ink">← Tulip requests</Link>
      <h1 className="text-3xl">Tulip settings</h1>
      <form action={tlSettingsAction} className="space-y-5">
        <input type="hidden" name="back" value="/admin/tulip/settings" />
        <section className="card space-y-4 p-5">
          <h2 className="font-sans text-sm font-semibold">Taking requests</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_open" defaultChecked={t.is_open !== false} className="h-4 w-4 accent-black" /> Tulip is accepting new Temu requests
          </label>
          <div>
            <label className="label">Note shown on the Tulip page (optional)</label>
            <textarea name="note" defaultValue={t.note || ''} rows={2} className="input" placeholder="e.g. Orders usually arrive in 2–3 weeks." />
          </div>
        </section>
        <section className="card space-y-4 p-5">
          <h2 className="font-sans text-sm font-semibold">Tulip&apos;s bank accounts</h2>
          <p className="text-xs text-mute">Customers pay into these accounts. Leave a row empty to remove it.</p>
          {banks.map((b, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-4">
              <div><label className="label">Bank</label><input name={`bank_${i}_bank`} defaultValue={b.bank || ''} placeholder="Bank of Maldives" className="input" /></div>
              <div><label className="label">Account name</label><input name={`bank_${i}_name`} defaultValue={b.name || ''} className="input" /></div>
              <div><label className="label">Account number</label><input name={`bank_${i}_number`} defaultValue={b.number || ''} className="input" /></div>
              <div><label className="label">Currency</label><input name={`bank_${i}_currency`} defaultValue={b.currency || 'MVR'} className="input" /></div>
            </div>
          ))}
        </section>
        <button className="btn-dark">Save settings</button>
      </form>
    </div>
  );
}
