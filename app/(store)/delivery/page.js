import Wave from '@/components/Wave';
import DeliveryArt from '@/components/DeliveryArt';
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
        <div className="container-x relative grid items-center gap-8 py-10 md:py-14 lg:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">Goshi Delivery</p>
            <h1 className="mt-4 text-4xl leading-tight md:text-6xl">
              We pick up.
              <br />
              <em className="font-normal">We deliver.</em>
            </h1>
            <p className="mt-4 max-w-lg text-mute md:text-lg">
              From a shop, a café or a friend&apos;s house, to your door or another island. No need to trouble a friend or
              relative: tell us where, and Goshi Delivery brings it to you.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#request" className="btn-dark px-6 py-3">Request a delivery</a>
              <a href="#track" className="btn-light px-6 py-3">Track a request</a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <li>✓ Shops, cafés &amp; homes</li>
              <li>✓ Nellaidhoo &amp; other islands</li>
              <li>✓ Pay after delivery</li>
            </ul>
          </div>
          <DeliveryArt className="mx-auto w-full max-w-xl" />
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
        <div id="request" className="scroll-mt-24 lg:col-span-2">
          <h2 className="mb-4 text-3xl">Request a delivery</h2>
          <DeliveryRequestForm />
        </div>
        <aside id="track" className="scroll-mt-24 space-y-4">
          <h2 className="text-2xl">Already sent a request?</h2>
          <DeliveryTrackForm />
          <p className="text-xs text-mute">Your request number starts with GD-, for example GD-1001.</p>
        </aside>
      </div>
    </>
  );
}
