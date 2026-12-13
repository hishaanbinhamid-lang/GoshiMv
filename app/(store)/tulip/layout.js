import { Fredoka } from 'next/font/google';

// Tulip's rounded logo font, used only on Tulip pages.
const fredoka = Fredoka({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-tulip', display: 'swap' });

export default function TulipLayout({ children }) {
  return <div className={fredoka.variable}>{children}</div>;
}
