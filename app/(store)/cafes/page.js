import VendorList from '@/components/VendorList';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cafés' };

export default function CafesPage() {
  return (
    <VendorList
      type="cafe"
      title="Cafés"
      intro="Meals, short eats, coffee and fresh juice from Nellaidhoo's cafés, delivered hot to your door or boat."
    />
  );
}
