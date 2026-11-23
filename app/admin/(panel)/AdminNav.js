'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminNav({ items }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
      {items.map((i) => {
        const active = i.href === '/admin' ? pathname === '/admin' : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition ${
              active ? 'bg-ink text-white' : 'hover:bg-sand'
            }`}
          >
            {i.label}
            {i.count > 0 && (
              <span className={`rounded-full px-2 text-[11px] font-semibold ${active ? 'bg-white text-ink' : 'bg-ink text-white'}`}>{i.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
