const vercelProd = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
// Always returns a full URL. Adds https:// if the setting was entered without it
// (e.g. "goshi-mv.vercel.app"), so a typo in Vercel settings can't break the build.
function withProtocol(u) {
  const s = String(u || '').trim();
  if (!s) return 'http://localhost:3000';
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

export const SITE_URL = withProtocol(process.env.NEXT_PUBLIC_SITE_URL || vercelProd).replace(/\/+$/, '');

export function mvr(n) {
  const v = Number(n || 0);
  return 'MVR ' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function num(n) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Accepts 7-digit Maldives numbers, with or without +960 / 960.
export function normalizePhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('960')) d = d.slice(3);
  return /^[3-9]\d{6}$/.test(d) ? d : null;
}

export const STATUS = {
  pending: { label: 'Pending', tone: 'bg-white text-ink border-ink' },
  slip_uploaded: { label: 'Slip Uploaded', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  approved: { label: 'Approved', tone: 'bg-lagoon/10 text-lagoon border-lagoon/40' },
  rejected: { label: 'Rejected', tone: 'bg-red-50 text-red-700 border-red-300' },
  out_for_delivery: { label: 'Out for Delivery', tone: 'bg-ink text-white border-ink' },
  delivered: { label: 'Delivered', tone: 'bg-green-50 text-green-800 border-green-300' },
};

export const STATUS_FLOW = ['pending', 'slip_uploaded', 'approved', 'out_for_delivery', 'delivered'];

export const DELIVERY = {
  doorstep: 'Island doorstep',
  boat: 'Boat (Nellaidhoo harbour)',
  nationwide: 'Nationwide',
};

export const VENDOR_TYPE = { shop: 'Shop', cafe: 'Café', rashu: 'Rashu Products' };

export function vendorPath(v) {
  if (!v) return '/';
  if (v.type === 'rashu') return '/rashu';
  return (v.type === 'cafe' ? '/cafes/' : '/shops/') + v.slug;
}

// ----- Opening hours (Maldives time, UTC+5, no daylight saving) -----
export function maldivesMinutes(d = new Date()) {
  return ((d.getUTCHours() + 5) % 24) * 60 + d.getUTCMinutes();
}
function toMin(t) {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
}
export function isVendorOpen(v, d = new Date()) {
  if (!v || !v.opens_at || !v.closes_at) return true;
  const n = maldivesMinutes(d);
  const o = toMin(v.opens_at);
  const c = toMin(v.closes_at);
  return o < c ? n >= o && n < c : n >= o || n < c;
}
export function fmtTime(t) {
  if (!t) return '';
  const [h, m] = String(t).split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m || 0).padStart(2, '0')} ${ap}`;
}
export function hoursLabel(v) {
  if (!v || !v.opens_at || !v.closes_at) return 'Open 24 hours';
  return `${fmtTime(v.opens_at)} – ${fmtTime(v.closes_at)}`;
}

export function formatDate(s) {
  if (!s) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Indian/Maldives',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(s));
}

export function primaryImage(images) {
  if (!images || images.length === 0) return null;
  const sorted = [...images].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || (a.sort_order || 0) - (b.sort_order || 0));
  return sorted[0];
}

export function priceInfo(p) {
  const vars = (p.variants || []).filter((v) => v.is_active !== false);
  if (p.has_variants && vars.length) {
    const prices = vars.map((v) => Number(v.price));
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return { min, max, from: min !== max };
  }
  return { min: Number(p.base_price), max: Number(p.base_price), from: false };
}

export function cleanSearch(q) {
  return String(q || '').replace(/[,()%*\\]/g, ' ').trim().slice(0, 60);
}
