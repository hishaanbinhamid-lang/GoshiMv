import Link from 'next/link';
import PreorderItemForm from '@/components/PreorderItemForm';
import { PreorderArt } from '@/components/MarketArt';

export const metadata = {
  title: 'Offer a product for pre-order',
  description: 'Shops and individuals can offer products for pre-order on Goshi MV.',
};

export default function PreorderSubmitPage() {
  return (
    <div className="container-x mt-8 grid gap-10 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Link href="/preorder" className="text-sm text-mute underline">← Pre-order</Link>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#2B5FA8]">For sellers & shops</p>
        <h1 className="text-4xl leading-tight md:text-5xl">Take orders before stock arrives</h1>
        <p className="text-mute">
          Bringing in products from Malé or abroad, or making something to order? List it for pre-order and see how many people want it before
          you buy.
        </p>
        <ul className="space-y-2 text-sm">
          <li>✓ Our team approves every item</li>
          <li>✓ Customers pay Goshi MV in full when ordering</li>
          <li>✓ We share the order list with you</li>
        </ul>
        <PreorderArt className="hidden w-full max-w-sm lg:block" />
      </div>
      <div className="lg:col-span-3">
        <PreorderItemForm />
      </div>
    </div>
  );
}
