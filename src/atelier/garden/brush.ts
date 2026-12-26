/** A line drawn with one loaded brush: thick, a little uneven, thin at both ends. */
export type P = { x: number; y: number };

/** `at` gives points along the way, `i` counting up from 0. Returns a filled outline. */
export const brush = (at: (i: number) => P, count: number, wide: number, side = 0) => {
  const left: string[] = [];
  const back: string[] = [];
  for (let i = 0; i <= count; i++) {
    const p = at(i);
    const q = at(i + 1);
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const n = [-(q.y - p.y) / l, (q.x - p.x) / l];
    const t = i / count;
    const ends = Math.min(1, 0.4 + i * 0.1) * Math.min(1, 0.22 + (count - i) * 0.06);
    // Pressure rises and falls slowly; the hairs add a finer edge.
    const w = wide * (0.84 + 0.2 * Math.sin(t * 8 + 0.6) + 0.1 * Math.sin(t * 21)) * ends;
    const rough = (s: number) => (Math.sin(i * 1.7 + s) + Math.sin(i * 0.61 + s * 3)) * wide * 0.035;
    const put = (d: number) => `${(p.x + n[0] * d).toFixed(1)} ${(p.y + n[1] * d).toFixed(1)}`;
    left.push(put(side + w + rough(1)));
    back.unshift(put(side - w - rough(4)));
  }
  return `M${left.join("L")}L${back.join("L")}Z`;
};
