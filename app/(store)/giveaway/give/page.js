import Link from 'next/link';
import GiveawayForm from '@/components/GiveawayForm';
import GiveawayArt from '@/components/GiveawayArt';

export const metadata = {
  title: 'Give an item | Giveaway',
  description: 'Give away clothes, toys, books and other things you no longer need, for free, to people on Hdh. Nellaidhoo.',
};

export default function GiveItemPage() {
  return (
    <div className="container-x mt-8 grid gap-10 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Link href="/giveaway" className="text-sm text-mute underline">← Giveaway</Link>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#2F7D4F]">Give an item</p>
        <h1 className="text-4xl leading-tight md:text-5xl">Someone will love it again</h1>
        <p className="text-mute">
          Tell us about the item and add a few photos. Our team checks every item before it goes on the Giveaway page. Giving is
          always free.
        </p>
        <ul className="space-y-2 text-sm">
          <li>✓ Clean and in usable condition</li>
          <li>✓ Clothes washed, toys complete and safe</li>
          <li>✓ No food, medicine or anything dangerous</li>
        </ul>
        <GiveawayArt className="hidden w-full max-w-sm lg:block" />
      </div>
      <div className="lg:col-span-3">
        <GiveawayForm />
      </div>
    </div>
  );
}
