/** Face and paler back of a young, a grown and a turning leaf. */
const GREENS = [
  ["#7f9a44", "#5f7d33", "#b9c78c"],
  ["#5d7a3a", "#42602d", "#9fb07f"],
  ["#a8a04a", "#868038", "#cfc993"],
];

/**
 * One bamboo leaf, `long` from middle to tip. `face` is which way it is turned,
 * from 1, flat on, to -1, its back; `bend` is how far its middle bows.
 */
export const drawLeaf = (ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, long: number, face: number, bend: number, hue: number) => {
  const L = long;
  const w = L * 0.17 * Math.max(Math.abs(face), 0.14);
  const [mid, edge, back] = GREENS[hue];
  const solid = ctx.globalAlpha;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  const half = (s: number) => {
    ctx.beginPath();
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.5, bend * 0.5 + s * w * 1.25, L * 0.25, bend + s * w * 1.05, L, bend * 0.3);
    ctx.bezierCurveTo(L * 0.25, bend, -L * 0.5, bend * 0.5, -L, 0);
    ctx.fill();
  };
  // The two halves of the blade meet at the rib and catch the light differently.
  ctx.globalAlpha = 0.95 * solid;
  ctx.fillStyle = face < 0 ? back : mid;
  half(-1);
  ctx.fillStyle = face < 0 ? mid : edge;
  half(1);
  ctx.strokeStyle = face < 0 ? edge : back;
  ctx.globalAlpha = 0.7 * solid;
  ctx.lineWidth = L * 0.02;
  ctx.beginPath();
  ctx.moveTo(-L * 1.12, -L * 0.03);
  ctx.quadraticCurveTo(0, bend * 0.9, L * 0.94, bend * 0.32);
  ctx.stroke();
  // Long parallel veins, barely there.
  ctx.globalAlpha = 0.2 * solid;
  for (const s of [-0.5, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.85, 0);
    ctx.bezierCurveTo(-L * 0.4, bend * 0.5 + s * w * 1.1, L * 0.3, bend + s * w * 0.9, L * 0.85, bend * 0.4);
    ctx.stroke();
  }
  ctx.restore();
};
