import { requirePerm, ROLES } from '@/lib/auth';
import { botUsername } from '@/lib/telegram';
import { connectTelegramAction, telegramTestAction, telegramDisconnectAction } from '../../actions';

export const dynamic = 'force-dynamic';

const WHAT = {
  super_admin: ['New orders', 'Payment slips uploaded', 'Nationwide orders waiting for a delivery charge'],
  manager: ['New orders', 'Payment slips uploaded', 'Nationwide orders waiting for a delivery charge'],
  order_staff: ['New orders', 'Payment slips uploaded', 'Nationwide orders waiting for a delivery charge'],
  delivery: ['Orders approved and ready to deliver'],
  shop_staff: ["Paid orders with your shop's items, so you can start preparing"],
  tulip_staff: ['New Tulip (Temu) requests', 'Payment receipts uploaded for Tulip requests'],
};

export default async function TelegramPage() {
  const admin = await requirePerm('telegram');
  const username = await botUsername();
  const connected = !!admin.telegram_chat_id;

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-3xl">Telegram alerts</h1>

      <section className="card space-y-4 p-5">
        <p className="text-sm">
          As <b>{ROLES[admin.role]}</b>, you get a Telegram message for:
        </p>
        <ul className="list-disc pl-5 text-sm text-mute">
          {(WHAT[admin.role] || []).map((w) => <li key={w}>{w}</li>)}
        </ul>

        {!username ? (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            The Goshi MV Telegram bot is not set up yet. The Super Admin can connect it in Settings.
          </p>
        ) : connected ? (
          <div className="space-y-3">
            <p className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-900">✓ Your Telegram is connected to @{username}.</p>
            <form action={telegramTestAction} className="flex flex-wrap gap-2">
              <input type="hidden" name="back" value="/admin/telegram" />
              <button formAction={telegramTestAction} className="btn-dark">Send test message</button>
              <button formAction={telegramDisconnectAction} className="btn-ghost text-red-700">Disconnect</button>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              <li>Tap <b>Connect Telegram</b>. Telegram opens the Goshi MV bot.</li>
              <li>Tap <b>Start</b> in Telegram. You will get a welcome message.</li>
              <li>Come back here and refresh: it will show “connected”.</li>
            </ol>
            <form action={connectTelegramAction}>
              <button className="btn-dark">Connect Telegram</button>
            </form>
            <p className="text-xs text-mute">Do this on the phone where you use Telegram. Each connect link works once.</p>
          </div>
        )}
      </section>
    </div>
  );
}
