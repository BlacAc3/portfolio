import { useEffect, useRef } from "react";
import { onFrame, reducedMotion, wake } from "./loop";
import { useStyle } from "./style";

/**
 * Sparks (pit lane) or leaves (garden). Both answer to the same calls, so the
 * page does not need to know which one is showing.
 */
interface Contact {
  x: number;
  y: number;
  /** Direction the sparks are thrown, in radians; y points down. */
  dir: number;
  spread: number;
  speed: number;
  count: number;
  /** Ground they skip along. Left out, they simply fall. */
  floor?: number;
  /** Seen from above, on a road running down the page: sparks also rise off it. */
  road?: boolean;
  /** How far the car moved during this frame; sparks start all along it. */
  trail?: number;
}

let emit: ((c: Contact) => void) | null = null;

/** Something touched something else. */
export const strike = (c: Contact) => {
  emit?.(c);
  wake();
};

interface Spark {
  /** Where it is over the ground, and how high above it. Up is up the screen. */
  x: number;
  y: number;
  h: number;
  vx: number;
  vy: number;
  vh: number;
  age: number;
  life: number;
  size: number;
  /** False for sparks with nothing under them. */
  ground: boolean;
  bounces: number;
  splits: boolean;
}

/** Hot titanium: brilliant white almost to the end, then straw, amber and out. */
const HEAT = [
  [0, 255, 255, 255],
  [0.4, 255, 249, 232],
  [0.62, 255, 214, 138],
  [0.82, 255, 138, 48],
  [1, 150, 34, 8],
];
const heat = (t: number) => {
  const i = Math.max(1, HEAT.findIndex((h) => h[0] >= t));
  const [a, b] = [HEAT[i - 1], HEAT[i]];
  const k = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k)).join();
};

/** A camera's open shutter: how long a moving spark is smeared over. */
const SHUTTER = 1 / 55;
const GRAVITY = 1500;

const sparks = () => {
  const all: Spark[] = [];
  const max = innerWidth < 720 ? 120 : 250;

  // Light thrown on the road, drawn once and reused.
  const glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  const g = glow.getContext("2d")!;
  const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, "rgba(255,214,150,1)");
  soft.addColorStop(0.35, "rgba(255,170,90,.34)");
  soft.addColorStop(1, "rgba(255,140,60,0)");
  g.fillStyle = soft;
  g.fillRect(0, 0, 64, 64);
  const scrape = { x: 0, y: 0, power: 0 };

  return {
    emit(c: Contact) {
      if (c.road) {
        scrape.x = c.x;
        scrape.y = c.y;
        scrape.power = Math.min(1, scrape.power + 0.25);
      }
      for (let i = 0; i < c.count && all.length < max; i++) {
        // Most stay low and slow; a few fly high and fast.
        const lift = Math.pow(Math.random(), 2.2);
        const a = c.dir + (Math.random() - 0.5) * c.spread * (0.4 + lift);
        const v = c.speed * (0.25 + 0.95 * Math.random() * (0.5 + 0.5 * lift));
        const up = c.road ? 40 + 330 * lift : -Math.sin(a) * v;
        // Struck at different moments within the frame, so they never line up.
        const early = Math.random() / 60;
        all.push({
          x: c.x + (Math.random() - 0.5) * 8 + Math.cos(a) * v * early,
          y: c.floor ?? c.y + (c.road ? (Math.random() - 0.5) * 16 - (c.trail ?? 0) * Math.random() : 0),
          h: (c.floor === undefined ? 0 : c.floor - c.y) + up * early,
          vx: Math.cos(a) * v,
          vy: c.road ? Math.sin(a) * v : 0,
          vh: up,
          age: 0,
          life: 0.2 + Math.random() * 0.65,
          size: 0.6 + Math.random() * 1.1,
          ground: c.road || c.floor !== undefined,
          bounces: 0,
          splits: Math.random() < 0.12,
        });
      }
    },
    draw(ctx: CanvasRenderingContext2D, dt: number, scrolled: number) {
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const passing = Math.max(-6000, Math.min(6000, scrolled / dt));
      if (scrape.power > 0.01) {
        const r = 46 + 26 * scrape.power;
        ctx.globalAlpha = 0.34 * scrape.power;
        ctx.drawImage(glow, scrape.x - r, scrape.y - r * 1.5, r * 2, r * 3);
        ctx.globalAlpha = 1;
        scrape.power *= Math.exp(-dt * 7);
      } else scrape.power = 0;

      for (let i = all.length - 1; i >= 0; i--) {
        const p = all[i];
        p.age += dt;
        const t = p.age / p.life;
        if (p.splits && t > 0.72) {
          // Some burst as they burn out.
          p.splits = false;
          for (let n = 0; n < 4 && all.length < max; n++) {
            const a = Math.random() * 6.283;
            const v = 70 + Math.random() * 150;
            all.push({ ...p, vx: p.vx * 0.4 + Math.cos(a) * v, vh: p.vh * 0.4 + Math.sin(a) * v, vy: p.vy * 0.6, age: 0, life: 0.07 + Math.random() * 0.11, size: p.size * 0.55 });
          }
        }
        if (t >= 1) {
          all.splice(i, 1);
          continue;
        }
        // Air slows light flecks most, and fast ones more than slow ones.
        const v = Math.hypot(p.vx, p.vy, p.vh);
        const drag = Math.exp(-dt * (1.1 + v / 900) * (1 / p.size + 0.35));
        p.vx *= drag;
        p.vy *= drag;
        p.vh = p.vh * drag - GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt - scrolled;
        p.h += p.vh * dt;
        if (p.ground && p.h < 0) {
          p.h = 0;
          const grip = 0.62 + Math.random() * 0.25;
          p.vx = p.vx * grip + (Math.random() - 0.5) * 40;
          p.vy *= grip;
          // Two or three hops, then it skids.
          p.vh = p.bounces++ < 3 ? -p.vh * (0.25 + Math.random() * 0.2) : 0;
          p.size *= 0.9;
        }
        const x0 = p.x - p.vx * SHUTTER;
        const y1 = p.y - p.h;
        let y0 = y1 - (p.vy - passing - p.vh) * SHUTTER;
        if (p.ground && !p.vy) y0 = Math.min(y0, p.y);
        const rgb = heat(t);
        const fade = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        if (p.ground && p.h < 26 && i % 3 === 0) {
          const r = 12 + p.h * 0.5;
          ctx.globalAlpha = 0.10 * fade * (1 - p.h / 26);
          ctx.drawImage(glow, p.x - r, p.y - r * 0.6, r * 2, r * 1.2);
          ctx.globalAlpha = 1;
        }
        // A long streak spreads the same light thinner.
        const thin = Math.min(1, 26 / Math.max(26, Math.hypot(p.x - x0, y1 - y0))) ** 0.35;
        for (const [w, a] of [
          [p.size * 5.5, 0.1 * (1 - t) * thin],
          [p.size * (1.3 - t * 0.6), 0.95 * fade * thin],
        ]) {
          ctx.strokeStyle = `rgba(${rgb},${a})`;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(p.x, y1);
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      return all.length > 0 || scrape.power > 0;
    },
  };
};

/** Which edge sparks fly along: the side of the screen the cursor, or last touch, is on. */
let side = 1;
for (const type of ["pointermove", "pointerdown", "wheel"] as const)
  window.addEventListener(type, (e) => (side = e.clientX < innerWidth / 2 ? -1 : 1), { passive: true });

/**
 * The page is a road and the car runs along one edge of it, down or up
 * with the scroll. Going quickly enough makes its floor touch, in uneven bursts, as bumps would.
 */
const scraper = () => {
  let y = scrollY;
  /** Pixels a second; negative when driving up the page. */
  let velocity = 0;
  let way = 1;
  let touching = false;
  let left = 0;
  let owed = 0;
  return (dt: number) => {
    const moved = scrollY - y;
    y = scrollY;
    // Links and page changes jump; that is not driving.
    const now = Math.abs(moved) > innerHeight * 0.9 ? 0 : moved / dt;
    velocity += (now - velocity) * (1 - Math.exp(-dt * 20));
    const speed = Math.abs(velocity);
    if (speed < 60) {
      touching = false;
      left = 0;
      return speed > 1;
    }
    way = velocity < 0 ? -1 : 1;
    // Creeping is silent; any proper scroll sparks, harder the faster it goes.
    if (speed < 110) return true;
    const push = Math.min(1, speed / 2400);
    left -= dt;
    if (left <= 0) {
      touching = !touching;
      left = touching ? 0.07 + Math.random() * (0.10 + 0.22 * push) : 0.04 + Math.random() * (0.20 - 0.12 * push);
    }
    if (!touching) return true;
    const small = innerWidth < 720;
    owed += dt * (90 + 320 * push) * (small ? 0.5 : 1);
    const count = Math.floor(owed);
    owed -= count;
    const edge = document.documentElement.clientWidth;
    // Flecks leave with some of the car's speed; the air stops them and they fall behind.
    if (count)
      strike({ x: side < 0 ? 5 : edge - 5, y: innerHeight * (0.5 + way * 0.24 + 0.05 * Math.sin(y * 0.004)), dir: way * (Math.PI / 2 + side * (small ? 0.12 : 0.3)), spread: small ? 0.35 : 0.8, speed: 260 + Math.min(speed, 3200) * 0.36, count, road: true, trail: velocity * dt });
    return true;
  };
};

interface Leaf {
  x: number;
  y: number;
  /** Nearness: near ones are larger, faster and softer. */
  z: number;
  phase: number;
  spin: number;
  roll: number;
  turn: number;
  gust: number;
  curl: number;
  hue: number;
}

/** Face and paler back of a young, a grown and a turning leaf. */
const GREENS = [
  ["#7f9a44", "#5f7d33", "#b9c78c"],
  ["#5d7a3a", "#42602d", "#9fb07f"],
  ["#a8a04a", "#868038", "#cfc993"],
];

/** A few bamboo leaves on the same breeze that moves the shadows. */
const leaves = () => {
  const make = (y = Math.random() * innerHeight): Leaf => ({
    x: Math.random() * innerWidth,
    y,
    z: 0.6 + Math.random() * 0.75,
    phase: Math.random() * 7,
    spin: Math.random() * 6.3,
    roll: Math.random() * 6.3,
    turn: (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.35),
    gust: 0,
    curl: (Math.random() - 0.5) * 0.5,
    hue: Math.random() < 0.55 ? 0 : Math.random() < 0.75 ? 1 : 2,
  });
  const all = Array.from({ length: innerWidth < 720 ? 2 : 4 }, () => make());
  return {
    emit(c: Contact) {
      // A landing sheet moves the air: leaves nearby lift and drift away.
      for (const p of all) {
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        p.gust += Math.cos(c.dir) * c.count * 3 * Math.exp(-d / 420);
      }
    },
    draw(ctx: CanvasRenderingContext2D, dt: number, scrolled: number, now: number) {
      for (const p of all) {
        const t = now / 1000 + p.phase;
        p.gust *= Math.exp(-dt * 1.1);
        // It slides along its own length, first one way and then the other, as flat leaves do.
        const sway = Math.sin(t * 0.8) * 42 + Math.sin(t * 0.31) * 20;
        p.x += (sway + p.gust + 10) * dt * p.z;
        p.y += (25 + 15 * Math.abs(Math.cos(t * 0.8)) - Math.abs(p.gust) * 0.25) * dt * p.z - scrolled * 0.35 * p.z;
        p.spin += p.turn * dt;
        p.roll += dt * (0.55 + Math.abs(p.gust) * 0.01);
        if (p.y > innerHeight + 50) Object.assign(p, make(-40));
        if (p.y < -60) p.y = innerHeight + 40;
        if (p.x < -60) p.x = innerWidth + 50;
        if (p.x > innerWidth + 60) p.x = -50;
        const L = 27 * p.z;
        const face = Math.cos(p.roll);
        const w = L * 0.17 * Math.max(Math.abs(face), 0.14);
        const bend = L * (p.curl + 0.12 * Math.sin(t * 0.8));
        const [mid, edge, back] = GREENS[p.hue];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin + sway * 0.009);
        const half = (s: number) => {
          ctx.beginPath();
          ctx.moveTo(-L, 0);
          ctx.bezierCurveTo(-L * 0.5, bend * 0.5 + s * w * 1.25, L * 0.25, bend + s * w * 1.05, L, bend * 0.3);
          ctx.bezierCurveTo(L * 0.25, bend, -L * 0.5, bend * 0.5, -L, 0);
          ctx.fill();
        };
        // The two halves of the blade meet at the rib and catch the light differently.
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = face < 0 ? back : mid;
        half(-1);
        ctx.fillStyle = face < 0 ? mid : edge;
        half(1);
        ctx.strokeStyle = face < 0 ? edge : back;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 0.55 * p.z;
        ctx.beginPath();
        ctx.moveTo(-L * 1.12, -L * 0.03);
        ctx.quadraticCurveTo(0, bend * 0.9, L * 0.94, bend * 0.32);
        ctx.stroke();
        // Long parallel veins, barely there.
        ctx.globalAlpha = 0.2;
        for (const s of [-0.5, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(-L * 0.85, 0);
          ctx.bezierCurveTo(-L * 0.4, bend * 0.5 + s * w * 1.1, L * 0.3, bend + s * w * 0.9, L * 0.85, bend * 0.4);
          ctx.stroke();
        }
        ctx.restore();
      }
      return true;
    },
  };
};

const Particles = () => {
  const { style } = useStyle();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const kind = style === "garden" ? leaves() : sparks();
    emit = kind.emit;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener("resize", size);
    const scrape = style === "garden" ? null : scraper();
    let y = scrollY;
    const stop = onFrame((now, dt) => {
      const scrolled = scrollY - y;
      y = scrollY;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      // A page change jumps to the top; that is not a scroll.
      const driving = scrape?.(dt) ?? false;
      return kind.draw(ctx, dt, Math.abs(scrolled) > innerHeight ? 0 : scrolled, now) || driving;
    });
    return () => {
      emit = null;
      stop();
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      window.removeEventListener("resize", size);
    };
  }, [style]);
  return <canvas ref={ref} className="particles" aria-hidden="true" />;
};

export default Particles;
