import Wave, { Palm } from '@/components/Wave';
import DeliveryRequestForm from '@/components/DeliveryRequestForm';
import DeliveryTrackForm from '@/components/DeliveryTrackForm';

export const metadata = {
  title: 'Goshi Delivery',
  description:
    'Need something picked up and delivered? Goshi Delivery collects your item from a shop or house and delivers it to any address or island in the Maldives.',
};

const STEPS = [
  { t: 'Tell us', d: 'Where to pick up, where to deliver and what the item is.' },
  { t: 'We confirm', d: 'We check your request and send you the delivery charge.' },
  { t: 'We deliver', d: 'We collect the item and deliver it to the receiver.' },
  { t: 'You pay', d: 'Pay after delivery, by bank transfer or cash.' },
];

export default function GoshiDeliveryPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-sand">
        <Palm className="pointer-events-none absolute -right-6 bottom-0 h-64 w-64 text-ink/10 md:h-80 md:w-80" />
        <div className="container-x relative py-14 md:py-20">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Goshi Delivery</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight md:text-5xl">
            We pick it up.
            <br />
            <em className="font-normal">We drop it off.</em>
          </h1>
          <p className="mt-4 max-w-xl text-mute">
            No need to ask a friend or relative. Goshi Delivery collects your item from a shop or a house and delivers it anywhere
            on Nellaidhoo or to another island.
          </p>
        </div>
        <Wave />
      </section>

      <div className="container-x mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div key={s.t} className="card p-5">
            <p className="text-xs font-semibold text-mute">Step {i + 1}</p>
            <p className="mt-1 text-lg font-semibold">{s.t}</p>
            <p className="mt-1 text-sm text-mute">{s.d}</p>
          </div>
        ))}
      </div>

      <div className="container-x mt-10 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-4 text-3xl">Request a delivery</h2>
          <DeliveryRequestForm />
        </div>
        <aside className="space-y-4">
          <h2 className="text-2xl">Already sent a request?</h2>
          <DeliveryTrackForm />
          <p className="text-xs text-mute">Your request number starts with GD-, for example GD-1001.</p>
        </aside>
      </div>
    </>
  );
}
