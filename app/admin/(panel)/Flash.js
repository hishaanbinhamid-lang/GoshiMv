'use client';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';

export default function Flash() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const ok = params.get('ok');
  const error = params.get('error');
  if (!ok && !error) return null;
  function close() {
    const sp = new URLSearchParams(params.toString());
    sp.delete('ok');
    sp.delete('error');
    const q = sp.toString();
    router.replace(q ? `${pathname}?${q}` : pathname);
  }
  return (
    <div
      className={`no-print mb-4 flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${
        error ? 'border-red-300 bg-red-50 text-red-800' : 'border-green-300 bg-green-50 text-green-800'
      }`}
    >
      <span>{error || ok}</span>
      <button onClick={close} className="text-lg leading-none" aria-label="Close">×</button>
    </div>
  );
}
