const stroke = { stroke: "#1d1b19", strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Phone() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" className="size-full">
      <ellipse cx="80" cy="100" rx="40" ry="5" fill="#000" opacity="0.35" />
      <g transform="rotate(-8 80 55)">
        <rect x="56" y="8" width="50" height="92" rx="9" fill="#2b2e35" {...stroke} />
        <rect x="60" y="16" width="42" height="74" rx="3" fill="#e7f6dd" />
        <rect x="64" y="22" width="26" height="8" rx="3" fill="#fff" />
        <rect x="72" y="34" width="26" height="8" rx="3" fill="#cfe9bd" />
        <rect x="64" y="46" width="30" height="8" rx="3" fill="#fff" />
        <rect x="64" y="58" width="20" height="8" rx="3" fill="#fff" />
        <rect x="76" y="70" width="22" height="8" rx="3" fill="#c3302a" />
        <circle cx="81" cy="94" r="2" fill="#555b66" />
      </g>
    </svg>
  );
}

function Laptop() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" className="size-full">
      <ellipse cx="80" cy="100" rx="62" ry="5" fill="#000" opacity="0.35" />
      <rect x="32" y="16" width="96" height="64" rx="5" fill="#2b2e35" {...stroke} />
      <rect x="38" y="22" width="84" height="52" rx="2" fill="#f2efe6" />
      <rect x="38" y="22" width="84" height="8" fill="#d9d3c4" />
      <rect x="44" y="35" width="44" height="5" rx="2" fill="#1d1b19" opacity="0.7" />
      <rect x="44" y="45" width="66" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
      <rect x="44" y="52" width="58" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
      <rect x="44" y="62" width="24" height="7" rx="2" fill="#c3302a" />
      <path d="M18 82h124l-8 12H26z" fill="#3a3e46" {...stroke} />
      <rect x="68" y="84" width="24" height="3" rx="1.5" fill="#1d1b19" opacity="0.6" />
    </svg>
  );
}

function Desk() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" className="size-full">
      <ellipse cx="80" cy="100" rx="60" ry="5" fill="#000" opacity="0.35" />
      <g transform="rotate(5 80 60)">
        <rect x="34" y="26" width="86" height="66" rx="2" fill="#c9b27e" {...stroke} />
      </g>
      <g transform="rotate(-4 80 60)">
        <rect x="40" y="18" width="80" height="74" rx="1" fill="#f7f2e7" {...stroke} />
        <rect x="48" y="28" width="40" height="5" rx="2" fill="#1d1b19" opacity="0.75" />
        <rect x="48" y="40" width="62" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
        <rect x="48" y="47" width="58" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
        <rect x="48" y="54" width="62" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
        <rect x="48" y="61" width="44" height="3" rx="1.5" fill="#1d1b19" opacity="0.35" />
        <path d="M86 72l22 0" stroke="#2c5d8a" strokeWidth="2" strokeLinecap="round" />
        <path d="M90 76c4-6 8 4 12-2" stroke="#2c5d8a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
      <rect x="110" y="12" width="7" height="44" rx="1.5" fill="#e0b84a" transform="rotate(28 113 34)" {...stroke} />
    </svg>
  );
}

export const locationArt = { aina_phone: Phone, aina_laptop: Laptop, desk: Desk };
