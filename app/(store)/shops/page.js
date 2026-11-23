import VendorList from '@/components/VendorList';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shops' };

export default function ShopsPage() {
  return (
    <VendorList
      type="shop"
      title="Shops"
      intro="Every shop on Nellaidhoo in one place. Mix products from different shops in the same cart. Open 7:00 am – 11:00 pm."
    />
  );
}
