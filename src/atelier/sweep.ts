import type { Style } from "./content";
import { compile } from "./gl/engine";
import { alone } from "./loop";
import { sparks } from "./particles";

/**
 * Changing mode. Into light, a wide, flat brush is drawn across the page. The
 * page changes underneath it, and it leaves a few streaks of white with bare
 * gaps between the bristles, which stay where they are laid and then clear, so
 * the screen is never white. Into dark, a racing car crosses at speed
 * and the pit lane opens out in the air behind it. The browser holds a picture
 * of the old page while a mask uncovers the new one, so every page changes the
 * same way. The marks and the car are made by design/wipe.py and
 * design/models.
 */
const FILES: Record<Style, string[]> = {
  garden: ["brush", "touch", "dry", "paint"],
  pitlane: ["wake", "car"],
};
const url = (name: string) => `/wipe/${name}.webp`;

const pictures = new Map<string, HTMLImageElement>();
const loading = new Map<Style, Promise<unknown>>();

const load = async (name: string) => {
  const img = new Image();
  img.src = url(name);
  await img.decode();
  pictures.set(name, img);
  // Kept in use by a hidden element, so that it is decoded when it is wanted.
  const keep = document.createElement("i");
  keep.setAttribute("aria-hidden", "true");
  keep.style.cssText = `position:fixed;top:0;left:0;width:1px;height:1px;opacity:.001;pointer-events:none;background:url(${img.src})`;
  document.body.append(keep);
};

/** Fetches what the change into `next` needs. */
export const ready = (next: Style) => {
  const going =
    loading.get(next) ??
    Promise.all(FILES[next].map(load)).then(() => {
      compile(next === "garden" ? "garden" : "studio");
    });
  loading.set(next, going);
  // Offline just now: try again next time.
  going.catch(() => loading.delete(next));
  return going;
};

export const canSweep = () => "startViewTransition" in document && CSS.supports("mask-composite", "intersect");

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** One way of uncovering the page. Moments run from the start, 0, to the end, 1. */
interface Sweep {
  /** Milliseconds. */
  time: number;
  /** The mask that uncovers the new page, without positions, and where its layers lie at each moment. */
  mask: string;
  at: (k: number) => string;
  /** A coat of paint over both pages, with a mask of its own. */
  paint?: { mask: string; at: (k: number) => string };
  /** The tool that does it: a picture, its size and height on the page, and how it is held at each moment. */
  tool?: { image: string; wide: number; tall: number; top: number; at: (k: number) => string };
  /** Drawn over everything. `s` is seconds since the start, `dt` since the last frame. */
  draw?: (ctx: CanvasRenderingContext2D, s: number, dt: number) => void;
}

const R = Math.random;

/** Where the white clears: a slope with no start or end that the eye can find. */
const clearing = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return `rgb(0 0 0 / ${(t * t * t * (t * (6 * t - 15) + 10)).toFixed(3)}) ${(40 + 20 * t).toFixed(2)}%`;
}).join();

const small = (w: number) => w < 720;

const brush = (w: number, h: number): Sweep => {
  // One long, even gesture: it gathers speed, and it slows down before it lifts.
  const gesture = (k: number) => 0.4 * k + 0.6 * (k * k * (3 - 2 * k));
  // A little taller than the screen, so the page always changes underneath it. The picture is 880 by 1660 with its shadow.
  const tall = h * 1.16;
  const broad = (tall * 880) / 1660;
  // Where the hair meets the page, from out of sight on the left until the last of the white has cleared.
  const from = -broad - 20;
  const touch = (k: number) => from + gesture(k) * (w * 1.5 - from);
  const x = (k: number, behind: number) => `${Math.min(0, Math.max(-1.5 * w, touch(k) - behind)).toFixed(1)}px 0px`;
  // Bristle marks keep their shape on a tall screen instead of being squeezed.
  const across = Math.max(w, h * 1.25);
  const layer = (image: string, size: number, how: string) => `${image} 0 0/${size.toFixed(1)}px 100% no-repeat ${how}`;
  const touching = layer(`url(${url("touch")})`, w * 1.5, "add");
  return {
    time: small(w) ? 1700 : 2000,
    // Under the hair, just ahead of where the streaks come out.
    mask: touching,
    at: (k) => x(k, w - broad * 0.12),
    // Scanty streaks of white that clear behind the brush, so the screen is never white.
    paint: {
      mask: [layer(`linear-gradient(90deg,${clearing})`, w * 2.5, "intersect"), layer(`url(${url("dry")})`, across, "intersect"), touching].join(),
      at: (k) => `${x(k, w * 1.5)}, 0px 0px, ${x(k, w - broad * 0.09)}`,
    },
    tool: {
      image: url("brush"),
      wide: broad,
      tall,
      top: (h - tall) / 2 + tall * 0.012,
      // The wrist turns a little on the way across.
      at: (k) => `translate3d(${(touch(k) - broad * 0.02).toFixed(1)}px, ${(Math.sin(k * 5.2) * h * 0.008).toFixed(1)}px, 0) rotate(${(-1.1 + 2.2 * gesture(k)).toFixed(3)}deg)`,
    },
  };
};

const car = (w: number, h: number): Sweep => {
  const time = 1300;
  const phone = small(w);
  const long = phone ? w * 0.98 : Math.min(w * 0.5, 820);
  const tall = (long * 630) / 1740;
  const deep = w * (phone ? 1.5 : 0.95);
  const under = long * 0.36;
  // The nose starts just off the right edge; the end of the opening leaves by the left.
  const travel = w + long + deep;
  const nose = (k: number) => w + 8 - k * (travel + 12);
  const middle = h * 0.5;
  const fire = sparks();
  const picture = pictures.get("car")!;
  const shadow = document.createElement("canvas");
  shadow.width = 435;
  shadow.height = 190;
  const c = shadow.getContext("2d")!;
  c.filter = "blur(7px)";
  c.drawImage(picture, 14, 16, 407, 158);
  c.filter = "none";
  c.globalCompositeOperation = "source-in";
  c.fillStyle = "#000";
  c.fillRect(0, 0, 435, 190);
  const lines = Array.from({ length: phone ? 9 : 20 }, () => ({ y: (R() - 0.5) * 2, back: R() * 0.8, len: 0.12 + R() * 0.4, tint: 0.1 + R() * 0.3, wide: 0.5 + R() * 1.1 }));
  let owed = 0;
  return {
    time,
    // The solid part reaches from the opening past the right edge, right to the end.
    mask: `url(${url("wake")}) 0 0/${deep.toFixed(1)}px 100% no-repeat add,linear-gradient(#000,#000) 0 0/${(w + under + 40).toFixed(1)}px 100% no-repeat add`,
    at: (k) => {
      const x = nose(k) + long - under;
      return `${x.toFixed(1)}px 0px, ${(x + deep - 2).toFixed(1)}px 0px`;
    },
    draw: (ctx, s, dt) => {
      const k = (s * 1000) / time;
      const front = nose(k);
      const tail = front + long;
      const over = clamp((1 - k) / 0.18);
      // Its floor touches the road: sparks stream out behind and are left there.
      owed += front < w && tail > 0 ? dt * (phone ? 170 : 380) : 0;
      const n = Math.floor(owed);
      owed -= n;
      for (let i = 0; i < n; i++)
        fire.emit({ x: front + long * (0.72 + R() * 0.2), y: middle + (R() - 0.5) * tall * 0.4, dir: (R() - 0.5) * 0.5, spread: 0.7, speed: 500 + R() * 900, count: 1, road: true });
      ctx.lineCap = "round";
      // Rubber laid by the rear tyres.
      for (const side of [-1, 1]) {
        const g = ctx.createLinearGradient(tail - long * 0.17, 0, tail + deep * 0.7, 0);
        g.addColorStop(0, `rgb(0 0 0 / ${0.5 * over})`);
        g.addColorStop(1, "rgb(0 0 0 / 0)");
        ctx.fillStyle = g;
        ctx.fillRect(tail - long * 0.17, middle + side * tall * 0.364 - tall * 0.08, long * 0.17 + deep * 0.7, tall * 0.16);
      }
      // Air pulled into lines, and the tail light drawn out by the open shutter.
      for (const l of lines) {
        const x = tail - long * 0.3 + l.back * deep * 0.6;
        const y = middle + l.y * (tall * 0.5 + (x - tail) * 0.24);
        const g = ctx.createLinearGradient(x, 0, x + l.len * w, 0);
        g.addColorStop(0, "rgb(255 246 232 / 0)");
        g.addColorStop(0.2, `rgb(255 246 232 / ${l.tint * over})`);
        g.addColorStop(1, "rgb(255 246 232 / 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, l.len * w, l.wide);
      }
      const glow = ctx.createLinearGradient(tail - long * 0.06, 0, tail + deep * 0.55, 0);
      glow.addColorStop(0, `rgb(255 52 30 / ${0.95 * over})`);
      glow.addColorStop(0.3, `rgb(255 38 20 / ${0.34 * over})`);
      glow.addColorStop(1, "rgb(255 30 16 / 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(tail - long * 0.06, middle - tall * 0.022, deep * 0.55, tall * 0.044);
      fire.draw(ctx, Math.max(dt, 0.001), 0);
      if (tail < -40) return;
      // The camera follows the car almost, not quite: crisp, with a little smear behind.
      const y = middle - tall / 2 + Math.sin(s * 90) * 0.7;
      ctx.save();
      ctx.scale(-1, 1);
      ctx.globalAlpha = 0.5;
      ctx.drawImage(shadow, -(tail + long * 0.045), y + tall * 0.02, long * 1.07, tall * 1.2);
      for (let back = 40; back > 0; back -= 3) {
        ctx.globalAlpha = 0.16 * (1 - back / 44) ** 1.5;
        ctx.drawImage(picture, -(tail + back), y, long, tall);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(picture, -tail, y, long, tall);
      ctx.restore();
    },
  };
};

/** Changes the page inside a sweep. `apply` swaps the layout; `drawn` resolves once it has been painted. */
export const sweep = async (next: Style, apply: () => void, drawn: () => Promise<void>) => {
  try {
    // On a slow connection the page changes without it rather than keep anyone waiting.
    await Promise.race([ready(next), new Promise((_, no) => setTimeout(no, 700))]);
  } catch {
    return apply();
  }
  const root = document.documentElement;
  const [w, h] = [innerWidth, innerHeight];
  const s = (next === "garden" ? brush : car)(w, h);
  const over = document.createElement("div");
  over.className = "sweep";
  over.setAttribute("aria-hidden", "true");
  const coat = document.createElement("i");
  if (s.paint) {
    coat.style.mask = s.paint.mask;
    coat.style.maskPosition = s.paint.at(0);
    over.append(coat);
  }
  const tool = document.createElement("img");
  if (s.tool) {
    tool.src = s.tool.image;
    tool.alt = "";
    Object.assign(tool.style, { width: `${s.tool.wide}px`, height: `${s.tool.tall}px`, top: `${s.tool.top}px`, transform: s.tool.at(0) });
    over.append(tool);
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  if (s.draw) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    over.append(canvas);
  }
  const sheet = document.createElement("style");
  sheet.textContent = `::view-transition-new(root){mask:${s.mask};mask-position:${s.at(0)}}`;
  let release = () => {};

  const t = document.startViewTransition(async () => {
    apply();
    root.classList.add("is-sweeping");
    document.head.append(sheet);
    document.body.append(over);
    // Everything else on the new page waits until it can be seen.
    release = alone(() => false);
    await drawn();
  });
  try {
    await t.ready;
    const along = (at: (k: number) => string) => Array.from({ length: 61 }, (_, i) => at(i / 60));
    const how = { duration: s.time, fill: "both" } as const;
    const run = root.animate({ maskPosition: along(s.at) }, { ...how, pseudoElement: "::view-transition-new(root)" });
    const all = [run];
    if (s.paint) all.push(coat.animate({ maskPosition: along(s.paint.at) }, how));
    if (s.tool) all.push(tool.animate({ transform: along(s.tool.at) }, how));
    // Started on the same instant, so nothing drifts apart.
    for (const a of all) a.startTime = document.timeline.currentTime;
    let was = 0;
    release();
    // One clock for the mask and the drawing, so the two never part.
    release = alone(() => {
      if (!s.draw) return false;
      const now = Number(run.currentTime ?? 0) / 1000;
      ctx.clearRect(0, 0, w, h);
      s.draw(ctx, now, now - was);
      was = now;
      return true;
    });
    await t.finished;
  } catch {
    // Interrupted, as when the window is resized: the new page is already in place.
    await t.finished.catch(() => {});
  } finally {
    release();
    sheet.remove();
    over.remove();
    root.classList.remove("is-sweeping");
  }
};
