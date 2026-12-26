import type { SurfaceOptions } from "../gl/engine";

/**
 * Two stems of bamboo, tooled into leather by hand: outlines cut deep, the
 * shapes inside pressed only lightly, and nearer leaves lying over farther
 * ones. Fits any shape of panel.
 */
export const bamboo: NonNullable<SurfaceOptions["decal"]> = (ctx, w, h) => {
  const u = Math.min(w / 380, h / 420);
  ctx.lineJoin = ctx.lineCap = "round";

  const tool = (shape: Path2D, press: number) => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.fill(shape);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = press;
    ctx.fill(shape);
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 1.5 * u;
    ctx.stroke(shape);
  };
  const cut = (path: Path2D, wide: number, deep: number) => {
    ctx.globalAlpha = deep;
    ctx.lineWidth = wide * u;
    ctx.stroke(path);
  };

  const leaf = (x: number, y: number, turn: number, long: number, bend = 0.1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    const b = long * 0.068;
    const d = long * bend;
    const s = long * 0.1; // the short stalk
    const blade = new Path2D();
    blade.moveTo(s, 0);
    blade.bezierCurveTo(long * 0.22, -b * 1.5, long * 0.6, -b * 1.1 + d * 0.3, long, d);
    blade.bezierCurveTo(long * 0.62, b * 0.95 + d * 0.5, long * 0.24, b * 1.35, s, 0);
    tool(blade, 0.26);
    const rib = new Path2D();
    rib.moveTo(0, 0);
    rib.quadraticCurveTo(long * 0.5, d * 0.05, long * 0.93, d * 0.86);
    cut(rib, 1.1, 0.75);
    for (const o of [-0.5, 0.5]) {
      const vein = new Path2D();
      vein.moveTo(long * 0.2, b * o * 0.9);
      vein.quadraticCurveTo(long * 0.5, b * o * 1.1 + d * 0.12, long * 0.74, b * o * 0.5 + d * 0.5);
      cut(vein, 0.7, 0.3);
    }
    ctx.restore();
  };

  const stem = (x0: number, lean: number, wide: number, joints: number[], top: number) => {
    const at = (y: number) => x0 + lean * Math.max(0, 1 - y / h) ** 1.35 * w;
    joints.forEach((a, i) => {
      const y1 = a * h;
      const y0 = (joints[i + 1] ?? top) * h + 3 * u;
      const k = wide * (1 - i * 0.07);
      const x1 = at(y1);
      const x2 = at(y0);
      const mid = (x1 + x2) / 2;
      const my = (y0 + y1) / 2;
      // Each length is narrowest in the middle and swells to the ring where it meets the next.
      const cane = new Path2D();
      cane.moveTo(x1 - k * 1.16, y1);
      cane.quadraticCurveTo(mid - k * 0.82, my, x2 - k * 1.1, y0);
      cane.quadraticCurveTo(x2, y0 - 2.4 * u, x2 + k * 1.1, y0);
      cane.quadraticCurveTo(mid + k * 0.82, my, x1 + k * 1.16, y1);
      cane.quadraticCurveTo(x1, y1 + 2.4 * u, x1 - k * 1.16, y1);
      tool(cane, 0.2);
      // Shaded along one side with fine strokes.
      for (const [o, from, to] of [[0.62, 0.06, 0.94], [0.32, 0.12, 0.6]]) {
        const line = new Path2D();
        line.moveTo(x2 + k * o, y0 + (y1 - y0) * from);
        line.quadraticCurveTo(mid + k * o * 0.8, my, x2 + (x1 - x2) * to + k * o, y0 + (y1 - y0) * to);
        cut(line, 0.8, 0.34);
      }
    });
    return at;
  };

  /** A twig leaving a joint, with leaves hanging from its end and one from its middle. */
  const spray = (x: number, y: number, side: number, long: number, leaves: [number, number][]) => {
    const ex = x + side * long * 0.42 * u;
    const ey = y - long * 0.16 * u;
    const twig = new Path2D();
    twig.moveTo(x, y);
    twig.quadraticCurveTo(x + side * long * 0.2 * u, y - long * 0.17 * u, ex, ey);
    ctx.globalCompositeOperation = "source-over";
    cut(twig, 2, 0.95);
    leaves.forEach(([turn, size], i) => {
      const k = i === leaves.length - 1 && leaves.length > 2 ? 0.55 : 1;
      leaf(x + (ex - x) * k, y + (ey - y) * (k < 1 ? 0.8 : 1), side > 0 ? turn : Math.PI - turn, long * size * u, side * 0.1);
    });
  };

  ctx.strokeStyle = ctx.fillStyle = "#000";
  const b = stem(w * 0.6, 0.09, 4.6 * u, [1.03, 0.87, 0.7, 0.54], 0.42);
  const a = stem(w * 0.27, 0.17, 8.5 * u, [1.03, 0.8, 0.56, 0.33, 0.13], -0.05);
  spray(b(h * 0.54), h * 0.54, 1, 84, [[1.22, 0.92], [0.42, 1.05], [0.86, 1]]);
  spray(b(h * 0.42), h * 0.42, 1, 74, [[0.15, 0.95], [1.1, 0.8], [0.62, 1.1]]);
  spray(a(h * 0.56), h * 0.56, -1, 78, [[0.95, 0.85], [0.34, 0.95]]);
  spray(a(h * 0.33), h * 0.33, 1, 104, [[1.3, 0.85], [0.3, 1.02], [0.8, 1.12]]);
  spray(a(h * 0.13), h * 0.13, 1, 92, [[0.95, 0.9], [0.22, 1.05], [0.58, 1]]);
};
