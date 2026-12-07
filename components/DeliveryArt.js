// Goshi Delivery banner artwork: pick up at a shop → scooter → boat → delivered home.
// Original illustration drawn for Goshi MV. Animations stop for visitors who prefer reduced motion.

const STYLE = `.gd-route { stroke-dasharray: 2 9; animation: gd-dash 1.6s linear infinite; }
    .gd-boat { animation: gd-bob 3.2s ease-in-out infinite; transform-origin: 340px 300px; }
    .gd-ride { animation: gd-bump 0.9s ease-in-out infinite; }
    .gd-pin { animation: gd-pin 2.4s ease-in-out infinite; }
    .gd-pin2 { animation: gd-pin 2.4s ease-in-out 1.2s infinite; }
    .gd-wave { animation: gd-wave 5s ease-in-out infinite; }
    @keyframes gd-dash { to { stroke-dashoffset: -22; } }
    @keyframes gd-bob { 0%,100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-5px) rotate(1.5deg); } }
    @keyframes gd-bump { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
    @keyframes gd-pin { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
    @keyframes gd-wave { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-14px); } }
    @media (prefers-reduced-motion: reduce) { .gd-route, .gd-boat, .gd-ride, .gd-pin, .gd-pin2, .gd-wave { animation: none; } }`;

export default function DeliveryArt({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 560 380" role="img" aria-label="A Goshi Delivery rider picks up a parcel from a shop and it is delivered by boat to a house on another island">
      <style>{STYLE}</style>

      {/* sun & sky */}
      <circle cx="470" cy="78" r="34" fill="#F4B740" opacity="0.9"/>
      <circle cx="470" cy="78" r="48" fill="#F4B740" opacity="0.15"/>
      <path d="M60 70 q14 -18 32 -6 q10 -14 26 -4 q18 0 16 14 h-82 q-6 -6 8 -4z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round"/>
      <path d="M300 46 q10 -12 22 -4 q8 -10 20 -2 q12 0 11 10 h-60 q-4 -5 7 -4z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M210 96 l6 5 l6 -5 M232 84 l5 4 l5 -4" fill="none" stroke="#111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>

      {/* sea */}
      <defs><linearGradient id="gd-sea" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#2E8B8B" stopOpacity="0"/><stop offset="0.12" stopColor="#2E8B8B" stopOpacity="0.16"/><stop offset="0.88" stopColor="#2E8B8B" stopOpacity="0.16"/><stop offset="1" stopColor="#2E8B8B" stopOpacity="0"/></linearGradient></defs>
    <rect x="0" y="300" width="560" height="80" rx="40" fill="url(#gd-sea)"/>
      <g className="gd-wave" fill="none" stroke="#2E8B8B" strokeWidth="1.6" strokeLinecap="round" opacity="0.7">
        <path d="M40 336 q10 -6 20 0 t20 0 t20 0"/>
        <path d="M250 352 q10 -6 20 0 t20 0 t20 0"/>
        <path d="M430 340 q10 -6 20 0 t20 0 t20 0"/>
        <path d="M150 364 q10 -6 20 0 t20 0"/>
      </g>

      {/* left island: the shop */}
      <path d="M6 306 Q 120 238 268 306 Z" fill="#EDE4CF" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
      <rect x="62" y="236" width="84" height="56" rx="3" fill="#fff" stroke="#111" strokeWidth="2"/>
      <path d="M56 222 H152 L146 240 H62 Z" fill="#2E8B8B" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M74 222 L70 240 M92 222 L90 240 M110 222 L110 240 M128 222 L130 240" stroke="#fff" strokeWidth="5"/>
      <path d="M56 222 H152 L146 240 H62 Z" fill="none" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
      <rect x="74" y="254" width="22" height="38" rx="2" fill="#F7F5F0" stroke="#111" strokeWidth="2"/>
      <rect x="106" y="252" width="28" height="18" rx="2" fill="#F7F5F0" stroke="#111" strokeWidth="2"/>
      <circle cx="92" cy="274" r="1.6" fill="#111"/>

      {/* pick-up pin */}
      <g className="gd-pin">
        <path d="M104 206 c-14 0 -22 -10 -22 -20 a22 22 0 0 1 44 0 c0 10 -8 20 -22 20z" fill="#111"/>
        <path d="M104 214 l-8 -12 h16z" fill="#111"/>
        <rect x="95" y="178" width="18" height="14" rx="2" fill="#F4B740"/>
        <path d="M95 184 h18" stroke="#111" strokeWidth="1.4"/>
        <rect x="62" y="140" width="84" height="22" rx="11" fill="#fff" stroke="#111" strokeWidth="1.6"/>
        <text x="104" y="155.5" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="12" fontWeight="600" fill="#111">We pick up</text>
      </g>

      {/* route */}
      <path className="gd-route" d="M152 232 C 178 168, 252 166, 272 244 C 290 222, 318 232, 332 268 M362 266 C 390 196, 440 180, 468 212" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round"/>

      {/* scooter rider with parcel */}
      <g className="gd-ride">
        {/* wheels */}
        <circle cx="188" cy="290" r="11" fill="#fff" stroke="#111" strokeWidth="2.4"/>
        <circle cx="188" cy="290" r="3" fill="#111"/>
        <circle cx="246" cy="290" r="11" fill="#fff" stroke="#111" strokeWidth="2.4"/>
        <circle cx="246" cy="290" r="3" fill="#111"/>
        {/* parcel on the rear carrier */}
        <rect x="166" y="232" width="28" height="24" rx="2" fill="#F4B740" stroke="#111" strokeWidth="2"/>
        <path d="M166 242 H194 M180 232 V242" stroke="#111" strokeWidth="1.6"/>
        {/* scooter body */}
        <path d="M172 284 C170 266 180 258 198 258 H214 C220 258 222 264 222 270 V280 H202 C200 288 194 291 188 290 Z" fill="#2E8B8B" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M186 256 H214" stroke="#111" strokeWidth="5" strokeLinecap="round"/>
        <path d="M220 280 H238" stroke="#111" strokeWidth="3" strokeLinecap="round"/>
        <path d="M236 282 C240 270 242 260 242 250 L248 252 C248 266 246 276 244 290" fill="#2E8B8B" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M236 246 H252" stroke="#111" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="251" cy="256" r="3.4" fill="#F4B740" stroke="#111" strokeWidth="1.6"/>
        {/* rider */}
        <path d="M206 252 L214 228" stroke="#111" strokeWidth="9" strokeLinecap="round"/>
        <path d="M216 234 L240 246" stroke="#111" strokeWidth="4" strokeLinecap="round"/>
        <path d="M207 254 L226 262 L232 278" fill="none" stroke="#111" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="219" cy="214" r="10" fill="#fff" stroke="#111" strokeWidth="2"/>
        <path d="M209 214 a10 10 0 0 1 20 0 v2 h-6 a4 4 0 0 0 -8 0z" fill="#111"/>
      </g>

      {/* boat */}
      <g className="gd-boat">
        <path d="M300 296 H384 L372 316 H312 Z" fill="#fff" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M306 304 H378" stroke="#2E8B8B" strokeWidth="3"/>
        <rect x="318" y="276" width="30" height="20" rx="2" fill="#F7F5F0" stroke="#111" strokeWidth="2"/>
        <rect x="324" y="281" width="9" height="8" rx="1" fill="#2E8B8B"/>
        <rect x="354" y="282" width="16" height="14" rx="1.5" fill="#F4B740" stroke="#111" strokeWidth="1.8"/>
        <path d="M354 288 h16" stroke="#111" strokeWidth="1.3"/>
        <path d="M333 276 V258 L346 264 L333 268" fill="#2E8B8B" stroke="#111" strokeWidth="1.8" strokeLinejoin="round"/>
      </g>

      {/* right island: the home */}
      <path d="M384 308 Q 470 246 560 308 Z" fill="#EDE4CF" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M440 284 V250 L470 226 L500 250 V284" fill="#fff" stroke="#111" strokeWidth="2" strokeLinejoin="round"/>
      <path d="M432 254 L470 222 L508 254" fill="none" stroke="#111" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="462" y="260" width="16" height="24" rx="2" fill="#2E8B8B" stroke="#111" strokeWidth="2"/>
      <rect x="446" y="256" width="10" height="10" fill="#F7F5F0" stroke="#111" strokeWidth="1.6"/>
      <rect x="484" y="256" width="10" height="10" fill="#F7F5F0" stroke="#111" strokeWidth="1.6"/>
      {/* palm */}
      <g fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" transform="translate(-10 0)">
        <path d="M530 290 C 528 270, 526 254, 532 236"/>
        <path d="M532 236 C 522 226, 510 226, 502 232"/>
        <path d="M532 236 C 528 222, 518 216, 508 216"/>
        <path d="M532 236 C 538 222, 548 216, 558 218"/>
      </g>

      {/* deliver pin */}
      <g className="gd-pin2">
        <path d="M470 206 c-14 0 -22 -10 -22 -20 a22 22 0 0 1 44 0 c0 10 -8 20 -22 20z" fill="#2E8B8B" stroke="#111" strokeWidth="2"/>
        <path d="M470 214 l-8 -12 h16z" fill="#2E8B8B"/>
        <path d="M461 186 l6 6 l12 -12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="428" y="140" width="84" height="22" rx="11" fill="#fff" stroke="#111" strokeWidth="1.6"/>
        <text x="470" y="155.5" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="12" fontWeight="600" fill="#111">We deliver</text>
      </g>
    </svg>
  );
}
