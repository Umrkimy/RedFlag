import { cn } from "@/lib/cn";

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Building = { x: number; w: number; h: number; windows: { x: number; y: number; blink: number | null }[] };

function skyline(seed: number, base: number, minH: number, maxH: number, litChance: number): Building[] {
  const random = seeded(seed);
  const buildings: Building[] = [];
  let x = -4;
  while (x < 324) {
    const w = 12 + Math.floor(random() * 18);
    const h = minH + Math.floor(random() * (maxH - minH));
    const windows: Building["windows"] = [];
    for (let wy = base - h + 4; wy < base - 4; wy += 5) {
      for (let wx = x + 3; wx < x + w - 3; wx += 4) {
        if (random() < litChance) windows.push({ x: wx, y: wy, blink: random() < 0.18 ? Math.round(random() * 9000) : null });
      }
    }
    buildings.push({ x, w, h, windows });
    x += w + Math.floor(random() * 3);
  }
  return buildings;
}

const far = skyline(7, 128, 34, 78, 0.12);
const near = skyline(23, 132, 18, 52, 0.22);
const stars = Array.from({ length: 38 }, (_, index) => {
  const random = seeded(100 + index);
  return { x: Math.floor(random() * 320), y: Math.floor(random() * 60), delay: Math.round(random() * 4000) };
});
const flagTower = near.reduce((best, building) => (building.h > best.h && building.x > 40 && building.x < 200 ? building : best), near[3]);

export function NightCity({ className }: { className?: string }) {
  const flagX = flagTower.x + Math.floor(flagTower.w / 2);
  const flagY = 132 - flagTower.h;
  return (
    <svg
      viewBox="0 0 320 140"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("motion-loop", className)}
    >
      <defs>
        <linearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080a1c" />
          <stop offset="0.55" stopColor="#1d1734" />
          <stop offset="0.85" stopColor="#4a2436" />
          <stop offset="1" stopColor="#6b2f2c" />
        </linearGradient>
      </defs>
      <rect width="320" height="140" fill="url(#night-sky)" />
      {stars.map((star, index) => (
        <rect key={index} x={star.x} y={star.y} width="1" height="1" fill="#e9e3ff" style={{ animation: `twinkle 3.2s ${star.delay}ms ease-in-out infinite` }} />
      ))}
      <g fill="#f3ead2">
        <rect x="262" y="14" width="8" height="12" />
        <rect x="260" y="16" width="12" height="8" />
        <rect x="266" y="15" width="6" height="6" fill="#d9cfb4" />
      </g>
      <g fill="#1b1830">
        {far.map((building) => <rect key={building.x} x={building.x} y={128 - building.h} width={building.w} height={building.h + 12} />)}
      </g>
      <g fill="#6b6aa0" opacity="0.5">
        {far.flatMap((building) => building.windows.map((spot) => <rect key={`${spot.x}-${spot.y}`} x={spot.x} y={spot.y} width="2" height="2" />))}
      </g>
      <g fill="#0d0c16">
        {near.map((building) => <rect key={building.x} x={building.x} y={132 - building.h} width={building.w} height={building.h + 8} />)}
      </g>
      <g fill="#f5c77a">
        {near.flatMap((building) => building.windows.map((spot) => (
          <rect
            key={`${spot.x}-${spot.y}`}
            x={spot.x}
            y={spot.y}
            width="2"
            height="2"
            style={spot.blink === null ? undefined : { animation: `blink-window 9s ${spot.blink}ms steps(1) infinite` }}
          />
        )))}
      </g>
      <rect x={flagX} y={flagY - 14} width="1" height="14" fill="#2a2838" />
      <g fill="#d8312b">
        {[
          [9, -12, 5, -13],
          [8, -11, 5, -12],
          [9, -11, 5, -12],
        ].map(([tipX, tipY, midX, midY], frame) => (
          <polygon
            key={frame}
            points={`${flagX + 1},${flagY - 14} ${flagX + midX},${flagY + midY} ${flagX + tipX},${flagY + tipY} ${flagX + 1},${flagY - 9}`}
            style={{ animation: `flag-frame 0.9s ${frame * -0.3}s steps(1) infinite` }}
          />
        ))}
      </g>
      <rect x="0" y="132" width="320" height="8" fill="#07060b" />
      <g>
        <rect x="236" y="129" width="16" height="4" fill="#20232d" />
        <rect x="240" y="127" width="8" height="2" fill="#20232d" />
        <rect x="242" y="126" width="2" height="1" style={{ animation: "siren 0.7s steps(1) infinite" }} />
        <rect x="244" y="126" width="2" height="1" style={{ animation: "siren 0.7s 0.35s steps(1) infinite" }} />
      </g>
    </svg>
  );
}
