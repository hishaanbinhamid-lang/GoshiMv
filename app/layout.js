import { Playfair_Display, Inter } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import { SITE_URL } from '@/lib/utils';

const serif = Playfair_Display({ subsets: ['latin'], variable: '--font-serif', display: 'swap' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Goshi MV — Shop Nellaidhoo online', template: '%s · Goshi MV' },
  description:
    'Order from every shop and café in Hdh. Nellaidhoo in one cart. Doorstep and boat delivery on the island, Rashu Products delivered nationwide.',
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
  openGraph: { title: 'Goshi MV', description: 'Shop Nellaidhoo online', images: ['/logo-black.png'] },
};

export const viewport = { themeColor: '#111111' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
