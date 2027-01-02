import Link from 'next/link';
import ListingForm from '@/components/ListingForm';
import { MarketArt } from '@/components/MarketArt';

export const metadata = {
  title: 'Sell an item | Marketplace',
  description: 'List a used, new or handmade item for sale on Goshi MV. Free to list.',
};

export default function SellPage() {
  return (
    <div className="container-x mt-8 grid gap-10 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Link href="/market" className="text-sm text-mute underline">← Marketplace</Link>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#CF6420]">Sell an item</p>
        <h1 className="text-4xl leading-tight md:text-5xl">Turn it into cash</h1>
        <p className="text-mute">Used, new or something you made yourself, anyone can sell on Goshi MV. Our team checks every listing before it goes live.</p>
        <ul className="space-y-2 text-sm">
          <li>✓ Free to list</li>
          <li>✓ Your phone number stays private</li>
          <li>✓ Clear photos sell faster</li>
          <li>✗ No illegal, dangerous or fake items</li>
        </ul>
        <MarketArt className="hidden w-full max-w-sm lg:block" />
      </div>
      <div className="lg:col-span-3">
        <ListingForm />
      </div>
    </div>
  );
}
