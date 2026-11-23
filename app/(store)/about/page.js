import Wave from '@/components/Wave';

export const metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <>
      <section className="bg-sand">
        <div className="container-x py-14">
          <h1 className="text-4xl md:text-5xl">About Goshi MV</h1>
        </div>
        <Wave />
      </section>
      <div className="container-x mt-10 max-w-2xl space-y-4 text-mute">
        <p>
          Goshi MV is Hdh. Nellaidhoo&apos;s online marketplace. We bring every shop and café on the island together in
          one place, so you can fill one cart from many shops and get it all delivered together.
        </p>
        <p>
          We deliver to your doorstep anywhere on Nellaidhoo, and to boats at the harbour. Our Rashu Products, our
          own range and goods made on the island, can be delivered to any island in the Maldives.
        </p>
        <p>Shops and cafés are open for orders from 7:00 am to 11:00 pm. Rashu Products can be ordered any time.</p>
      </div>
    </>
  );
}
