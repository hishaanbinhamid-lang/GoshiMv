import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Contact' };

export default async function ContactPage() {
  const { store = {} } = await getSettings();
  const digits = (s) => String(s || '').replace(/\D/g, '').slice(-7);
  return (
    <div className="container-x mt-10 max-w-xl">
      <h1 className="text-4xl">Contact us</h1>
      <div className="card mt-6 space-y-3 p-6 text-sm">
        <p><strong>Address:</strong> {store.address || 'Hdh. Nellaidhoo, Maldives'}</p>
        {store.phone && <p><strong>Phone:</strong> <a className="underline" href={`tel:${store.phone}`}>{store.phone}</a></p>}
        {store.whatsapp && <p><strong>WhatsApp:</strong> <a className="underline" href={`https://wa.me/960${digits(store.whatsapp)}`}>{store.whatsapp}</a></p>}
        {store.viber && <p><strong>Viber:</strong> <a className="underline" href={`viber://chat?number=%2B960${digits(store.viber)}`}>{store.viber}</a></p>}
        <p><strong>Website:</strong> goshimv.com</p>
        <p><strong>Hours:</strong> Shops &amp; cafés 7:00 am – 11:00 pm · Rashu Products 24 hours</p>
      </div>
    </div>
  );
}
