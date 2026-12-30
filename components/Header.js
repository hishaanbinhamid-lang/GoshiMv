'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useCart } from './CartProvider';

const NAV = [
  { href: '/shops', label: 'Shops' },
  { href: '/cafes', label: 'Cafés' },
  { href: '/rashu', label: 'Rashu Products' },
  { href: '/delivery', label: 'Goshi Delivery' },
  { href: '/tulip', label: 'Temu Orders' },
  { href: '/giveaway', label: 'Giveaway' },
  { href: '/about', label: 'About Us' },
  { href: '/track', label: 'Track Order' },
];

export function CartIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="4.5" cy="4" r="1.2" fill="currentColor" stroke="none" />
      <path d="M7 4h11a1.6 1.6 0 0 1 0 3.2H10v.8c0 4 2.6 7 6 7s5-3.2 6-6h-6" />
      <circle cx="10" cy="19.5" r="1.5" />
      <circle cx="17" cy="19.5" r="1.5" />
    </svg>
  );
}

export default function Header() {
  const { count, ready } = useCart();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Goshi MV home">
          <img src="/logo-mark.png" alt="" className="h-9 w-9 sm:hidden" />
          <img src="/logo-black.png" alt="Goshi MV" className="hidden h-11 w-auto sm:block" />
          <span className="font-serif text-lg font-semibold sm:hidden">Goshi MV</span>
        </Link>

        <form action="/search" className="hidden flex-1 md:block">
          <input
            name="q"
            defaultValue={pathname === '/search' ? params.get('q') || '' : ''}
            placeholder="Search products, shops, cafés…"
            className="input rounded-full bg-sand"
          />
        </form>

        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-full px-3 py-2 text-sm transition hover:bg-sand ${pathname.startsWith(n.href) ? 'font-semibold' : ''}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <Link href="/cart" className="relative ml-auto rounded-full p-2 hover:bg-sand lg:ml-0" aria-label="Cart">
          <CartIcon className="h-6 w-6" />
          {ready && count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-semibold text-white">
              {count}
            </span>
          )}
        </Link>

        <button className="rounded-full p-2 hover:bg-sand lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      <div className="container-x pb-3 md:hidden">
        <form action="/search">
          <input name="q" placeholder="Search products, shops, cafés…" className="input rounded-full bg-sand" />
        </form>
      </div>

      {open && (
        <nav className="border-t border-line bg-white lg:hidden">
          <div className="container-x flex flex-col py-2">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-3 text-base">
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
