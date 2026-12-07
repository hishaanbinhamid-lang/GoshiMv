// Shared labels for Goshi Delivery (safe to use on both server and browser).

export const GD_STATUS = {
  requested: { label: 'Requested', tone: 'bg-white text-ink border-ink', customer: 'We received your request and are checking it' },
  accepted: { label: 'Accepted', tone: 'bg-lagoon/10 text-lagoon border-lagoon/40', customer: 'Accepted. We will collect your item soon' },
  picked_up: { label: 'Picked up', tone: 'bg-amber-50 text-amber-800 border-amber-300', customer: 'Your item has been collected and is on the way' },
  delivered: { label: 'Delivered', tone: 'bg-ink text-white border-ink', customer: 'Delivered. Please pay the delivery charge' },
  completed: { label: 'Completed', tone: 'bg-green-50 text-green-800 border-green-300', customer: 'Delivered and paid. Thank you!' },
  cancelled: { label: 'Cancelled', tone: 'bg-red-50 text-red-700 border-red-300', customer: 'Cancelled' },
};

export const GD_FLOW = ['requested', 'accepted', 'picked_up', 'delivered', 'completed'];

export const GD_PAYMENT = {
  unpaid: 'Not paid',
  slip_uploaded: 'Slip uploaded, checking',
  paid: 'Paid',
};

export const ITEM_SIZES = {
  small: 'Small (fits in a bag)',
  medium: 'Medium (a box)',
  large: 'Large (needs two hands)',
  xl: 'Very large / heavy',
};

export const ISLAND_SUGGESTIONS = ['Hdh. Nellaidhoo', 'Hdh. Kulhudhuffushi', "Male'", 'Hulhumalé'];
