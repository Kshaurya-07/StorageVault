/**
 * Isometric canvas renderers and interactive dot-matrix physics
 * for the StorageVault landing experience.
 */

type PrismPalette = readonly [top: string, left: string, right: string];

const PALETTES: readonly [PrismPalette, PrismPalette, PrismPalette] = [
  ["#2b2b31", "#1b1b20", "#121216"],
  ["#9a4a22", "#6a2f12", "#401a08"],
  ["#ff7a35", "#c5400d", "#8a2a06"],
];

const CITY_GRID_SIZE = 24;
const CITY_HEIGHTS: number[] = Array.from(
  { length: CITY_GRID_SIZE * CITY_GRID_SIZE },
  (_, k) => ((k * 9301 + 49297) % 233280) / 233280,
);

const DOT_GLYPHS: Record<string, string> = {
  S: ".####|#....|#....|.###.|....#|....#|####.",
  T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
  O: ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
  R: "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
  A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
  G: ".###.|#...#|#....|#.###|#...#|#...#|.###.",
  E: "#####|#....|#....|####.|#....|#....|#####",
  V: "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
  U: "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
  L: "#....|#....|#....|#....|#....|#....|#####",
};

const DOT_WORD = "STORAGEVAULT";
export const DOT_MATRIX_COLS = 71;

export interface DotParticle {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  on: boolean;
  accent: boolean;
}

interface CanvasFrame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
}

function fitCanvas(canvas: HTMLCanvasElement): CanvasFrame | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w <= 0 || h <= 0) return null;

  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function drawPrism(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  w: number,
  h: number,
  intensity: number,
): void {
  const palette =
    PALETTES[intensity > 0.6 ? 2 : intensity > 0.3 ? 1 : 0];
  const y = py - h;

  ctx.fillStyle = palette[0];
  ctx.beginPath();
  ctx.moveTo(px, y - w / 2);
  ctx.lineTo(px + w, y);
  ctx.lineTo(px, y + w / 2);
  ctx.lineTo(px - w, y);
  ctx.fill();

  ctx.fillStyle = palette[1];
  ctx.beginPath();
  ctx.moveTo(px - w, y);
  ctx.lineTo(px, y + w / 2);
  ctx.lineTo(px, py + w / 2);
  ctx.lineTo(px - w, py);
  ctx.fill();

  ctx.fillStyle = palette[2];
  ctx.beginPath();
  ctx.moveTo(px + w, y);
  ctx.lineTo(px, y + w / 2);
  ctx.lineTo(px, py + w / 2);
  ctx.lineTo(px + w, py);
  ctx.fill();
}

function iterateField(n: number, fn: (i: number, j: number) => void): void {
  for (let s = 0; s < 2 * n - 1; s++) {
    const start = Math.max(0, s - n + 1);
    const end = Math.min(s, n - 1);
    for (let i = start; i <= end; i++) {
      fn(i, s - i);
    }
  }
}

/** Render the animated isometric wave terrain for the hero section. */
export function renderHeroTerrain(canvas: HTMLCanvasElement, timeSec: number): void {
  const frame = fitCanvas(canvas);
  if (!frame) return;

  const { ctx, w, h } = frame;
  const n = 34;
  const cw = Math.max(12, w / 46);
  const ox = w * 0.52;
  const oy = -h * 0.12;

  const glow = ctx.createRadialGradient(
    w * 0.54,
    h * 0.32,
    10,
    w * 0.54,
    h * 0.32,
    Math.max(w, h) * 0.55,
  );
  glow.addColorStop(0, "rgba(255, 77, 28, 0.11)");
  glow.addColorStop(0.55, "rgba(197, 64, 13, 0.03)");
  glow.addColorStop(1, "rgba(10, 10, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  iterateField(n, (i, j) => {
    const wave =
      Math.sin(i * 0.35 + timeSec) +
      Math.sin(j * 0.3 - timeSec * 0.8) +
      Math.sin((i + j) * 0.2 + timeSec * 0.5);
    const height = cw * (1.4 + wave * 0.6);
    const px = ox + (i - j) * cw;
    const py = oy + ((i + j) * cw) / 2;

    if (px < -cw || px > w + cw || py > h + cw * 3) return;
    drawPrism(ctx, px, py + cw * 2, cw, height, Math.max(0, (wave - 1.5) / 1.1));
  });
}

/** Render the scroll-driven isometric voxel vault skyline. */
export function renderSecurityCity(canvas: HTMLCanvasElement, progress: number): void {
  const frame = fitCanvas(canvas);
  if (!frame) return;

  const { ctx, w, h } = frame;
  const n = CITY_GRID_SIZE;
  const cw = Math.min(w / 32, h / 22);
  const ox = w / 2;
  const oy = h * 0.26;
  const growth = Math.min(1, Math.max(0.08, progress * 1.3));

  const spireGlow = ctx.createRadialGradient(
    ox,
    oy + (n * cw) / 2,
    4,
    ox,
    oy + (n * cw) / 2,
    Math.max(w, h) * 0.45,
  );
  spireGlow.addColorStop(0, `rgba(255, 110, 40, ${0.22 * growth})`);
  spireGlow.addColorStop(0.5, `rgba(197, 64, 13, ${0.08 * growth})`);
  spireGlow.addColorStop(1, "rgba(10, 10, 11, 0)");
  ctx.fillStyle = spireGlow;
  ctx.fillRect(0, 0, w, h);

  iterateField(n, (i, j) => {
    const dist = Math.hypot(i - 11.5, j - 11.5);
    const rand = CITY_HEIGHTS[i * n + j];
    const base = (1 + rand * 3 + Math.max(0, 9 - dist) * 0.9) * cw * 0.75;
    const isCore = dist < 1.2;
    const height = (isCore ? 15 : base / cw) * cw * growth;
    const tone = isCore
      ? 1
      : Math.min(0.9, base / cw / 11) * (rand > 0.55 ? 1.3 : 0.4);

    drawPrism(
      ctx,
      ox + (i - j) * cw,
      oy + ((i + j) * cw) / 2 + cw * 4,
      cw,
      height,
      tone,
    );
  });
}

type CardShapeFn = (a: number, b: number) => [height: number, tone: number];

const CARD_SHAPES: readonly CardShapeFn[] = [
  (a, b) => {
    const r = Math.hypot(a, b);
    return r > 5 && r < 6.3
      ? [1, 1]
      : [Math.sqrt(Math.max(0, 16 - r * r)) * 1.4, 0.5 + (r < 2 ? 0.3 : 0)];
  },
  (a, b) => [
    Math.max(0, 8 - Math.hypot(a, b) * 1.3) + ((a * 7 + b * 3) & 1),
    0.2,
  ],
  (a, b) => {
    const r = Math.max(Math.abs(a), Math.abs(b));
    return [r < 1.5 ? 11 : r < 4 ? 1 : 0, r < 1.5 ? 0.9 : 0];
  },
  (a, b) => [
    Math.abs(a) < 3 && Math.abs(b) < 2 ? 8 : 0,
    Math.abs(a) < 3 && b < -1 ? 0.8 : 0.1,
  ],
  (a, b) => {
    const r = Math.max(Math.abs(a), Math.abs(b));
    return [Math.max(0, 7 - r * 1.4), r < 2 ? 0.8 : 0.2];
  },
  (a, b) => {
    const q = Math.min(
      Math.hypot(a - 3, b),
      Math.hypot(a + 3, b + 2),
      Math.hypot(a, b - 4),
    );
    return [q < 1.8 ? 6 : 0, q < 1.2 ? 0.9 : 0.1];
  },
  (a, b) => [
    3 + 2 * Math.sin(a) + 2 * Math.cos(b),
    Math.sin(a) + Math.cos(b) > 1 ? 0.8 : 0.1,
  ],
  (a) => [Math.max(0, a + 5) * 0.9, a > 2 ? 0.9 : 0.1],
];

/** Render one of the 8 procedural isometric card sculptures. */
export function renderCardArt(canvas: HTMLCanvasElement, modeIndex: number): void {
  const frame = fitCanvas(canvas);
  if (!frame) return;

  const { ctx, w, h } = frame;
  const cw = Math.min(w / 16, h / 11);
  const shapeFn = CARD_SHAPES[modeIndex] ?? CARD_SHAPES[0];

  iterateField(11, (i, j) => {
    const [rawH, tone] = shapeFn(i - 5, j - 5);
    if (rawH <= 0 && modeIndex !== 7) return;
    const height = Math.max(0, rawH) * cw * 0.55;
    drawPrism(
      ctx,
      w / 2 + (i - j) * cw,
      h * 0.42 + ((i + j) * cw) / 2,
      cw,
      Math.max(height, cw * 0.4),
      tone,
    );
  });
}

export interface DotMatrixOptions {
  /** Start active dots scattered across the grid for an entrance assemble effect. */
  scattered?: boolean;
}

function applyScatterToParticles(
  particles: DotParticle[],
  w: number,
  cs: number,
): void {
  const h = cs * 7;
  const pad = cs * 0.45;
  const spreadX = Math.min(w * 0.28, cs * 14);
  const spreadY = h * 0.48;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.on) {
      p.x = Math.min(w - pad, Math.max(pad, p.hx + (Math.random() * 2 - 1) * spreadX));
      p.y = Math.min(h - pad, Math.max(pad, p.hy + (Math.random() * 2 - 1) * spreadY));
      p.vx = (Math.random() - 0.5) * cs * 0.75;
      p.vy = (Math.random() - 0.5) * cs * 0.55;
    } else {
      p.x = p.hx;
      p.y = p.hy;
      p.vx = 0;
      p.vy = 0;
    }
  }
}

/** Build the dot-matrix particle array for the interactive STORAGEVAULT footer. */
export function createDotMatrix(
  canvas: HTMLCanvasElement,
  options: DotMatrixOptions = {},
): DotParticle[] {
  const w = canvas.clientWidth;
  if (w <= 0) return [];

  const cs = w / DOT_MATRIX_COLS;
  const h = cs * 7;
  canvas.style.height = `${h}px`;

  const particles: DotParticle[] = [];
  DOT_WORD.split("").forEach((ch, letterIdx) => {
    const rows = DOT_GLYPHS[ch]?.split("|") ?? [];
    rows.forEach((row, y) => {
      for (let x = 0; x < 5; x++) {
        const hx = (letterIdx * 6 + x + 0.5) * cs;
        const hy = (y + 0.5) * cs;
        particles.push({
          hx,
          hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          on: row[x] === "#",
          accent: (letterIdx * 7 + y * 3 + x) % 17 === 0,
        });
      }
    });
  });

  if (options.scattered) {
    applyScatterToParticles(particles, w, cs);
  }

  return particles;
}

/** Re-scatter dot-matrix particles in place so the footer entrance can replay. */
export function scatterDotMatrix(
  canvas: HTMLCanvasElement,
  particles: DotParticle[],
): void {
  const w = canvas.clientWidth;
  if (w <= 0 || particles.length === 0) return;
  applyScatterToParticles(particles, w, w / DOT_MATRIX_COLS);
}

export interface StepDotMatrixOptions {
  /** When false, draws particles in place without running spring-return physics yet. */
  animate?: boolean;
  /** Spring stiffness (lower = slower, more fluid assembly). Default 0.06. */
  spring?: number;
  /** Velocity damping factor. Default 0.82. */
  damping?: number;
}

/** Advance pointer repulsion physics and redraw the footer dot matrix. */
export function stepDotMatrix(
  canvas: HTMLCanvasElement,
  particles: DotParticle[],
  pointerX: number,
  pointerY: number,
  options: StepDotMatrixOptions = {},
): void {
  const frame = fitCanvas(canvas);
  if (!frame) return;

  const { ctx, w } = frame;
  const cs = w / DOT_MATRIX_COLS;
  const radius = cs * 5;
  const animate = options.animate ?? true;
  const spring = options.spring ?? 0.06;
  const damping = options.damping ?? 0.82;

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];

    if (animate) {
      const dx = p.x - pointerX;
      const dy = p.y - pointerY;
      const dist = Math.hypot(dx, dy);

      if (dist < radius) {
        const force = ((radius - dist) / radius) * 2.2;
        const inv = 1 / (dist || 1);
        p.vx += dx * inv * force;
        p.vy += dy * inv * force;
      }

      p.vx += (p.hx - p.x) * spring;
      p.vy += (p.hy - p.y) * spring;
      p.vx *= damping;
      p.vy *= damping;
      p.x += p.vx;
      p.y += p.vy;
    }

    ctx.fillStyle = p.on ? (p.accent ? "#ff4d1c" : "#f2f0ee") : "#17171a";
    ctx.beginPath();
    ctx.arc(p.x, p.y, cs * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
}
