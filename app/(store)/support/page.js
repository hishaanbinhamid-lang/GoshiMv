import { getSettings } from '@/lib/settings';
import CopyButton from '@/components/CopyButton';
import DonationForm from '@/components/DonationForm';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Support Goshi MV',
  description: 'Help us keep improving Goshi MV, the online shop and delivery service for Hdh. Nellaidhoo.',
};

export default async function SupportPage() {
  const settings = await getSettings();
  const banks = settings.bank_accounts || [];
  return (
    <div className="container-x mt-10 grid gap-10 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-2">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Support Goshi MV</p>
        <h1 className="text-4xl leading-tight md:text-5xl">Help us build a better Goshi MV</h1>
        <p className="text-mute">
          Goshi MV is built here on Nellaidhoo, to bring the island&apos;s shops, cafés and services online. If the website helps you,
          you can support its development with a small contribution. It helps us pay for the website and keep adding new features.
        </p>
        <section className="rounded-2xl bg-sand p-5">
          <h2 className="text-xl">1. Transfer any amount</h2>
          <div className="mt-4 space-y-3">
            {banks.map((b, i) => (
              <div key={i} className="rounded-xl border border-line bg-white p-4">
                <p className="text-xs uppercase tracking-wide text-mute">{b.bank}</p>
                <p className="mt-1 font-semibold">{b.name}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-lg tracking-wider">{b.number}</span>
                  <CopyButton text={b.number} />
                </div>
                {b.currency && <p className="text-xs text-mute">{b.currency}</p>}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-mute">Use <b>Support</b> as the transfer reference.</p>
        </section>
        <p className="text-sm text-mute">2. Then fill in the form with your receipt, so we know it&apos;s a contribution and not an order payment.</p>
      </div>
      <div className="lg:col-span-3">
        <DonationForm />
      </div>
    </div>
  );
}
