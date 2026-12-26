/**
 * The racing line, as a distance to one side of the middle of the road.
 * SHIFT holds the control points of a smooth closed curve, evenly spaced from
 * the start line. They were found by `design/racing-line.mjs`, which moves the
 * line about until this car, with the physics in race.ts, laps fastest.
 * Run it again if the circuit or the physics change.
 */
import type { Point } from "./race";

/** An invented loop: a circuit in one style, a garden path in the other. */
export const LOOP =
  "M110 360 L360 360 C420 360 440 330 470 300 C520 250 560 230 550 170 C540 110 480 100 440 130 C410 152 380 150 360 120 C330 70 270 60 230 90 C200 112 170 110 140 90 C100 64 55 90 60 140 C66 190 110 200 120 240 C128 280 70 300 80 340 C86 358 96 360 110 360 Z";

/** Furthest the middle of the car goes from the middle of the road. */
export const REACH = 7;

export const SHIFT: number[] = [
  7, 7, 7, 7, 7, 7, 7, 7, 6.69, 5.1, 3.89, 0.2, -2.84, -4.85, -5.51, -4.28, -1.77, 1.26, 4.46, 5.52, 5.26, 3.86, 1.12, -1.89, -5.15, -7, -7, -6.26, -4.08, -3.71, -4.7, -5.92, -7, -6.98, -6.69, -5.44, -4.38, 0.11, 4.86, 6.97, 7, 5.01, -1.15, -4.34, -5.72, -7, -7, -7, -6.55, -4.81, -3.07, 2.06, 6.18, 7, 7, 5.15, -0.35, -5.15, -6.98, -7, -6.59, -7, -7, -7, -6.76, -7, -6.95, -6.31, -5.33, -0.32, 4.59, 7, 7, 1.88, -4.09, -7, -7, -7, -7, -7, -1.74, 4.64, 6.08, 7,
];

/** Smooth in position, direction and bend, and never outside its control points. */
export const spread = (knots: number[], n: number) =>
  Array.from({ length: n }, (_, i) => {
    const f = (i / n) * knots.length;
    const k = Math.floor(f);
    const t = f - k;
    const at = (d: number) => knots[(k + d + knots.length) % knots.length];
    return ((1 - t) ** 3 * at(-1) + (3 * t ** 3 - 6 * t * t + 4) * at(0) + (-3 * t ** 3 + 3 * t * t + 3 * t + 1) * at(1) + t ** 3 * at(2)) / 6;
  });

/** A closed line set to one side of another. */
export const beside = (road: Point[], shift: number[]): Point[] =>
  road.map((p, i) => {
    const a = road[(i - 1 + road.length) % road.length];
    const b = road[(i + 1) % road.length];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: p.x - ((b.y - a.y) / l) * shift[i], y: p.y + ((b.x - a.x) / l) * shift[i] };
  });

/** The same closed line, with its points evenly spaced. */
export const even = (line: Point[], n: number) => {
  const far = [0];
  for (let i = 0; i < line.length; i++) {
    const q = line[(i + 1) % line.length];
    far.push(far[i] + Math.hypot(q.x - line[i].x, q.y - line[i].y));
  }
  const length = far[line.length];
  let j = 0;
  const points = Array.from({ length: n }, (_, i) => {
    const d = (i / n) * length;
    while (far[j + 1] < d) j++;
    const t = (d - far[j]) / (far[j + 1] - far[j]);
    const q = line[(j + 1) % line.length];
    return { x: line[j].x + (q.x - line[j].x) * t, y: line[j].y + (q.y - line[j].y) * t };
  });
  return { points, length };
};
