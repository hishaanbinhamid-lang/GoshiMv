'use client';

import { useEffect, useState } from 'react';

const ICONS = {
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
  link: <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />,
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export default function ShareProduct({ url: initialUrl, title, price }) {
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [url, setUrl] = useState(initialUrl);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    // Always share the address the visitor is actually on (e.g. goshimv.com).
    try {
      const path = new URL(initialUrl).pathname;
      setUrl(window.location.origin + path);
    } catch {}
  }, [initialUrl]);

  const message = `${title}${price ? ` – ${price}` : ''} on Goshi MV`;
  const enc = encodeURIComponent;
  const links = [
    { name: 'WhatsApp', href: `https://wa.me/?text=${enc(`${message}\n${url}`)}` },
    { name: 'Viber', href: `viber://forward?text=${enc(`${message}\n${url}`)}` },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { name: 'Telegram', href: `https://t.me/share/url?url=${enc(url)}&text=${enc(message)}` },
    { name: 'X', href: `https://x.com/intent/post?url=${enc(url)}&text=${enc(message)}` },
  ];

  async function nativeShare() {
    try {
      await navigator.share({ title, text: message, url });
    } catch {
      // Person closed the share sheet: nothing to do.
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="mt-8 border-t border-line pt-6">
      <h2 className="text-lg">Share this product</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {canNativeShare && (
          <button type="button" onClick={nativeShare} className="btn-dark">
            <Icon name="share" /> Share
          </button>
        )}
        {links.map((l) => (
          <a
            key={l.name}
            href={l.href}
            target={l.href.startsWith('http') ? '_blank' : undefined}
            rel="noopener noreferrer"
            className="btn-light"
          >
            {l.name}
          </a>
        ))}
        <button type="button" onClick={copy} className="btn-light">
          <Icon name="link" /> {copied ? 'Link copied ✓' : 'Copy link'}
        </button>
      </div>
      <p className="mt-2 text-xs text-mute">For Instagram or TikTok, use Share or Copy link and paste it into your story or bio.</p>
    </div>
  );
}
