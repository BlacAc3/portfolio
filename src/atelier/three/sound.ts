import { engineTake, roomTake, type Take } from "./v12";

/** The site's one sound: the engine, started by its button. Silent until the visitor asks for it. */
const KEY = "atelier-sound";

let on = false;
try {
  on = localStorage.getItem(KEY) === "on";
} catch {
  /* Private windows may refuse. */
}
let ctx: AudioContext | null = null;
let out: GainNode;
let room: ConvolverNode;
let engine: AudioBuffer | null = null;
let running: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

export const soundOn = () => on;

export const setSound = (next: boolean) => {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {
    /* The choice then lasts for this visit. */
  }
  if (!next) stopEngine();
};

const buffer = (take: Take) => {
  const b = ctx!.createBuffer(2, take[0].length, ctx!.sampleRate);
  take.forEach((s, i) => b.copyToChannel(s, i));
  return b;
};

const ready = () => {
  if (!on || document.hidden) return null;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.3;
    out.connect(ctx.destination);
    room = ctx.createConvolver();
    room.normalize = false;
    room.buffer = buffer(roomTake(ctx.sampleRate));
    const echo = ctx.createGain();
    echo.gain.value = 0.22;
    room.connect(echo).connect(out);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

/** Works the engine out before it is needed, so that a press is answered at once. */
export const warmEngine = () => {
  if (ready()) engine ??= buffer(engineTake(ctx!.sampleRate, 31));
};

export const stopEngine = () => {
  if (!running || !ctx) return;
  running.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  running.source.stop(ctx.currentTime + 0.3);
  running = null;
};

/** Cranks, catches, flares, idles and dies away. */
export const startEngine = () => {
  const c = ready();
  if (!c) return;
  stopEngine();
  warmEngine();
  const source = c.createBufferSource();
  source.buffer = engine;
  const gain = c.createGain();
  source.connect(gain);
  gain.connect(out);
  gain.connect(room);
  source.start();
  running = { source, gain };
};

/** A light tap in the hand, on phones that allow it. */
export const tap = (ms = 8) => {
  if (matchMedia("(pointer: coarse)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(ms);
};
