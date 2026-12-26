import type { SurfaceOptions } from "../gl/engine";

/** Two stems of bamboo leaning in from one side, to be pressed into leather. Fits any shape of panel. */
export const bamboo: NonNullable<SurfaceOptions["decal"]> = (ctx, w, h) => {
  const u = Math.min(w / 380, h / 420);
  ctx.fillStyle = "#000";
  const leaf = (x: number, y: number, turn: number, long: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    const b = long * 0.085;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(long * 0.18, -b * 1.5, long * 0.55, -b * 1.2, long, b * 0.5);
    ctx.bezierCurveTo(long * 0.6, b * 1.1, long * 0.2, b * 1.2, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  const stem = (x0: number, lean: number, wide: number, joints: number[], top: number) => {
    const at = (y: number) => x0 + lean * Math.max(0, 1 - y / h) ** 1.35 * w;
    joints.forEach((a, i) => {
      const y1 = a * h;
      const y0 = (joints[i + 1] ?? top) * h + 2.2 * u;
      const k = wide * (1 - i * 0.07);
      // Each length swells a little where it meets the next.
      ctx.beginPath();
      ctx.moveTo(at(y1) - k * 1.18, y1);
      ctx.quadraticCurveTo(at(y1) - k * 0.86, y1 - 12 * u, at(y0) - k * 1.08, y0);
      ctx.lineTo(at(y0) + k * 1.08, y0);
      ctx.quadraticCurveTo(at(y1) + k * 0.86, y1 - 12 * u, at(y1) + k * 1.18, y1);
      ctx.fill();
    });
    return at;
  };
  const a = stem(w * 0.3, 0.16, 8.5 * u, [1.02, 0.79, 0.54, 0.31, 0.12], -0.05);
  const b = stem(w * 0.56, 0.1, 5 * u, [1.02, 0.86, 0.68, 0.52], 0.4);
  const spray = (x: number, y: number, side: number, size: number) =>
    [[0.35, 1], [0.78, 1.12], [1.2, 0.8]].forEach(([t, k]) => leaf(x, y, side > 0 ? t : Math.PI - t, size * k * u));
  spray(a(h * 0.31), h * 0.31, 1, 118);
  spray(a(h * 0.54), h * 0.54, -1, 74);
  spray(b(h * 0.52), h * 0.52, 1, 92);
  spray(b(h * 0.4), h * 0.4, 1, 84);
  spray(a(h * 0.12), h * 0.12, 1, 96);
};
