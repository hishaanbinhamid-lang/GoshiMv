'use client';

import Link from 'next/link';
import { hoursLabel, isVendorOpen, vendorPath } from '@/lib/utils';

export default function VendorCard({ vendor }) {
  const open = isVendorOpen(vendor);
  return (
    <Link href={vendorPath(vendor)} className="group card overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative h-32 overflow-hidden bg-sand">
        {vendor.cover_url && (
          <img src={vendor.cover_url} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0" />
        )}
        <span className={`badge absolute right-2 top-2 ${open ? 'border-ink bg-white' : 'border-white bg-ink text-white'}`}>
          {open ? 'Open' : 'Closed'}
        </span>
      </div>
      <div className="flex items-center gap-3 p-4">
        {vendor.logo_url ? (
          <img src={vendor.logo_url} alt="" className="-mt-10 h-14 w-14 rounded-full border-4 border-white object-cover shadow" />
        ) : (
          <div className="-mt-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-ink font-serif text-xl text-white shadow">
            {vendor.name[0]}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-lg">{vendor.name}</h3>
          <p className="text-xs text-mute">{hoursLabel(vendor)}</p>
        </div>
      </div>
      {vendor.description && <p className="line-clamp-2 px-4 pb-4 text-sm text-mute">{vendor.description}</p>}
    </Link>
  );
}
