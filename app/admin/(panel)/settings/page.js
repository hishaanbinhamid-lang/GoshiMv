import { requirePerm } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { adminDb } from '@/lib/supabase/admin';
import { saveSettingsAction, deleteSampleDataAction, setupTelegramAction } from '../../actions';
import { botToken } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

const TEMPLATES = [
  ['placed', 'Order placed (island)'],
  ['placed_nationwide', 'Order placed (nationwide)'],
  ['fee_set', 'Nationwide delivery charge set'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
];

export default async function SettingsPage() {
  await requirePerm('settings');
  const s = await getSettings();
  const { count: sampleCount } = await adminDb().from('products').select('id', { count: 'exact', head: true }).eq('is_sample', true);
  const banks = [...(s.bank_accounts || [])];
  while (banks.length < 3) banks.push({});
  const store = s.store || {};
  const sms = s.sms || {};
  const smsConfigured = !!process.env.DHIRAAGU_SMS_API_URL;
  const tg = s.telegram || {};
  const tgToken = !!botToken();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Settings</h1>

      <form action={saveSettingsAction} className="space-y-6">
        <input type="hidden" name="back" value="/admin/settings" />

        <section className="card grid gap-4 p-5 sm:grid-cols-3">
          <h2 className="font-sans text-sm font-semibold sm:col-span-3">Delivery charges (MVR)</h2>
          <div>
            <label className="label">Island doorstep</label>
            <input name="fee_doorstep" type="number" step="0.01" min="0" defaultValue={s.delivery_fees?.doorstep ?? 5} className="input" />
          </div>
          <div>
            <label className="label">Boat</label>
            <input name="fee_boat" type="number" step="0.01" min="0" defaultValue={s.delivery_fees?.boat ?? 15} className="input" />
          </div>
          <div>
            <label className="label">Nationwide</label>
            <p className="rounded-lg bg-sand p-2.5 text-sm">Set per order (freight)</p>
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-sans text-sm font-semibold">Bank accounts (shown on the payment page)</h2>
          {banks.slice(0, 3).map((b, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-4">
              <input name={`bank_${i}_bank`} defaultValue={b.bank || ''} placeholder="Bank (e.g. Bank of Maldives (BML))" className="input" />
              <input name={`bank_${i}_name`} defaultValue={b.name || ''} placeholder="Account name" className="input" />
              <input name={`bank_${i}_number`} defaultValue={b.number || ''} placeholder="Account number" className="input" />
              <input name={`bank_${i}_currency`} defaultValue={b.currency || 'MVR'} placeholder="Currency" className="input" />
            </div>
          ))}
          <p className="text-xs text-mute">Leave the account number empty to remove a row.</p>
        </section>

        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="font-sans text-sm font-semibold sm:col-span-2">Store</h2>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="store_is_open" defaultChecked={store.is_open !== false} className="h-4 w-4 accent-black" />
            Taking orders (untick to pause all ordering)
          </label>
          <div>
            <label className="label">Phone</label>
            <input name="store_phone" defaultValue={store.phone || ''} className="input" />
          </div>
          <div>
            <label className="label">WhatsApp number</label>
            <input name="store_whatsapp" defaultValue={store.whatsapp || ''} className="input" />
          </div>
          <div>
            <label className="label">Viber number</label>
            <input name="store_viber" defaultValue={store.viber || ''} className="input" />
          </div>
          <div>
            <label className="label">Address</label>
            <input name="store_address" defaultValue={store.address || 'Hdh. Nellaidhoo, Maldives'} className="input" />
          </div>
          <div>
            <label className="label">Minimum order (MVR, 0 = none)</label>
            <input name="store_min_order" type="number" min="0" step="0.01" defaultValue={store.min_order || 0} className="input" />
          </div>
          <div>
            <label className="label">Minutes to upload slip before auto-cancel</label>
            <input name="slip_timeout" type="number" min="10" defaultValue={s.slip_timeout_minutes || 60} className="input" />
          </div>
          <p className="text-xs text-mute sm:col-span-2">Opening hours are set for each shop/café under Shops &amp; Cafés.</p>
        </section>

        <section className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-sm font-semibold">SMS (Dhiraagu Bulk SMS)</h2>
            <span className={`badge ${smsConfigured ? 'border-green-400 text-green-800' : 'border-amber-400 text-amber-800'}`}>
              {smsConfigured ? 'API details added' : 'API details not added yet'}
            </span>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="sms_enabled" defaultChecked={!!sms.enabled} className="h-4 w-4 accent-black" />
            Send SMS automatically
          </label>
          <div className="max-w-xs">
            <label className="label">Sender name (max 11 characters)</label>
            <input name="sms_sender" maxLength={11} defaultValue={sms.sender || 'Goshi MV'} className="input" />
          </div>
          <p className="text-xs text-mute">
            Placeholders: {'{orderNo}'} {'{total}'} {'{fee}'} {'{reason}'} {'{link}'} {'{name}'}. Keep messages short (160 characters = 1 SMS).
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {TEMPLATES.map(([k, label]) => (
              <div key={k}>
                <label className="label">{label}</label>
                <textarea name={`tpl_${k}`} rows={2} defaultValue={sms.templates?.[k] || ''} className="input text-xs" />
              </div>
            ))}
          </div>
        </section>

        <button className="btn-dark px-8 py-3">Save settings</button>
      </form>

      <form action={setupTelegramAction} className="card space-y-3 p-5">
        <input type="hidden" name="back" value="/admin/settings" />
        <h2 className="font-sans text-sm font-semibold">Telegram bot</h2>
        <p className="text-sm text-mute">
          Sends free order updates on Telegram to customers who tap &quot;Get updates on Telegram&quot; on their order page, and alerts to
          staff who connect under <b>Telegram alerts</b>. Customer messages use the same text as the SMS templates above.
        </p>
        <ul className="space-y-1 text-sm">
          <li>{tgToken ? '✓' : '✗'} Bot token {tgToken ? 'added in Vercel' : 'missing: add TELEGRAM_BOT_TOKEN in Vercel → Settings → Environment Variables, then redeploy'}</li>
          <li>{tg.username ? `✓ Connected: @${tg.username}` : '✗ Not connected yet'}</li>
        </ul>
        <button className="btn-dark" disabled={!tgToken}>{tg.username ? 'Reconnect Telegram bot' : 'Connect Telegram bot'}</button>
      </form>

      <form action={deleteSampleDataAction} className="card space-y-3 border-red-300 p-5">
        <input type="hidden" name="back" value="/admin/settings" />
        <h2 className="font-sans text-sm font-semibold text-red-700">Delete sample data</h2>
        <p className="text-sm text-mute">
          There {sampleCount === 1 ? 'is' : 'are'} <b className="text-ink">{sampleCount || 0}</b> sample product(s). Delete them once you have added your real products.
          Shops and cafés are kept.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="vendor_photos" className="h-4 w-4 accent-black" /> Also remove the sample shop logos and cover photos
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="label">Type DELETE to confirm</label>
            <input name="confirm" className="input w-40" autoComplete="off" />
          </div>
          <button className="btn-danger">Delete sample data</button>
        </div>
      </form>
    </div>
  );
}
