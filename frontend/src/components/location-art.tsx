import type { ReactNode } from "react";

const O = "#120d0b";

function Pixels({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 32 20" shapeRendering="crispEdges" aria-hidden="true" className="size-full [image-rendering:pixelated]">
      {children}
    </svg>
  );
}

function Phone() {
  return (
    <Pixels>
      <rect x="12" y="3" width="12" height="17" fill="#000" opacity="0.35" />
      <rect x="10" y="1" width="12" height="18" fill={O} />
      <rect x="11" y="2" width="10" height="16" fill="#2b2d34" />
      <rect x="12" y="3" width="8" height="13" fill="#e8ece4" />
      <rect x="13" y="5" width="5" height="2" fill="#ffffff" />
      <rect x="14" y="8" width="5" height="2" fill="#9be38f" />
      <rect x="13" y="11" width="4" height="2" fill="#ffffff" />
      <rect x="19" y="3" width="1" height="1" fill="#e0453a" />
      <rect x="12" y="3" width="1" height="4" fill="#ffffff" opacity="0.6" />
      <rect x="14" y="16" width="4" height="1" fill="#6b6e78" />
    </Pixels>
  );
}

function Laptop() {
  return (
    <Pixels>
      <rect x="6" y="1" width="20" height="13" fill={O} />
      <rect x="7" y="2" width="18" height="11" fill="#2b2d34" />
      <rect x="8" y="3" width="16" height="3" fill="#3b2a8a" />
      <rect x="8" y="6" width="16" height="3" fill="#7d4fd8" />
      <rect x="8" y="9" width="16" height="3" fill="#b04a7a" />
      <rect x="10" y="4" width="10" height="6" fill="#f2f2f2" />
      <rect x="10" y="4" width="10" height="1" fill="#cfcfcf" />
      <rect x="10" y="4" width="1" height="1" fill="#ff5f57" />
      <rect x="11" y="4" width="1" height="1" fill="#febc2e" />
      <rect x="12" y="4" width="1" height="1" fill="#28c840" />
      <rect x="11" y="6" width="6" height="1" fill="#9aa3b5" />
      <rect x="11" y="8" width="4" height="1" fill="#c3302a" />
      <rect x="13" y="11" width="6" height="1" fill="#ffffff" opacity="0.55" />
      <rect x="4" y="19" width="25" height="1" fill="#000" opacity="0.35" />
      <rect x="3" y="14" width="26" height="5" fill={O} />
      <rect x="4" y="14" width="24" height="4" fill="#c3c5c9" />
      <rect x="6" y="15" width="20" height="1" fill="#8f9196" />
      <rect x="13" y="17" width="6" height="1" fill="#a5a7ab" />
    </Pixels>
  );
}

function Papers() {
  return (
    <Pixels>
      <rect x="9" y="5" width="18" height="15" fill="#000" opacity="0.35" />
      <rect x="7" y="2" width="17" height="16" fill={O} />
      <rect x="8" y="3" width="15" height="14" fill="#cdbf9c" />
      <rect x="5" y="4" width="17" height="15" fill={O} />
      <rect x="6" y="5" width="15" height="13" fill="#e2d6b8" />
      <rect x="9" y="3" width="17" height="16" fill={O} />
      <rect x="10" y="4" width="15" height="14" fill="#f4eee0" />
      <rect x="12" y="6" width="10" height="1" fill="#8d8577" />
      <rect x="12" y="8" width="8" height="1" fill="#8d8577" />
      <rect x="12" y="10" width="11" height="1" fill="#8d8577" />
      <rect x="12" y="12" width="6" height="1" fill="#8d8577" />
      <rect x="19" y="13" width="4" height="3" fill="#c3302a" />
      <rect x="20" y="14" width="2" height="1" fill="#f4eee0" />
      <rect x="2" y="11" width="7" height="7" fill={O} />
      <rect x="3" y="12" width="5" height="5" fill="#f7e27a" />
      <rect x="4" y="14" width="3" height="1" fill="#4a3d00" />
      <rect x="27" y="1" width="2" height="2" fill="#e8b23a" />
      <rect x="26" y="3" width="2" height="2" fill="#e8b23a" />
      <rect x="25" y="5" width="2" height="2" fill="#e8b23a" />
      <rect x="24" y="7" width="2" height="1" fill="#f2d7a6" />
      <rect x="24" y="8" width="1" height="1" fill="#2b2b30" />
    </Pixels>
  );
}

export const locationArt = { aina_phone: Phone, aina_laptop: Laptop, desk: Papers };
