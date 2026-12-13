// Shared labels for Tulip, the Temu ordering partner (safe on server and browser).

export const TL_STATUS = {
  requested: { label: 'Requested', tone: 'bg-white text-ink border-ink', customer: 'We received your request and are checking the prices' },
  quoted: { label: 'Price sent', tone: 'bg-amber-50 text-amber-800 border-amber-300', customer: 'Price ready. Please pay to confirm your order' },
  slip_uploaded: { label: 'Slip uploaded', tone: 'bg-amber-50 text-amber-800 border-amber-300', customer: 'Receipt received, we are checking your payment' },
  paid: { label: 'Paid', tone: 'bg-lagoon/10 text-lagoon border-lagoon/40', customer: 'Payment confirmed. We will place your order on Temu' },
  ordered: { label: 'Ordered on Temu', tone: 'bg-lagoon/10 text-lagoon border-lagoon/40', customer: 'Ordered on Temu. Waiting for it to arrive' },
  arrived: { label: 'Arrived', tone: 'bg-ink text-white border-ink', customer: 'Your items have arrived. We will deliver them soon' },
  delivered: { label: 'Delivered', tone: 'bg-green-50 text-green-800 border-green-300', customer: 'Delivered. Thank you!' },
  cancelled: { label: 'Cancelled', tone: 'bg-red-50 text-red-700 border-red-300', customer: 'Cancelled' },
};

// Steps shown to the customer (slip_uploaded counts as part of paying).
export const TL_FLOW = ['requested', 'quoted', 'paid', 'ordered', 'arrived', 'delivered'];
export const TL_FLOW_LABEL = { requested: 'Request sent', quoted: 'Price sent', paid: 'Paid', ordered: 'Ordered on Temu', arrived: 'Arrived', delivered: 'Delivered' };

export function flowIndex(status) {
  if (status === 'slip_uploaded') return 1;
  return TL_FLOW.indexOf(status);
}

export const MAX_ITEMS = 20;
