/**
 * Finds the fastest line round the hero circuit and writes it to src/atelier/line.ts.
 * Run from the project folder: node design/racing-line.mjs
 *
 * It starts in the middle of the road and tries pushing stretches of the line
 * left and right, long ones first, keeping every push that shortens the lap.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { BRAKES, PULL, survey, TOP } from "../src/atelier/race.ts";
import { beside, even, REACH, spread } from "../src/atelier/line.ts";

const N = 420;
const KNOTS = 84;
const FILE = "src/atelier/line.ts";

const d = readFileSync("src/atelier/line.ts", "utf8").match(/"(M110 [^"]+Z)"/)[1];
const n = d.match(/-?[\d.]+|[A-Z]/g);
const fine = [];
let at = [0, 0];
for (let i = 0; i < n.length; ) {
  const c = n[i++];
  const take = (k) => n.slice(i, (i += k)).map(Number);
  if (c === "M") at = take(2);
  if (c === "L") {
    const [x, y] = take(2);
    for (let t = 0; t < 1; t += 1 / 400) fine.push({ x: at[0] + (x - at[0]) * t, y: at[1] + (y - at[1]) * t });
    at = [x, y];
  }
  while (c === "C" && /\d/.test(n[i] ?? "")) {
    const [a, b, e, f, x, y] = take(6);
    for (let t = 0; t < 1; t += 1 / 400) {
      const u = 1 - t;
      const mix = (p, q, r, s) => u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s;
      fine.push({ x: mix(at[0], a, e, x), y: mix(at[1], b, f, y) });
    }
    at = [x, y];
  }
}
const middle = even(fine, N);
const start = Math.round((66 / middle.length) * N);
const road = middle.points.map((_, i) => middle.points[(i + start) % N]);

/** Best possible lap: flat out, braking as late as the next corner allows. */
const lap = (line) => {
  const { points, length } = even(line, N);
  const { limit, gap } = survey(points, length);
  const v = [...limit];
  for (let i = 2 * N; i >= 0; i--) v[i % N] = Math.min(v[i % N], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * BRAKES * gap));
  for (let i = 0; i < 2 * N; i++) {
    const s = v[i % N];
    const pull = PULL * (1 - s / (TOP * 1.12)) * (1 - 0.45 * Math.min(1, s / limit[i % N]) ** 4);
    v[(i + 1) % N] = Math.min(v[(i + 1) % N], Math.sqrt(s * s + 2 * pull * gap));
  }
  return v.reduce((t, s) => t + gap / s, 0);
};

const cost = (k) => {
  let bumps = 0;
  for (let i = 0; i < KNOTS; i++) bumps += (k[i] * 2 - k[(i + 1) % KNOTS] - k[(i + KNOTS - 1) % KNOTS]) ** 2;
  return lap(beside(road, spread(k, N))) + bumps * 2e-4;
};

let best = Array(KNOTS).fill(0);
let score = cost(best);
const before = lap(road);
for (const [wide, push, rounds] of [[7, 3, 6], [5, 2, 8], [3.5, 1.2, 8], [2.2, 0.7, 10], [1.4, 0.4, 8], [2.5, 0.25, 8]]) {
  for (let r = 0; r < rounds; r++)
    for (let c = 0; c < KNOTS; c++)
      for (const way of [push, -push]) {
        const next = best.map((v, i) => {
          const off = Math.min(Math.abs(i - c), KNOTS - Math.abs(i - c));
          return Math.max(-REACH, Math.min(REACH, v + way * Math.exp(-((off / wide) ** 2))));
        });
        const s = cost(next);
        if (s < score) [best, score] = [next, s];
      }
}

const code = readFileSync(FILE, "utf8");
writeFileSync(FILE, code.replace(/export const SHIFT: number\[\] = \[[^\]]*\];/, `export const SHIFT: number[] = [\n  ${best.map((v) => +v.toFixed(2)).join(", ")},\n];`));
console.log(`middle of the road ${before.toFixed(2)} s, racing line ${lap(beside(road, spread(best, N))).toFixed(2)} s`);
