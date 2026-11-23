import Link from 'next/link';

export default function Pagination({ page, pages, basePath, params = {} }) {
  if (!pages || pages <= 1) return null;
  const href = (p) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && k !== 'page') sp.set(k, v);
    });
    sp.set('page', String(p));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} className="btn-light">← Previous</Link>}
      <span className="px-3 text-sm text-mute">Page {page} of {pages}</span>
      {page < pages && <Link href={href(page + 1)} className="btn-light">Next →</Link>}
    </div>
  );
}
