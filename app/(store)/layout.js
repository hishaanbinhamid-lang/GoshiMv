import { Suspense } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MobileCartBar from '@/components/MobileCartBar';
import { getSettings } from '@/lib/settings';

export default async function StoreLayout({ children }) {
  const settings = await getSettings();
  return (
    <>
      <Suspense fallback={<div className="h-16 border-b border-line" />}>
        <Header />
      </Suspense>
      {settings.store?.is_open === false && (
        <div className="bg-ink py-2 text-center text-sm text-white">
          Goshi MV is not taking orders right now. You can still browse.
        </div>
      )}
      <main className="min-h-[60vh]">{children}</main>
      <Footer store={settings.store} />
      <MobileCartBar />
    </>
  );
}
