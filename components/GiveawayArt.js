// Illustration for the Giveaway page: an open box of pre-loved things, with hearts floating up.
export default function GiveawayArt({ className = '' }) {
  return (
    <svg viewBox="0 0 320 250" className={className} role="img" aria-label="A box of pre-loved clothes, toys and books">
      <style>{`
        @keyframes gw-float { 0%{transform:translateY(0);opacity:0} 20%{opacity:1} 100%{transform:translateY(-46px);opacity:0} }
        @keyframes gw-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        .gw-h1{animation:gw-float 3.2s ease-out infinite}
        .gw-h2{animation:gw-float 3.2s ease-out 1.1s infinite}
        .gw-h3{animation:gw-float 3.2s ease-out 2.2s infinite}
        .gw-bob{animation:gw-bob 3s ease-in-out infinite}
        @media (prefers-reduced-motion: reduce){.gw-h1,.gw-h2,.gw-h3,.gw-bob{animation:none}}
      `}</style>
      {/* ground */}
      <ellipse cx="160" cy="228" rx="128" ry="12" fill="#2F7D4F" opacity="0.12" />
      {/* hearts */}
      <g fill="#E0456B">
        <path className="gw-h1" d="M92 70c-4-6-13-3-12 4 1 5 12 12 12 12s11-7 12-12c1-7-8-10-12-4z" />
        <path className="gw-h2" d="M232 58c-3-5-10-2-9 3 1 4 9 9 9 9s8-5 9-9c1-5-6-8-9-3z" opacity="0.8" />
        <path className="gw-h3" d="M164 40c-3-5-10-2-9 3 1 4 9 9 9 9s8-5 9-9c1-5-6-8-9-3z" fill="#F4B740" />
      </g>

      <g className="gw-bob">
        {/* book */}
        <g transform="rotate(-8 110 120)">
          <rect x="86" y="96" width="58" height="42" rx="3" fill="#2E8B8B" stroke="#111" strokeWidth="2.5" />
          <rect x="92" y="102" width="46" height="8" rx="1" fill="#fff" opacity="0.6" />
          <path d="M86 132h58" stroke="#fff" strokeWidth="3" />
        </g>
        {/* teddy (a generic bear) */}
        <g stroke="#111" strokeWidth="2.5">
          <circle cx="176" cy="86" r="9" fill="#C98B4E" />
          <circle cx="210" cy="86" r="9" fill="#C98B4E" />
          <circle cx="193" cy="104" r="22" fill="#D89A5B" />
          <ellipse cx="193" cy="112" rx="9" ry="7" fill="#F2D3A8" />
        </g>
        <circle cx="185" cy="100" r="2.5" fill="#111" />
        <circle cx="201" cy="100" r="2.5" fill="#111" />
        <circle cx="193" cy="110" r="2.5" fill="#111" />
        {/* ball */}
        <circle cx="240" cy="118" r="16" fill="#F4B740" stroke="#111" strokeWidth="2.5" />
        <path d="M226 112c9 4 19 4 28 0M240 102v32" stroke="#111" strokeWidth="2" fill="none" />
        {/* folded t-shirt */}
        <path d="M120 118l18-10h20c0 6 6 9 12 9s12-3 12-9h20l18 10-8 16-12-5v18h-60v-18l-12 5z" fill="#fff" stroke="#111" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M150 108c2 5 6 7 12 7" fill="none" stroke="#111" strokeWidth="2" />
      </g>

      {/* box */}
      <path d="M70 136h180l-10 90H80z" fill="#D9A35F" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      <path d="M70 136l-28-26 18-8 30 34zM250 136l28-26-18-8-30 34z" fill="#E8BA7A" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      <path d="M78 160h164" stroke="#111" strokeWidth="2" opacity="0.25" />
      {/* label */}
      <rect x="122" y="172" width="76" height="32" rx="6" fill="#fff" stroke="#111" strokeWidth="2.5" />
      <text x="160" y="194" textAnchor="middle" fontFamily="Georgia, serif" fontSize="17" fontWeight="700" fill="#2F7D4F">FREE</text>
    </svg>
  );
}
