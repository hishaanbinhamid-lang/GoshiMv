import CartView from '@/components/CartView';

export const metadata = { title: 'Your cart' };

export default function CartPage() {
  return (
    <div className="container-x mt-8">
      <h1 className="text-3xl md:text-4xl">Your cart</h1>
      <CartView />
    </div>
  );
}
