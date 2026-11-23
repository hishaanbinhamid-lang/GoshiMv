// Thin island-wave divider line.
export default function Wave({ className = 'text-ink', flip = false }) {
  return (
    <svg
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className={`block h-6 w-full ${className}`}
      style={flip ? { transform: 'scaleY(-1)' } : undefined}
      aria-hidden="true"
    >
      <path
        d="M0 20 C 100 0, 200 40, 300 20 S 500 0, 600 20 S 800 40, 900 20 S 1100 0, 1200 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.35"
      />
    </svg>
  );
}

export function Palm({ className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <path d="M62 112 C 60 90, 58 70, 64 48" />
      <path d="M64 48 C 50 36, 34 36, 22 44" />
      <path d="M64 48 C 56 30, 44 22, 30 22" />
      <path d="M64 48 C 68 30, 80 20, 96 20" />
      <path d="M64 48 C 80 38, 96 40, 106 50" />
      <path d="M64 48 C 72 52, 80 62, 82 74" />
      <path d="M10 112 C 40 106, 80 106, 112 112" />
    </svg>
  );
}
