import TulipLogo, { TulipMark } from '@/components/TulipLogo';
import TulipRequestForm from '@/components/TulipRequestForm';
import TulipTrackForm from '@/components/TulipTrackForm';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Tulip – order from Temu',
  description: 'Need to order from Temu? Send Tulip your item links. Tulip orders them for you and delivers to your door.',
};

const STEPS = [
  { t: 'Send your links', d: 'Paste the Temu item links with size, colour, quantity and a photo.' },
  { t: 'Get your price', d: 'Tulip checks the items and sends you the total.' },
  { t: 'Pay', d: 'Pay by bank transfer and upload the receipt.' },
  { t: 'We order & deliver', d: 'Tulip orders on Temu and delivers to you when it arrives.' },
];

export default async function TulipPage() {
  const settings = await getSettings();
  const t = settings.tulip || {};
  const open = t.is_open !== false;

  return (
    <>
      <section className="relative overflow-hidden" style={{ background: '#FFF1F3' }}>
        <TulipMark className="pointer-events-none absolute -right-10 -bottom-10 h-72 w-72 opacity-15 md:h-96 md:w-96" />
        <div className="container-x relative py-12 md:py-16">
          <TulipLogo size="text-4xl md:text-5xl" />
          <h1 className="mt-6 max-w-3xl text-4xl leading-tight md:text-5xl">Need to order from Temu?</h1>
          <p className="mt-4 max-w-xl text-mute md:text-lg">
            Send us the item links. Tulip orders them for you and delivers them to your door, so you don&apos;t need a card or a
            Temu account.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#request" className="rounded-xl px-6 py-3 font-semibold text-white" style={{ background: '#E0456B' }}>Start a request</a>
            <a href="#track" className="btn-light px-6 py-3">Track a request</a>
          </div>
          {t.note && <p className="mt-6 max-w-xl rounded-xl bg-white/70 p-4 text-sm">{t.note}</p>}
        </div>
      </section>

      <div className="container-x mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div key={s.t} className="card p-5">
            <p className="text-xs font-semibold" style={{ color: '#B8325A' }}>Step {i + 1}</p>
            <p className="mt-1 text-lg font-semibold">{s.t}</p>
            <p className="mt-1 text-sm text-mute">{s.d}</p>
          </div>
        ))}
      </div>

      <div className="container-x mt-10 grid gap-8 lg:grid-cols-3">
        <div id="request" className="scroll-mt-24 lg:col-span-2">
          <h2 className="mb-4 text-3xl">Your Temu order request</h2>
          {open ? (
            <TulipRequestForm />
          ) : (
            <p className="card p-6 text-mute">Tulip is not taking new requests right now. Please check back later.</p>
          )}
        </div>
        <aside id="track" className="scroll-mt-24 space-y-4">
          <h2 className="text-2xl">Already sent a request?</h2>
          <TulipTrackForm />
          <p className="text-xs text-mute">Your request number starts with TL-, for example TL-1001.</p>
          <p className="text-xs text-mute">
            Tulip is an independent local business on Goshi MV. It is not part of, or endorsed by, Temu.
          </p>
        </aside>
      </div>
    </>
  );
}
