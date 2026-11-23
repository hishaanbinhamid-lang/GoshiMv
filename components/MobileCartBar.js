'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from './CartProvider';
import { mvr } from '@/lib/utils';

export default function MobileCartBar() {
  const { count, subtotal, ready } = useCart();
  const pathname = usePathname();
  if (!ready || count === 0 || pathname === '/cart' || pathname === '/checkout' || pathname.startsWith('/order')) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 md:hidden">
      <Link href="/cart" className="flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-white shadow-2xl">
        <span className="text-sm">{count} item{count > 1 ? 's' : ''} · {mvr(subtotal)}</span>
        <span className="text-sm font-semibold">View cart →</span>
      </Link>
    </div>
  );
}
