// Giveaway: shared labels (safe to use in the browser and on the server).

export const GW_CATEGORIES = [
  { key: 'clothes', label: 'Clothes', emoji: '👕' },
  { key: 'toys', label: 'Toys', emoji: '🧸' },
  { key: 'books', label: 'Books & school', emoji: '📚' },
  { key: 'baby', label: 'Baby & kids', emoji: '🍼' },
  { key: 'household', label: 'Household', emoji: '🏠' },
  { key: 'electronics', label: 'Electronics', emoji: '🔌' },
  { key: 'other', label: 'Other', emoji: '🎁' },
];
export const GW_CATEGORY = Object.fromEntries(GW_CATEGORIES.map((c) => [c.key, c]));

export const GW_CONDITIONS = [
  { key: 'like_new', label: 'Like new' },
  { key: 'good', label: 'Good' },
  { key: 'used', label: 'Used, still works' },
];
export const GW_CONDITION = Object.fromEntries(GW_CONDITIONS.map((c) => [c.key, c.label]));

export const GW_STATUS = {
  pending: { label: 'To approve', tone: 'bg-amber-50 text-amber-800 border-amber-300' },
  available: { label: 'Available', tone: 'bg-green-50 text-green-800 border-green-300' },
  reserved: { label: 'Reserved', tone: 'bg-sky-50 text-sky-800 border-sky-300' },
  given: { label: 'Given away', tone: 'bg-neutral-100 text-neutral-700 border-neutral-300' },
  rejected: { label: 'Hidden', tone: 'bg-red-50 text-red-700 border-red-300' },
};

export const gwNo = (n) => `GA-${n}`;
