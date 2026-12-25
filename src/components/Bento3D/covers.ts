/**
 * The artwork pressed into each ceramic piece: its title, and a small drawing
 * of what is inside. Each face is drawn twice, once as colour and once as
 * height, so the lines are both inked and actually dented.
 */
import { random } from "../../lib/random";
import type { BentoCell } from "./bentoData";

type Ctx = CanvasRenderingContext2D;
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

const DISPLAY = '"Bricolage Grotesque", sans-serif';
const PX_PER_UNIT = 420;

const line = (c: Ctx, ...points: [number, number][]) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const circle = (c: Ctx, x: number, y: number, r: number, fill = false) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) c.fill();
  else c.stroke();
};

/* Each motif draws in the current stroke/fill colour. `t` is the line width. */
type Motif = (c: Ctx, a: Area, t: number) => void;

/** Design and engineering: two circles, one shared middle. */
const synergy: Motif = (c, a) => {
  const r = Math.min(a.w / 3.1, a.h / 2) * 0.96;
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  const off = r * 0.52;
  c.save();
  c.globalAlpha *= 0.3;
  c.beginPath();
  c.arc(cx - off, cy, r, 0, Math.PI * 2);
  c.clip();
  circle(c, cx + off, cy, r, true);
  c.restore();
  circle(c, cx - off, cy, r);
  circle(c, cx + off, cy, r);
};

/** The maker's mark. */
const architect: Motif = (c, a, t) => {
  const s = Math.min(a.w * 0.72, a.h * 0.72);
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  circle(c, cx, cy, Math.min(a.w, a.h) / 2 - t);
  c.font = `800 ${s * 0.72}px ${DISPLAY}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const m = c.measureText("AE");
  c.fillText("AE", cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
};

/** Growth rings: the cross-section of a tree. */
const experience: Motif = (c, a) => {
  const R = Math.min(a.w, a.h) / 2;
  const cx = a.x + a.w - R;
  const cy = a.y + a.h - R;
  for (let i = 1; i <= 6; i++) {
    c.beginPath();
    for (let k = 0; k <= 48; k++) {
      const th = (k / 48) * Math.PI * 2;
      const r = (R * i * (1 + Math.sin(th * 3 + 1) * 0.035 + Math.sin(th * 2 + i) * 0.02)) / 6.4;
      const x = cx + Math.cos(th) * r;
      const y = cy + Math.sin(th) * r;
      if (k) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
};

/** Circuit traces into a chip. */
const technology: Motif = (c, a, t) => {
  const s = Math.min(a.w, a.h) * 0.4;
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2;
  c.beginPath();
  c.roundRect(cx - s / 2, cy - s / 2, s, s, s * 0.16);
  c.stroke();
  circle(c, cx, cy, s * 0.14, true);
  const edge = a.w / 2 - t * 2;
  [-0.28, 0.28].forEach((k) => {
    [-1, 1].forEach((side) => {
      const y = cy + k * s;
      const out = cy + k * 2.6 * s * 0.62;
      const x1 = cx + (side * s) / 2;
      line(c, [x1, y], [x1 + side * s * 0.3, y], [x1 + side * s * 0.55, out], [cx + side * edge, out]);
      circle(c, cx + side * edge, out, t * 1.5, true);
    });
  });
};

/** A rev gauge, needle well into the numbers. */
const speed: Motif = (c, a, t) => {
  const r = Math.min(a.w / 2, a.h / 1.75) - t;
  const cx = a.x + a.w / 2;
  const cy = a.y + a.h / 2 + r * 0.14;
  const at = (k: number) => Math.PI * (0.8 + 1.4 * k);
  c.beginPath();
  c.arc(cx, cy, r, at(0), at(1));
  c.stroke();
  // Redline: the last stretch, drawn heavy.
  c.save();
  c.lineWidth = t * 3;
  c.beginPath();
  c.arc(cx, cy, r - t, at(0.82), at(1));
  c.stroke();
  c.restore();
  for (let i = 0; i <= 9; i++) {
    const th = at(i / 9);
    line(
      c,
      [cx + Math.cos(th) * r, cy + Math.sin(th) * r],
      [cx + Math.cos(th) * r * 0.84, cy + Math.sin(th) * r * 0.84],
    );
  }
  const n = at(0.74);
  line(c, [cx, cy], [cx + Math.cos(n) * r * 0.7, cy + Math.sin(n) * r * 0.7]);
  circle(c, cx, cy, t * 2.4, true);
};

/** Case studies, stacked. */
const curated: Motif = (c, a, t) => {
  const h = Math.min(a.h * 0.8, a.w * 1.1);
  const w = h * 0.72;
  const step = Math.min(w * 0.34, (a.w - w) / 2);
  const x0 = a.x + (a.w - w - step * 2) / 2;
  const y0 = a.y + (a.h - h) / 2;
  [2, 1].forEach((k) => {
    // Only the edges that show behind the card in front.
    const x = x0 + step * k;
    const inset = h * 0.07 * k;
    line(c, [x + w - step, y0 + inset], [x + w, y0 + inset], [x + w, y0 + h - inset], [x + w - step, y0 + h - inset]);
  });
  c.beginPath();
  c.roundRect(x0, y0, w, h, t * 2);
  c.stroke();
  c.strokeRect(x0 + w * 0.16, y0 + h * 0.14, w * 0.68, h * 0.34);
  line(c, [x0 + w * 0.16, y0 + h * 0.64], [x0 + w * 0.84, y0 + h * 0.64]);
  line(c, [x0 + w * 0.16, y0 + h * 0.78], [x0 + w * 0.6, y0 + h * 0.78]);
};

const motifs: Record<string, Motif> = {
  synergy,
  aaron: architect,
  experience,
  technology,
  speed,
  curated,
};

/** The drawing alone, for the panel that opens from a piece. */
export const drawMotif = (canvas: HTMLCanvasElement, cell: BentoCell) => {
  const size = 420;
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) return;
  const t = 7;
  c.strokeStyle = c.fillStyle = cell.ink;
  c.lineWidth = t;
  c.lineCap = c.lineJoin = "round";
  motifs[cell.id]?.(c, { x: 14, y: 14, w: size - 28, h: size - 28 }, t);
};

let fonts: Promise<unknown> | null = null;
/** The stamp needs the display font; resolves either way. */
export const fontsReady = () =>
  (fonts ??= document.fonts.load(`800 60px ${DISPLAY}`).catch(() => undefined));

/** Fired clay: fine specks of iron in the body. */
const speckle = (c: Ctx, w: number, h: number, ink: string, seed = 3) => {
  const rnd = random(seed);
  const count = (w * h) / 900;
  c.save();
  c.fillStyle = ink;
  for (let i = 0; i < count; i++) {
    c.globalAlpha = 0.08 + rnd() * 0.24;
    c.beginPath();
    c.arc(rnd() * w, rnd() * h, 0.5 + rnd() * rnd() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
};

/** Colour and height canvases for a face `uw` × `uh` world units. */
export function drawFace(cell: BentoCell, uw: number, uh: number) {
  const scale = Math.min(PX_PER_UNIT, 1024 / Math.max(uw, uh));
  const W = Math.round(uw * scale);
  const H = Math.round(uh * scale);
  const make = () => {
    const el = document.createElement("canvas");
    el.width = W;
    el.height = H;
    return [el, el.getContext("2d")!] as const;
  };
  const [colour, c] = make();
  const [height, b] = make();

  c.fillStyle = cell.glaze;
  c.fillRect(0, 0, W, H);
  speckle(c, W, H, cell.ink);
  b.fillStyle = "#fff";
  b.fillRect(0, 0, W, H);

  const wide = W > H * 1.5;
  const pad = (Math.min(uw, uh) < 1 && !wide ? 0.085 : 0.13) * scale;
  // Title: as large as its longest line allows, up to a limit.
  const room = wide ? W * 0.62 - pad : W - pad * 2;
  c.font = `800 100px ${DISPLAY}`;
  const widest = Math.max(...cell.stamp.map((l) => c.measureText(l).width));
  const size = Math.min(0.25 * scale, (room / widest) * 100);
  const lead = size * 0.98;
  const below = pad + lead * cell.stamp.length + pad * 0.6;
  const art: Area = wide
    ? { x: W * 0.64, y: pad, w: W * 0.36 - pad, h: H - pad * 2 }
    : { x: pad, y: below, w: W - pad * 2, h: H - below - pad };
  const t = Math.max(2, 0.013 * scale);

  const press = (ctx: Ctx, ink: string, alpha: number) => {
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = ink;
    ctx.lineWidth = t;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.font = `800 ${size}px ${DISPLAY}`;
    ctx.textBaseline = "alphabetic";
    ctx.letterSpacing = `${-size * 0.02}px`;
    cell.stamp.forEach((l, i) => ctx.fillText(l, pad, pad + size * 0.78 + i * lead));
    ctx.letterSpacing = "0px";
    ctx.globalAlpha = alpha;
    motifs[cell.id]?.(ctx, art, t);
    ctx.restore();
  };
  press(c, cell.ink, 0.72);
  b.filter = `blur(${Math.max(1, scale * 0.004)}px)`;
  press(b, "#000", 1);
  return { colour, height };
}
