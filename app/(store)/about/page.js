import Link from 'next/link';
import Wave, { Palm } from '@/components/Wave';

export const metadata = {
  title: 'About Us',
  description:
    'Goshi MV brings the shops, cafés and home-based businesses of Hdh. Nellaidhoo together on one online platform, with Rashu Products delivered across the Maldives.',
};

const HIGHLIGHTS = [
  { title: 'Shops & Cafés', text: 'Local shops and cafés of Nellaidhoo, together in one cart.', href: '/shops' },
  { title: 'Doorstep & Boat Delivery', text: 'Delivered to your doorstep or boat at an affordable charge.', href: '/track' },
  { title: 'Rashu Products', text: 'Homemade creations from local entrepreneurs, delivered across the Maldives.', href: '/rashu' },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-sand">
        <Palm className="pointer-events-none absolute -right-6 bottom-0 h-64 w-64 text-ink/10 md:h-80 md:w-80" />
        <div className="container-x relative py-14 md:py-20">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-mute">About Us</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight md:text-5xl">
            Making Shopping Easier,
            <br />
            <em className="font-normal">Bringing Everything Closer!</em>
          </h1>
        </div>
        <Wave />
      </section>

      <article className="container-x mt-12 max-w-3xl space-y-6 text-base leading-8 text-ink/80">
        <p className="text-lg leading-8 text-ink">
          Welcome to <strong>Goshi MV</strong>, your convenient online shopping destination, proudly based in Hdh. Nellaidhoo,
          Maldives. We are here to make shopping easier, faster and more accessible by bringing local shops, cafés and
          home-based businesses together on one online platform.
        </p>
        <p>
          Through Goshi MV, customers can explore a variety of products and services offered by different shops and cafés,
          all from the comfort of their homes. Simply browse your favourite items, add them to your cart, upload your
          payment slip and have your purchases delivered right to your doorstep or boat at an affordable delivery charge.
        </p>
        <p>
          We also take pride in supporting local creativity and entrepreneurship through our{' '}
          <Link href="/rashu" className="font-medium text-ink underline underline-offset-4">Rashu Products</Link> page. This
          dedicated space allows individuals and small-scale entrepreneurs who make products at home to showcase and sell
          their creations. While Goshi MV is based in Hdh. Nellaidhoo, Rashu Products opens opportunities for customers from
          anywhere in the Maldives to discover and purchase homemade products, with delivery charges calculated according
          to the applicable freight costs.
        </p>
        <blockquote className="border-l-2 border-ink pl-5 font-serif text-xl leading-8 text-ink">
          At Goshi MV, our aim is simple: to make shopping convenient while supporting local businesses, encouraging
          home-based entrepreneurs and connecting sellers with customers beyond their own islands.
        </blockquote>
        <p>
          Whether you are shopping for everyday essentials, enjoying your favourite café treats or discovering unique
          homemade creations, Goshi MV brings everything closer to you.
        </p>
      </article>

      <section className="container-x mt-12 grid max-w-5xl gap-4 md:grid-cols-3">
        {HIGHLIGHTS.map((h) => (
          <Link key={h.title} href={h.href} className="group card p-6 transition hover:bg-ink hover:text-white">
            <h2 className="text-xl">{h.title}</h2>
            <p className="mt-2 text-sm text-mute group-hover:text-white/70">{h.text}</p>
          </Link>
        ))}
      </section>

      <section className="container-x mt-14">
        <div className="rounded-2xl bg-ink px-6 py-12 text-center text-white">
          <img src="/logo-white.png" alt="Goshi MV" className="mx-auto h-20 w-auto" />
          <p className="mt-6 font-serif text-2xl md:text-3xl">Goshi MV – Shop Conveniently, Support Locally!</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/shops" className="btn bg-white text-ink hover:bg-sand">Start shopping</Link>
            <Link href="/contact" className="btn border border-white/40 text-white hover:bg-white/10">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
