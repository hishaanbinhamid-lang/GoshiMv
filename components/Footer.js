import Link from 'next/link';
import Wave from './Wave';

export default function Footer({ store }) {
  const s = store || {};
  return (
    <footer className="mt-20 bg-ink text-white">
      <Wave className="text-white" flip />
      <div className="container-x grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <img src="/logo-white.png" alt="Goshi MV" className="h-20 w-auto" />
          <p className="mt-4 max-w-sm text-sm text-white/70">
            Every shop and café on Hdh. Nellaidhoo in one cart. Delivered to your doorstep or boat, and Rashu Products
            delivered nationwide.
          </p>
        </div>
        <div>
          <h4 className="font-serif text-lg">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li><Link href="/shops" className="hover:text-white">Shops</Link></li>
            <li><Link href="/cafes" className="hover:text-white">Cafés</Link></li>
            <li><Link href="/rashu" className="hover:text-white">Rashu Products</Link></li>
            <li><Link href="/delivery" className="hover:text-white">Goshi Delivery</Link></li>
            <li><Link href="/tulip" className="hover:text-white">Temu Orders by Tulip</Link></li>
            <li><Link href="/giveaway" className="hover:text-white">Giveaway (free items)</Link></li>
            <li><Link href="/market" className="hover:text-white">Marketplace (sell your items)</Link></li>
            <li><Link href="/preorder" className="hover:text-white">Pre-order</Link></li>
            <li><Link href="/support" className="hover:text-white">Support Goshi MV</Link></li>
            <li><Link href="/track" className="hover:text-white">Track your order</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-serif text-lg">Contact</h4>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>{s.address || 'Hdh. Nellaidhoo, Maldives'}</li>
            {s.phone && <li><a href={`tel:${s.phone}`} className="hover:text-white">Call {s.phone}</a></li>}
            {s.whatsapp && (
              <li><a href={`https://wa.me/960${String(s.whatsapp).replace(/\D/g, '').slice(-7)}`} className="hover:text-white">WhatsApp</a></li>
            )}
            {s.viber && (
              <li><a href={`viber://chat?number=%2B960${String(s.viber).replace(/\D/g, '').slice(-7)}`} className="hover:text-white">Viber</a></li>
            )}
            <li>Shops &amp; cafés: 7:00 am – 11:00 pm</li>
            <li>Rashu Products: 24 hours</li>
            <li><Link href="/about" className="hover:text-white">About Us</Link> · <Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-white/50 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} Goshi MV · goshimv.com</span>
          <Link href="/admin" className="hover:text-white">Staff login</Link>
        </div>
      </div>
    </footer>
  );
}
