import CheckoutForm from '@/components/CheckoutForm';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <div className="container-x mt-8">
      <h1 className="text-3xl md:text-4xl">Checkout</h1>
      <CheckoutForm fees={s.delivery_fees} storeOpen={s.store?.is_open !== false} minOrder={Number(s.store?.min_order || 0)} />
    </div>
  );
}
