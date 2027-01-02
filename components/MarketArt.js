// Illustrations for the Marketplace and Pre-order pages.
export function MarketArt({ className = '' }) {
  return (
    <svg viewBox="0 0 320 250" className={className} role="img" aria-label="A shopping bag with a price tag">
      <style>{`@keyframes mk-swing{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}} .mk-tag{transform-origin:214px 92px;animation:mk-swing 3s ease-in-out infinite}
      @keyframes mk-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}} .mk-star{transform-box:fill-box;transform-origin:center;animation:mk-pop 2.4s ease-in-out infinite}
      @media (prefers-reduced-motion: reduce){.mk-tag,.mk-star{animation:none}}`}</style>
      <ellipse cx="160" cy="230" rx="120" ry="11" fill="#E8772E" opacity="0.14" />
      {/* bag */}
      <path d="M96 100h128l12 124H84z" fill="#E8772E" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      <path d="M124 100v-14a36 36 0 0 1 72 0v14" fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round" />
      <path d="M96 100h128l2 18H94z" fill="#CF6420" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="160" cy="170" r="26" fill="#fff" stroke="#111" strokeWidth="3" />
      <path d="M149 170l8 8 15-17" fill="none" stroke="#2F7D4F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* hanging price tag */}
      <g className="mk-tag">
        <path d="M214 92v20" stroke="#111" strokeWidth="2.5" />
        <path d="M196 112h36l10 14v46h-56v-46z" fill="#F4B740" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="214" cy="124" r="4" fill="#fff" stroke="#111" strokeWidth="2" />
        <text x="214" y="155" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill="#111">MVR</text>
      </g>
      <path className="mk-star" d="M62 70l5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z" fill="#2E8B8B" />
      <path className="mk-star" d="M268 190l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#E0456B" />
    </svg>
  );
}

export function PreorderArt({ className = '' }) {
  return (
    <svg viewBox="0 0 320 250" className={className} role="img" aria-label="A calendar and a parcel on its way">
      <style>{`@keyframes po-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}} .po-box{animation:po-bob 2.6s ease-in-out infinite}
      @keyframes po-dash{to{stroke-dashoffset:-40}} .po-path{animation:po-dash 1.6s linear infinite}
      @media (prefers-reduced-motion: reduce){.po-box,.po-path{animation:none}}`}</style>
      <ellipse cx="160" cy="230" rx="120" ry="11" fill="#2B5FA8" opacity="0.14" />
      {/* calendar */}
      <rect x="40" y="70" width="130" height="130" rx="14" fill="#fff" stroke="#111" strokeWidth="3" />
      <path d="M40 84a14 14 0 0 1 14-14h102a14 14 0 0 1 14 14v22H40z" fill="#2B5FA8" stroke="#111" strokeWidth="3" />
      <path d="M72 60v22M138 60v22" stroke="#111" strokeWidth="6" strokeLinecap="round" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
        <rect key={`${r}${c}`} x={56 + c * 26} y={120 + r * 24} width="16" height="14" rx="3" fill={r === 1 && c === 2 ? '#F4B740' : '#EAF1FA'} stroke={r === 1 && c === 2 ? '#111' : 'none'} strokeWidth="2" />
      )))}
      {/* dashed path */}
      <path className="po-path" d="M176 180c30 0 40-60 80-70" fill="none" stroke="#2B5FA8" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" />
      {/* parcel */}
      <g className="po-box">
        <path d="M230 70l44 18v46l-44 18-44-18V88z" fill="#D9A35F" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
        <path d="M186 88l44 18 44-18M230 106v46" fill="none" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
        <path d="M207 79l44 18v14" fill="none" stroke="#fff" strokeWidth="6" />
      </g>
    </svg>
  );
}
