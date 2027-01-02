// Marketplace + Pre-order: shared labels (safe to use in the browser and on the server).

export const MK_CATEGORIES = [
  { key: 'clothes', label: 'Clothes & shoes', emoji: '👕' },
  { key: 'electronics', label: 'Phones & electronics', emoji: '📱' },
  { key: 'home', label: 'Home & furniture', emoji: '🛋️' },
  { key: 'handmade', label: 'Handmade & crafts', emoji: '🧵' },
  { key: 'food', label: 'Homemade food', emoji: '🍱' },
  { key: 'kids', label: 'Kids & toys', emoji: '🧸' },
  { key: 'sports', label: 'Sports & fishing', emoji: '🎣' },
  { key: 'vehicles', label: 'Bikes & vehicles', emoji: '🛵' },
  { key: 'other', label: 'Other', emoji: '📦' },
];
export const MK_CATEGORY = Object.fromEntries(MK_CATEGORIES.map((c) => [c.key, c]));

export const MK_KINDS = [
  { key: 'used', label: 'Used' },
  { key: 'new', label: 'New' },
  { key: 'handmade', label: 'Handmade' },
];
export const MK_KIND = Object.fromEntries(MK_KINDS.map((c) => [c.key, c.label]));

export const MK_STATUS = {
  pending: { label: 'To approve', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  available: { label: 'For sale', tone: 'bg-green-50 text-green-800 border-green-300' },
  reserved: { label: 'Reserved', tone: 'bg-sky-50 text-sky-800 border-sky-300' },
  sold: { label: 'Sold', tone: 'bg-neutral-100 text-neutral-700 border-neutral-300' },
  rejected: { label: 'Hidden', tone: 'bg-red-50 text-red-700 border-red-300' },
};

export const PO_STATUS = {
  pending: { label: 'To approve', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  open: { label: 'Taking pre-orders', tone: 'bg-green-50 text-green-800 border-green-300' },
  closed: { label: 'Closed', tone: 'bg-neutral-100 text-neutral-700 border-neutral-300' },
  arrived: { label: 'Arrived', tone: 'bg-sky-50 text-sky-800 border-sky-300' },
  rejected: { label: 'Hidden', tone: 'bg-red-50 text-red-700 border-red-300' },
};

export const PO_ORDER_STATUS = {
  checking: { label: 'Checking payment', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  confirmed: { label: 'Paid & confirmed', tone: 'bg-green-50 text-green-800 border-green-300' },
  arrived: { label: 'Arrived', tone: 'bg-sky-50 text-sky-800 border-sky-300' },
  delivered: { label: 'Delivered', tone: 'bg-neutral-100 text-neutral-700 border-neutral-300' },
  cancelled: { label: 'Cancelled', tone: 'bg-red-50 text-red-700 border-red-300' },
};

// Pre-order orders that count towards the limit (not cancelled).
export const PO_ACTIVE = ['checking', 'confirmed', 'arrived', 'delivered'];

export const mkNo = (n) => `MK-${n}`;
export const poNo = (n) => `PO-${n}`;
export const poItemNo = (n) => `PI-${n}`;

// Is a pre-order item still taking orders today (Maldives time)?
export function poIsOpen(item, today = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10)) {
  if (!item || item.status !== 'open') return false;
  if (item.closes_on && item.closes_on < today) return false;
  return true;
}

// "2027-02-20" → "20 Feb 2027" (date only, no time).
export function poDate(d) {
  if (!d) return '';
  const [y, mo, da] = String(d).slice(0, 10).split('-').map(Number);
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${da} ${M[mo - 1]} ${y}`;
}
