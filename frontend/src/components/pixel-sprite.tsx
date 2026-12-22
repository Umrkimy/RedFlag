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

const W = 32;
const H = 40;
const C = 15.5;
const dark = "#1b1311";

function inEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number) {
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}

function paint(name: string, mood: Mood) {
  const look = looks[name] ?? looks.aina;
  const grid: (string | null)[][] = Array.from({ length: H }, () => Array<string | null>(W).fill(null));
  const set = (x: number, y: number, colour: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = colour;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - C);
      if (y >= 26) {
        const half = Math.min(15.5, 6 + (y - 26) * 2.4);
        if (dx <= half) set(x, y, x > C + half - 2.5 || y > 37 ? look.clothShade : look.cloth);
      }
      if (y >= 21 && y < 27 && dx <= 2.6) set(x, y, y < 23 ? look.skinShade : look.skin);
      if (inEllipse(x, y, C, 16, 6.3, 7.6)) set(x, y, look.skin);
    }
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - C);
      if (look.kind === "tudung") {
        const head = inEllipse(x, y, C, 15, 8.8, 10.2);
        const face = inEllipse(x, y, C, 16.6, 5.6, 6.6);
        const drape = y >= 20 && y <= 31 && dx <= 7.6 + (y - 20) * 0.4;
        if ((head || drape) && !face) set(x, y, x > C + 5 || y > 29 ? look.hairShade : look.hair);
      } else if (look.kind === "short") {
        if (inEllipse(x, y, C, 12, 7.2, 6.4) && y <= 11) set(x, y, y < 8 ? look.hairShade : look.hair);
        if ((x === 9 || x === 22) && y >= 11 && y <= 14) set(x, y, look.hair);
        if (y === 5 && [11, 14, 17, 20].includes(x)) set(x, y, look.hair);
        if (y >= 21 && y <= 26 && dx <= 9.5 && dx > 2.6) set(x, y, look.clothShade);
        if ((x === 13 || x === 18) && y >= 27 && y <= 31) set(x, y, "#e9e2d2");
      } else {
        const hair = inEllipse(x, y, C, 14, 8.4, 9.4) && y <= 22 && (y <= 11 || dx >= 5.4);
        if (hair) set(x, y, y > 18 ? look.hairShade : look.hair);
      }
    }
  }

  const eyeY = 16;
  const shift = mood === "nervous" ? -1 : 0;
  set(C - 0.5, 19, look.skinShade);
  if (mood === "caught") {
    for (const ex of [12, 18]) {
      set(ex, eyeY - 1, dark); set(ex + 1, eyeY - 1, dark); set(ex, eyeY, dark); set(ex + 1, eyeY, dark);
      set(ex, eyeY - 1, "#f4f1ea");
    }
    set(12, 13, look.brow); set(13, 12, look.brow); set(18, 12, look.brow); set(19, 13, look.brow);
    for (let x = 14; x <= 17; x++) { set(x, 20, "#5b1a1e"); set(x, 21, x === 15 || x === 16 ? "#c4555a" : "#5b1a1e"); }
    for (const bx of [11, 12, 19, 20]) set(bx, 18, "#e07a7a");
    set(23, 11, "#8fd3ff"); set(23, 12, "#8fd3ff"); set(8, 13, "#8fd3ff");
  } else {
    for (const ex of [12, 18]) {
      set(ex, eyeY - 1, dark); set(ex + 1, eyeY - 1, dark);
      set(ex, eyeY, "#f4f1ea"); set(ex + 1, eyeY, "#f4f1ea");
      set((ex === 12 ? ex + 1 : ex) + shift, eyeY, dark);
    }
    if (mood === "nervous") {
      set(12, 12, look.brow); set(13, 13, look.brow); set(19, 12, look.brow); set(18, 13, look.brow);
      set(14, 21, "#8a4a3f"); set(15, 20, "#8a4a3f"); set(16, 21, "#8a4a3f"); set(17, 20, "#8a4a3f");
      set(23, 12, "#8fd3ff"); set(23, 13, "#8fd3ff");
    } else {
      set(12, 13, look.brow); set(13, 13, look.brow); set(18, 13, look.brow); set(19, 13, look.brow);
      if (look.kind === "short") { set(14, 20, "#8a4a3f"); set(15, 21, "#8a4a3f"); set(16, 21, "#8a4a3f"); set(17, 20, "#8a4a3f"); }
      else { set(15, 20, "#b0625a"); set(16, 20, "#b0625a"); }
      if (look.kind === "bob") { set(11, 18, "#e8999a"); set(20, 18, "#e8999a"); }
    }
  }
  if (look.kind === "tudung") set(15, 25, "#e8c45f");
  if (look.kind === "bob") {
    const y0 = mood === "calm" ? 29 : 33;
    for (let y = y0; y < y0 + 5; y++) for (let x = 22; x <= 24; x++) set(x, y, "#2a2a30");
    set(23, y0 + 1, mood === "caught" ? "#ff6b6b" : "#7fd3ff");
    set(21, y0 + 4, look.skin); set(22, y0 + 5, look.skin);
  }

  const outlined = grid.map((row) => [...row]);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (grid[y][x]) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => grid[y + oy]?.[x + ox]);
      if (near) outlined[y][x] = "#120d0b";
    }
  }
  return outlined;
}

export function PixelSprite({ name, mood, backdrop }: { name: string; mood: Mood; backdrop?: boolean }) {
  const grid = paint(name.toLowerCase(), mood);
  const runs: { x: number; y: number; w: number; colour: string }[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < W) {
      const colour = row[x];
      if (!colour) { x++; continue; }
      let w = 1;
      while (x + w < W && row[x + w] === colour) w++;
      runs.push({ x, y, w, colour });
      x += w;
    }
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" aria-hidden="true" className="size-full [image-rendering:pixelated]">
      {backdrop && <rect width={W} height={H} fill="#2a2230" />}
      {backdrop && <rect y={H - 12} width={W} height="12" fill="#211a26" />}
      {runs.map((run) => <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.w} height="1" fill={run.colour} />)}
    </svg>
  );
}
