// Tulip logo: a tulip whose petals form a shopping bag. Original mark drawn for Tulip.
// variant: "color" (default) | "white" (for dark backgrounds)

export function TulipMark({ className = '', variant = 'color', title }) {
  const c =
    variant === 'white'
      ? { petal: '#ffffff', inner: '#FBD0DB', handle: '#ffffff', leaf: '#ffffff' }
      : { petal: '#E0456B', inner: '#F7839F', handle: '#5B2245', leaf: '#2F8F5B' };
  return (
    <svg viewBox="0 0 200 210" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d="M78 66 C78 26, 122 26, 122 66" fill="none" stroke={c.handle} strokeWidth="9" strokeLinecap="round" />
      <path d="M100 160 C100 176, 100 188, 100 202" fill="none" stroke={c.leaf} strokeWidth="8" strokeLinecap="round" />
      <path d="M100 190 C 78 190, 62 176, 58 158 C 80 160, 96 172, 100 190 Z" fill={c.leaf} />
      <path d="M46 62 L74 88 L100 54 L126 88 L154 62 C156 122, 134 160, 100 160 C66 160, 44 122, 46 62 Z" fill={c.petal} stroke={c.petal} strokeWidth="8" strokeLinejoin="round" />
      <path d="M100 54 C 84 92, 84 128, 100 160 C 116 128, 116 92, 100 54 Z" fill={c.inner} />
    </svg>
  );
}

// Mark + "tulip" wordmark. The wordmark uses the Fredoka font loaded by app/(store)/tulip/layout.js.
export default function TulipLogo({ className = '', size = 'text-4xl', variant = 'color' }) {
  return (
    <span className={`inline-flex items-center gap-[0.15em] ${size} ${className}`} aria-label="Tulip">
      <TulipMark className="h-[1.15em] w-[1.1em]" variant={variant} />
      <span className="font-semibold leading-none tracking-tight" style={{ fontFamily: 'var(--font-tulip), system-ui, sans-serif', color: variant === 'white' ? '#fff' : '#5B2245' }} aria-hidden="true">
        tulip
      </span>
    </span>
  );
}
