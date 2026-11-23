import { getVendors } from '@/lib/catalog';
import VendorCard from './VendorCard';
import Wave from './Wave';

export default async function VendorList({ type, title, intro }) {
  const vendors = await getVendors(type);
  return (
    <>
      <section className="bg-sand">
        <div className="container-x py-12">
          <h1 className="text-4xl md:text-5xl">{title}</h1>
          <p className="mt-3 max-w-xl text-mute">{intro}</p>
        </div>
        <Wave />
      </section>
      <section className="container-x mt-10">
        {vendors.length === 0 ? (
          <p className="text-mute">Nothing here yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
