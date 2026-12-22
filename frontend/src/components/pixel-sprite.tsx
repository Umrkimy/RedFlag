import type { Mood } from "@/components/portrait";

type Look = {
  kind: "tudung" | "short" | "bob";
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  cloth: string;
  clothShade: string;
  brow: string;
};

const looks: Record<string, Look> = {
  aina: { kind: "tudung", skin: "#e6b592", skinShade: "#c9946f", hair: "#c3a2d6", hairShade: "#9d7cb3", cloth: "#e7d8bd", clothShade: "#c4b192", brow: "#3a2a20" },
  danial: { kind: "short", skin: "#c48a62", skinShade: "#a46f4c", hair: "#1e1611", hairShade: "#3b2b20", cloth: "#3f5d77", clothShade: "#2b4257", brow: "#1e1611" },
  mira: { kind: "bob", skin: "#efc8a4", skinShade: "#d6a983", hair: "#1a1515", hairShade: "#3a2d2d", cloth: "#bf4f4b", clothShade: "#963b38", brow: "#1a1515" },
};

const W = 48;
const H = 60;
const C = 23.5;
const ink = "#1b1311";
const white = "#f6f2ea";
const lip = "#b0625a";
const mouthDark = "#5b1a1e";
const sweat = "#8fd3ff";
const blush = "#e8999a";

function inEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number) {
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}

function paint(name: string, mood: Mood) {
  const look = looks[name] ?? looks.aina;
  const grid: (string | null)[][] = Array.from({ length: H }, () => Array<string | null>(W).fill(null));
  const set = (x: number, y: number, colour: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = colour;
  };
  const row = (x0: number, x1: number, y: number, colour: string) => {
    for (let x = x0; x <= x1; x++) set(x, y, colour);
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - C);
      if (y >= 39) {
        const half = Math.min(23.5, 9 + (y - 39) * 3.2);
        if (dx <= half) set(x, y, x > C + half - 3.5 || y > 56 ? look.clothShade : look.cloth);
      }
      if (y >= 31 && y < 41 && dx <= 3.9) set(x, y, y < 34 ? look.skinShade : look.skin);
      if (inEllipse(x, y, C, 24, 9.4, 11.3)) set(x, y, look.skin);
    }
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - C);
      if (look.kind === "tudung") {
        const head = inEllipse(x, y, C, 22.5, 13.2, 15.2);
        const face = inEllipse(x, y, C, 25, 8.4, 9.9);
        const drape = y >= 30 && y <= 46 && dx <= 11.4 + (y - 30) * 0.4;
        if ((head || drape) && !face) set(x, y, x > C + 7.5 || y > 43 ? look.hairShade : look.hair);
      } else if (look.kind === "short") {
        if (inEllipse(x, y, C, 18, 10.8, 9.6) && y <= 16) set(x, y, y < 12 ? look.hairShade : look.hair);
        if ((x === 13 || x === 14 || x === 33 || x === 34) && y >= 16 && y <= 21) set(x, y, look.hair);
        if (y === 8 && [16, 17, 21, 22, 26, 27, 30].includes(x)) set(x, y, look.hair);
        if (y >= 31 && y <= 39 && dx <= 14 && dx > 3.9) set(x, y, look.clothShade);
        if ((x === 19 || x === 28) && y >= 40 && y <= 46) set(x, y, "#e9e2d2");
      } else {
        const hair = inEllipse(x, y, C, 21, 12.6, 14.1) && y <= 33 && (y <= 16 || dx >= 8.1);
        if (hair) set(x, y, y > 27 ? look.hairShade : look.hair);
      }
    }
  }

  const tall = mood === "caught";
  const lookShift = mood === "nervous" ? -1 : 0;
  for (const [x0, pupil] of [[16, 17], [28, 29]] as const) {
    row(x0, x0 + 3, 22, ink);
    for (let y = 23; y <= (tall ? 26 : 25); y++) row(x0, x0 + 3, y, white);
    const py = tall ? 24 : 23;
    row(pupil + lookShift, pupil + 1 + lookShift, py, ink);
    row(pupil + lookShift, pupil + 1 + lookShift, py + 1, ink);
    set(pupil + lookShift, py, white);
  }
  if (mood === "nervous") {
    set(16, 21, look.brow); set(17, 21, look.brow); set(18, 20, look.brow); set(19, 20, look.brow);
    set(28, 20, look.brow); set(29, 20, look.brow); set(30, 21, look.brow); set(31, 21, look.brow);
  } else {
    row(16, 19, tall ? 18 : 19, look.brow);
    row(28, 31, tall ? 18 : 19, look.brow);
  }

  set(23, 28, look.skinShade); set(24, 28, look.skinShade);

  if (mood === "caught") {
    for (let y = 31; y <= 33; y++) row(21, 26, y, mouthDark);
    row(22, 25, 33, "#c4555a");
    for (const bx of [15, 16, 31, 32]) set(bx, 28, blush);
    set(35, 17, sweat); set(35, 18, sweat); set(12, 20, sweat); set(12, 21, sweat);
  } else if (mood === "nervous") {
    [[21, 32], [22, 31], [23, 32], [24, 31], [25, 32], [26, 31]].forEach(([x, y]) => set(x, y, lip));
    set(35, 18, sweat); set(35, 19, sweat); set(34, 19, sweat);
  } else if (look.kind === "short") {
    set(21, 30, lip); row(22, 25, 31, lip); set(26, 30, lip);
  } else {
    row(22, 25, 31, lip);
  }
  if (look.kind === "bob" && mood === "calm") { set(15, 28, blush); set(16, 28, blush); set(31, 28, blush); set(32, 28, blush); }

  if (look.kind === "tudung") { set(23, 37, "#e8c45f"); set(24, 37, "#e8c45f"); }
  if (look.kind === "bob") {
    const y0 = mood === "calm" ? 43 : 49;
    for (let y = y0; y < y0 + 8; y++) row(33, 36, y, "#2a2a30");
    row(34, 35, y0 + 1, mood === "caught" ? "#ff6b6b" : "#7fd3ff");
    row(34, 35, y0 + 2, mood === "caught" ? "#ff6b6b" : "#7fd3ff");
    row(31, 33, y0 + 7, look.skin); row(32, 34, y0 + 8, look.skin);
  }

  const outlined = grid.map((line) => [...line]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (grid[y][x]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => grid[y + oy]?.[x + ox])) outlined[y][x] = "#120d0b";
    }
  }
  return outlined;
}

export function PixelSprite({ name, mood, backdrop }: { name: string; mood: Mood; backdrop?: boolean }) {
  const grid = paint(name.toLowerCase(), mood);
  const runs: { x: number; y: number; w: number; colour: string }[] = [];
  grid.forEach((line, y) => {
    let x = 0;
    while (x < W) {
      const colour = line[x];
      if (!colour) { x++; continue; }
      let w = 1;
      while (x + w < W && line[x + w] === colour) w++;
      runs.push({ x, y, w, colour });
      x += w;
    }
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" aria-hidden="true" className="size-full [image-rendering:pixelated]">
      {backdrop && <rect width={W} height={H} fill="#2a2230" />}
      {backdrop && <rect y={H - 18} width={W} height="18" fill="#211a26" />}
      {runs.map((run) => <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.w} height="1" fill={run.colour} />)}
    </svg>
  );
}
