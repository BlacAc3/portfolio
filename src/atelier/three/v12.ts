/** A V12 starting, worked out sample by sample. Pure sums, so it can be checked outside a browser. */
export type Take = [left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>];

const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const blank = (seconds: number, rate: number): Take => [new Float32Array(Math.ceil(seconds * rate)), new Float32Array(Math.ceil(seconds * rate))];

const level = (take: Take, peak: number) => {
  let top = 0;
  for (const s of take) for (const v of s) top = Math.max(top, Math.abs(v));
  for (const s of take) for (let i = 0; i < s.length; i++) s[i] *= peak / (top || 1);
  return take;
};

/** How long the engine runs after a press, in seconds. */
export const RUN = 4.2;

/** Revs a minute after the press: cranked over, it catches, flares and settles. */
export const revsAt = (t: number) => {
  if (t < 0.62) return 230 * Math.min(1, t / 0.12);
  const s = t - 0.62;
  return 1050 + 3500 * (1 - Math.exp(-s * 11)) * Math.exp(-(Math.max(0, s - 0.16) * 3.6)) + 25 * Math.sin(s * 9);
};

/**
 * A V12 starting. Each cylinder is one pulse of pressure, none quite like the
 * next, sent down its own bank's exhaust, where it echoes from the open end.
 */
export const engineTake = (rate: number, seed: number): Take => {
  const take = blank(RUN, rate);
  const n = take[0].length;
  const r = dice(seed);
  const each = Array.from({ length: 12 }, () => [0.82 + r() * 0.36, (r() - 0.5) * 0.09]);
  const banks = [0.0061, 0.0067].map((s) => ({ pipe: new Float32Array(Math.round(s * rate)), i: 0, tone: 0, air: 0, warm: 0, push: 0, size: 0, hiss: 0, dc: 0 }));
  let turn = 0;
  let last = -1;
  let whine = 0;
  let mesh = 0;
  const near = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / rate);
  const soft = near(2600);
  const deep = near(26);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const rpm = revsAt(t);
    const lit = t > 0.62;
    // Harder work opens the sound up.
    const load = lit ? Math.min(1, Math.max(0, (rpm - 1000) / 3300)) : 0;
    turn += (rpm / 60 / rate) * 6;
    const k = Math.floor(turn + each[Math.floor(turn) % 12][1]);
    if (k !== last) {
      last = k;
      const b = banks[k % 2];
      // The first few firings are uneven, as the fuel arrives.
      const catching = lit && t < 0.8 ? 0.6 + r() * 0.8 : 1;
      b.size = lit ? each[((k % 12) + 12) % 12][0] * catching * (0.62 + load * 0.5) * (0.94 + r() * 0.12) : 0.1;
      b.push = 1;
    }
    const length = Math.min(0.0042, 11 / rpm);
    const fall = Math.exp(-1 / (length * rate));
    const open = near(420 + load * 2900);
    let sum = 0;
    const outs = banks.map((b) => {
      b.push *= fall;
      b.hiss += soft * (r() * 2 - 1 - b.hiss);
      const puff = b.size * b.push * (1 + b.hiss * (0.35 + load * 0.5));
      const back = b.pipe[b.i];
      b.tone += near(1500 + load * 1800) * (back - b.tone);
      const v = puff - b.tone * 0.56;
      b.pipe[b.i] = v;
      b.i = (b.i + 1) % b.pipe.length;
      b.dc += deep * (v - b.dc);
      b.warm += open * (v - b.dc - b.warm);
      b.air += open * (b.warm - b.air);
      const x = Math.tanh((b.air * 1.5 + (v - b.dc) * load * 0.16) * 1.35);
      sum += x;
      return x;
    });
    // The starter motor: a geared whine that labours against each compression.
    let crank = 0;
    const c = t < 0.6 ? Math.min(1, t / 0.03) : Math.exp(-(t - 0.6) * 22);
    if (c > 0.001) {
      const labour = 0.5 + 0.5 * Math.cos(turn * 2 * Math.PI);
      whine += (2 * Math.PI * (455 - labour * 46)) / rate;
      mesh += 0.25 * (r() * 2 - 1 - mesh);
      crank = c * (0.55 + 0.45 * labour) * (Math.sin(whine) * 0.1 + Math.sin(whine * 2.01) * 0.075 + Math.sin(whine * 3.98) * 0.04 + mesh * 0.15);
    }
    const end = Math.min(1, Math.max(0, (RUN - 0.05 - t) / 0.95));
    const ease = end * end * (3 - 2 * end);
    take[0][i] = (outs[0] * 0.72 + sum * 0.14 + crank) * ease;
    take[1][i] = (outs[1] * 0.72 + sum * 0.14 + crank) * ease;
  }
  return level(take, 0.9);
};

/** A small workshop with hard walls: a few early returns, then a short, darkening tail. */
export const roomTake = (rate: number): Take => {
  const take = blank(0.55, rate);
  const r = dice(4211);
  take.forEach((s, side) => {
    for (const [ms, k] of [[7.1, 0.5], [11.9, 0.36], [17.3, 0.3], [23.9, 0.2]]) s[Math.floor(((ms + side * 1.3) / 1000) * rate)] += k;
    let x = 0;
    for (let i = Math.floor(0.012 * rate); i < s.length; i++) {
      const t = i / rate;
      x += (0.6 * Math.exp(-t * 5) + 0.06) * (r() * 2 - 1 - x);
      s[i] += x * 0.16 * Math.exp(-t * 12.5);
    }
  });
  return take;
};
