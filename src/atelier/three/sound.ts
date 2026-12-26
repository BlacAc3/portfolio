/** Small mechanical sounds, made in code. Silent until the visitor asks for them. */
const KEY = "atelier-sound";

let on = false;
try {
  on = localStorage.getItem(KEY) === "on";
} catch {
  /* Private windows may refuse. */
}
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;

export const soundOn = () => on;

export const setSound = (next: boolean) => {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    /* The choice then lasts for this visit. */
  }
  if (!next) ctx?.suspend();
};

const ready = () => {
  if (!on || document.hidden) return null;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

/** A burst of filtered noise: the crack of two parts meeting. */
const tick = (at: number, freq: number, q: number, level: number, length: number) => {
  const s = ctx!.createBufferSource();
  s.buffer = noise;
  const f = ctx!.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0008, at + length);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 0.5, length + 0.02);
};

/** The body of a part ringing after it is struck. */
const ring = (at: number, freq: number, level: number, length: number, type: OscillatorType = "sine") => {
  const o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.frequency.exponentialRampToValueAtTime(freq * 0.82, at + length);
  const g = ctx!.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0008, at + length);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + length + 0.02);
};

/** A light part finding its place: `weight` 0 to 1. */
export const click = (weight = 0.5) => {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.002;
  tick(t, 3400 - weight * 1500, 2.2, 0.5 + weight * 0.5, 0.03 + weight * 0.02);
  ring(t, 1900 - weight * 900, 0.10 + weight * 0.08, 0.07 + weight * 0.05);
};

/** A heavy part seating against metal. */
export const clunk = () => {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.002;
  tick(t, 900, 1.1, 1.1, 0.07);
  tick(t + 0.018, 2600, 2, 0.5, 0.04);
  ring(t, 150, 0.5, 0.16);
  ring(t, 620, 0.13, 0.12, "triangle");
};

/** Wood on wood, or hollow bamboo on stone when heavy. */
export const knock = (weight = 0.5) => {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.002;
  tick(t, 1500 - weight * 700, 1.4, 0.45 + weight * 0.4, 0.035);
  ring(t, 760 - weight * 380, 0.3 + weight * 0.25, 0.07 + weight * 0.09);
  ring(t, (760 - weight * 380) * 2.32, 0.09, 0.05);
};

/** Thin glass, struck lightly: uneven overtones that die at different rates. */
export const chime = (level = 0.6) => {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.002;
  [[2310, 0.2, 1.7], [4120, 0.1, 1.0], [6240, 0.06, 0.6], [2322, 0.12, 1.4]].forEach(([f, l, d]) => {
    const o = c.createOscillator();
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(l * level, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.02);
  });
};

/** A drop or a small pour landing. */
export const drop = (level = 0.3) => {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + Math.random() * 0.02;
  const f = 700 + Math.random() * 900;
  const o = c.createOscillator();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.05);
  const g = c.createGain();
  g.gain.setValueAtTime(level * 0.35, t);
  g.gain.exponentialRampToValueAtTime(0.0006, t + 0.07);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.09);
};

/** A sound that lasts while something moves. `level` 0 stops it. */
export const hum = (kind: "tyre" | "engine") => {
  let src: { set: (speed: number, level: number) => void; stop: () => void } | null = null;
  const start = () => {
    const c = ready();
    if (!c) return null;
    const g = c.createGain();
    g.gain.value = 0;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    g.connect(out);
    f.connect(g);
    const parts: AudioScheduledSourceNode[] = [];
    const oscs: [OscillatorNode, number][] = [];
    if (kind === "tyre") {
      const s = c.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      s.connect(f);
      parts.push(s);
    } else
      for (const [ratio, level, type] of [[1, 0.5, "sawtooth"], [0.5, 0.4, "triangle"], [1.503, 0.18, "sawtooth"], [3, 0.08, "square"]] as const) {
        const o = c.createOscillator();
        o.type = type;
        const og = c.createGain();
        og.gain.value = level;
        o.connect(og).connect(f);
        oscs.push([o, ratio]);
        parts.push(o);
      }
    parts.forEach((p) => p.start());
    return {
      set: (speed: number, level: number) => {
        const t = c.currentTime;
        g.gain.setTargetAtTime(level, t, 0.05);
        f.frequency.setTargetAtTime(kind === "tyre" ? 180 + speed * 900 : 260 + speed * 2600, t, 0.05);
        oscs.forEach(([o, ratio]) => o.frequency.setTargetAtTime((38 + speed * 210) * ratio, t, 0.03));
      },
      stop: () => {
        g.gain.setTargetAtTime(0, c.currentTime, 0.06);
        parts.forEach((p) => p.stop(c.currentTime + 0.4));
      },
    };
  };
  return (speed: number, level: number) => {
    if (level < 0.002 || !on) {
      src?.stop();
      src = null;
      return;
    }
    src ??= start();
    src?.set(speed, level);
  };
};

/** A light tap in the hand, on phones that allow it. */
export const tap = (ms = 8) => {
  if (matchMedia("(pointer: coarse)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(ms);
};
