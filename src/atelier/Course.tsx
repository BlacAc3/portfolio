import { useEffect, useMemo, useRef, useState } from "react";
import { beside, even, LOOP, REACH, SHIFT, spread as smooth } from "./line";
import { onFrame, reducedMotion, wake } from "./loop";
import { strike } from "./particles";
import { BRAKES, drive, onGrid, SPIN, survey, type Point } from "./race";
import { useStyle } from "./style";


const N = 420;

const sample = () => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", LOOP);
  const length = path.getTotalLength();
  const pts = Array.from({ length: N }, (_, i) => path.getPointAtLength((i / N) * length));
  // Zero is the start line, a little way along the drawn path.
  const line = Math.round((66 / length) * N);
  const at = (i: number) => pts[(((i + line) % N) + N) % N];
  return { length, at };
};

/** One loaded brush, once round and over its own start, running dry at the end. */
const brush = (at: (i: number) => DOMPoint, spread: number, from: number, to: number, side = 0) => {
  const left: string[] = [];
  const back: string[] = [];
  const count = Math.round((to - from) * 300);
  for (let i = 0; i <= count; i++) {
    const t = from + ((to - from) * i) / count;
    const k = Math.round(t * N);
    const p = at(k);
    const q = at(k + 2);
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const n = [-(q.y - p.y) / l, (q.x - p.x) / l];
    const ends = Math.min(1, 0.45 + i * 0.12) * Math.min(1, 0.3 + (count - i) * 0.1);
    const w = spread * (0.86 + 0.2 * Math.sin(t * 8 + 0.6) + 0.1 * Math.sin(t * 21)) * ends;
    const rough = (s: number) => (Math.sin(i * 1.7 + s) + Math.sin(i * 0.61 + s * 3)) * spread * 0.035;
    const put = (d: number) => `${(p.x + n[0] * d).toFixed(1)} ${(p.y + n[1] * d).toFixed(1)}`;
    left.push(put(side + w + rough(1)));
    back.unshift(put(side - w - rough(4)));
  }
  return `M${left.join("L")}L${back.join("L")}Z`;
};

const trail = (points: Point[], a: number, b: number) =>
  "M" + Array.from({ length: b - a + 1 }, (_, i) => points[(a + i) % N]).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L");

/** Stretches of the lap where something is true, as first and last points. */
const runs = (yes: (i: number) => boolean, least: number) => {
  const out: [number, number][] = [];
  let from = 0;
  while (from < N && yes(from)) from++;
  for (let i = from, open = -1; i <= from + N; i++) {
    const on = i < from + N && yes(i % N);
    if (on && open < 0) open = i;
    if (!on && open >= 0) {
      if (i - open >= least) out.push([open, i - 1]);
      open = -1;
    }
  }
  return out;
};

const bendOf = (points: Point[], i: number) => {
  const [a, b, c] = [points[(i + N - 5) % N], points[i], points[(i + 5) % N]];
  const turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
  return Math.atan2(Math.sin(turn), Math.cos(turn)) / 17;
};

const seconds = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`;

export const LagosTime = () => {
  const fmt = useMemo(() => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" }), []);
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 20_000);
    return () => clearInterval(id);
  }, [fmt]);
  return (
    <p className="lap">
      <span>In Lagos it is</span>
      <b>{now}</b>
    </p>
  );
};

const BEST = "atelier-best-lap-2";

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST)) || Infinity;
  } catch {
    return Infinity;
  }
};

/**
 * The circuit. The car laps by itself until somebody takes over: hold the
 * track, Space or W to go, let go to brake, Q for the autopilot. Keys count
 * only while the circuit is on screen; further down, Space scrolls the page.
 */
const Circuit = ({ started }: { started: boolean }) => {
  const box = useRef<HTMLButtonElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dot = useRef<SVGGElement>(null);
  const skid = useRef<SVGPathElement>(null);
  const clock = useRef<SVGTextElement>(null);
  const last = useRef<SVGTextElement>(null);
  const best = useRef<SVGTextElement>(null);
  const [playing, setPlaying] = useState(false);
  const [news, setNews] = useState("");
  const game = useRef({ playing: false, pedal: false, quiet: 0, since: 0, timed: true, held: new Set<string>(), car: onGrid() });

  const loop = useMemo(sample, []);
  const road = useMemo(() => {
    const middle = Array.from({ length: N }, (_, i) => loop.at(i));
    const shift = smooth(SHIFT, N);
    const line = even(beside(middle, shift), N);
    return { middle, shift, track: survey(line.points, line.length) };
  }, [loop]);
  const { track } = road;
  const art = useMemo(() => {
    // Kerbs go where the line uses all of the road, on that side only.
    const kerbs = runs((i) => Math.abs(road.shift[i]) > REACH * 0.8 && Math.abs(bendOf(road.middle, i)) + Math.abs(track.bend[i]) > 0.006, 9);
    const edge = beside(
      road.middle,
      road.shift.map((v) => Math.sign(v) * 14.4),
    );
    // Rubber goes down hardest where the car brakes.
    const brakes = runs((i) => track.plan[i] ** 2 - track.plan[(i + 1) % N] ** 2 > BRAKES * track.gap, 6);
    return {
      line: `${trail(track.points, 0, N - 1)}Z`,
      kerbs: kerbs.map(([a, b]) => trail(edge, a, b)),
      brakes: brakes.map(([a, b]) => trail(track.points, a, b)),
    };
  }, [road, track]);

  const begin = () => {
    const g = game.current;
    if (g.playing || !started) return;
    g.playing = true;
    g.quiet = 0;
    g.since = performance.now();
    // Taking over on the move: this lap is only a run-up to the line.
    g.timed = g.car.at === 0;
    const record = readBest();
    if (last.current) last.current.textContent = "";
    if (best.current) best.current.textContent = record < Infinity ? `Best ${seconds(record)}` : "";
    skid.current?.setAttribute("d", "");
    setPlaying(true);
    setNews("You are driving.");
    wake();
  };

  const finish = () => {
    const g = game.current;
    g.held.clear();
    g.pedal = false;
    if (!g.playing) return;
    g.playing = false;
    g.timed = false;
    // The autopilot carries on from here, except when nothing should move by itself.
    if (reducedMotion()) {
      g.car = onGrid();
      g.timed = true;
    }
    if (last.current) last.current.textContent = "";
    if (best.current) best.current.textContent = "";
    if (clock.current) clock.current.textContent = "";
    skid.current?.setAttribute("d", "");
    setPlaying(false);
    setNews("Autopilot is driving.");
    wake();
  };

  const press = (what: string, down: boolean) => {
    const g = game.current;
    if (down) {
      begin();
      g.held.add(what);
    } else g.held.delete(what);
    g.pedal = g.playing && g.held.size > 0;
    g.quiet = 0;
    wake();
  };

  const act = useRef({ press, finish });
  act.current = { press, finish };

  useEffect(() => {
    if (!started) return;
    const g = game.current;
    const calm = reducedMotion();
    let wide = 0;
    let turn = 0;
    let seen = true;
    let clear = false;
    let marks: string[] = [];
    let drawing = false;
    let laid = 0;
    let tail: [string, string] = ["", ""];

    const place = () => {
      const { car } = g;
      const f = car.at / track.gap;
      const i = Math.floor(f) % N;
      const p = track.points[i];
      const q = track.points[(i + 1) % N];
      const k = f - Math.floor(f);
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const x = p.x + (q.x - p.x) * k - Math.sin(a) * wide;
      const y = p.y + (q.y - p.y) * k + Math.cos(a) * wide;
      const nose = a + turn;
      dot.current?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((nose * 180) / Math.PI).toFixed(1)})`);
      return { x, y, a, nose };
    };
    place();

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      clear = e.intersectionRatio > 0.6;
      if (!clear) act.current.finish();
      wake();
    }, { threshold: [0, 0.6] });
    io.observe(svg.current!);

    const pedalOf = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "w" || key === " ") return key;
      // Up still scrolls, unless you are driving or already at the top.
      return key === "arrowup" && (g.playing || scrollY < 2) ? key : null;
    };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !clear) return;
      const on = e.target as HTMLElement;
      // Leave typing, open menus and other buttons alone.
      if (on.closest("input, textarea, select, [contenteditable]") || svg.current!.closest("[inert]") || document.querySelector("nav [aria-expanded='true'], header [aria-expanded='true']")) return;
      if (g.playing && (e.key.toLowerCase() === "q" || e.key === "Escape")) return act.current.finish();
      const key = pedalOf(e);
      if (!key || (key === " " && on !== box.current && on.closest("a, button, summary, [role=button]"))) return;
      e.preventDefault();
      if (e.repeat) return;
      delete box.current!.dataset.by;
      box.current!.focus({ preventScroll: true });
      act.current.press(key, true);
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      // A button would also take the end of a Space press as a click.
      if (key === " " && e.target === box.current) e.preventDefault();
      if (g.held.has(key)) act.current.press(key, false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const stop = onFrame((_, dt) => {
      if (!seen || (calm && !g.playing)) {
        if (seen) place();
        return false;
      }
      const { car } = g;
      const mine = g.playing;
      if (mine && !g.pedal && car.speed < 1 && car.spin === 0) {
        g.quiet += dt;
        // Walked away: the car goes back to driving itself.
        if (g.quiet > 6) {
          act.current.finish();
          return true;
        }
      }
      // The clock waits for the first press.
      const waiting = mine && !g.pedal && car.at === 0 && car.speed === 0;
      const event = waiting ? {} : drive(car, track, mine ? g.pedal : null, dt);

      const i = Math.floor(car.at / track.gap) % N;
      const busy = Math.min(1.3, car.speed / track.limit[i]);
      const into = Math.sign(track.bend[i]);
      const spun = car.spin > 0 ? 1 - car.spin / SPIN : 0;
      const wideTo = car.side * (car.spin > 0 ? 25 * (1 - Math.max(0, spun - 0.6) / 0.4) : 9 * car.loss);
      wide += (wideTo - wide) * (1 - Math.exp(-dt * (car.spin > 0 ? 9 : 14)));
      // Nose into the corner as the tail steps out; once round in a spin.
      const lean = car.spin > 0 ? -car.side * Math.PI * 2 * (1 - (1 - Math.min(1, spun * 1.6)) ** 3) : into * (0.1 * busy ** 3 + 0.5 * car.loss);
      if (car.spin > 0) turn = lean;
      else {
        // A finished spin is a full circle: the same as none.
        if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * Math.PI * 2;
        turn += (lean - turn) * (1 - Math.exp(-dt * 16));
      }
      const p = place();

      // Both rear tyres leave a line while they slide.
      const sliding = mine && car.speed > 20 && (car.loss > 0.12 || (car.spin > 0 && spun < 0.5));
      if (sliding) {
        const c = Math.cos(p.nose);
        const s = Math.sin(p.nose);
        const at = (across: number) => `${(p.x - 5 * c - across * s).toFixed(1)} ${(p.y - 5 * s + across * c).toFixed(1)}`;
        const [l, r] = [at(-3.2), at(3.2)];
        if (drawing) {
          const [pl, pr] = tail;
          marks.push(`M${pl}L${l}M${pr}L${r}`);
          if (marks.length > 260) marks = marks.slice(-260);
          skid.current?.setAttribute("d", marks.join(""));
        }
        tail = [l, r];
      }
      drawing = sliding;

      const counted = event.lap && g.timed;
      if (event.lap) g.timed = true;
      if (clock.current) clock.current.textContent = g.timed ? seconds(car.clock) : mine ? "Out lap" : "";
      if (event.lap && counted) {
        if (last.current) last.current.textContent = `Last ${seconds(event.lap)}`;
        if (mine) {
          const record = readBest();
          const beaten = event.lap < record;
          if (beaten) {
            try {
              localStorage.setItem(BEST, event.lap.toFixed(3));
            } catch {
              /* Then it lasts for this visit's lap only. */
            }
          }
          if (best.current) {
            best.current.textContent = `Best ${seconds(Math.min(record, event.lap))}`;
            best.current.classList.toggle("is-new", beaten);
          }
          setNews(`Lap ${event.lap.toFixed(1)} seconds${beaten ? ", your best" : ""}.`);
        }
      }

      laid += dt;
      const hard = car.braking && car.speed > 70;
      if (!calm && laid > 0.035 && (event.off || sliding || (hard && Math.random() < 0.5))) {
        laid = 0;
        const m = svg.current!.getScreenCTM()!;
        strike({ x: p.x * m.a + m.e, y: p.y * m.d + m.f, dir: p.a + Math.PI, spread: event.off ? 1.4 : 0.5, speed: event.off ? 420 : 260, count: event.off ? 18 : 2 });
      }
      return true;
    });
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, loop, track]);

  return (
    <div className="race">
      <button
        ref={box}
        type="button"
        className={`track ${playing ? "is-playing" : ""}`}
        aria-label="Drive the car round the circuit"
        aria-describedby="race-hint"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.dataset.by = "pointer";
          e.currentTarget.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          press("pointer", true);
        }}
        onPointerUp={() => press("pointer", false)}
        onPointerCancel={() => {
          press("pointer", false);
          // The page took the finger for a scroll, so this was never a start.
          if (performance.now() - game.current.since < 300) finish();
        }}
        onContextMenu={(e) => e.preventDefault()}
        onClick={begin}
        onBlur={finish}
      >
        <svg ref={svg} className={`course ${started ? "is-drawn" : ""}`} viewBox="20 40 570 370" aria-hidden="true">
          <path className="c-shadow" d={LOOP} />
          {art.kerbs.map((d) => (
            <g key={d}>
              <path className="c-kerb-base" d={d} />
              <path className="c-kerb" d={d} />
            </g>
          ))}
          <path className="c-edge" d={LOOP} />
          <path className="c-track" d={LOOP} />
          <path className="c-rubber" d={art.line} />
          {art.brakes.map((d) => (
            <path key={d} className="c-rubber is-heavy" d={d} />
          ))}
          <path className="c-line" d={art.line} pathLength={1} />
          {art.brakes.map((d) => (
            <path key={d} className="c-brake" d={d} />
          ))}
          <text ref={clock} className="c-clock" x="236" y="238" />
          <text ref={last} className="c-last" x="236" y="270" />
          <text ref={best} className="c-last c-best" x="236" y="297" />
          <g className="c-grid">
            <path d="M176 348.5V371.5" />
            {[190, 204, 218, 232].map((x, i) => (
              <path key={x} d={`M${x} ${i % 2 ? 363 : 352}h-5v5`} />
            ))}
          </g>
          <path ref={skid} className="c-skid" />
          <g ref={dot}>
            <path className="c-car" d="M9 0 2-1.6-1-4-7-4-7 4-1 4 2 1.6Z" />
          </g>
        </svg>
      </button>
      <div className="race-hint">
        <span id="race-hint">{playing ? "Let go to brake" : "Hold to drive"}</span>
        {playing ? (
          <button type="button" onClick={finish}>
            Autopilot<kbd>Q</kbd>
          </button>
        ) : (
          <kbd>Space or W</kbd>
        )}
      </div>
      <p className="sr-only" role="status">
        {news}
      </p>
    </div>
  );
};

/** The garden's path: one brush stroke, and a stone that walks it slowly. */
const Path = ({ started }: { started: boolean }) => {
  const svg = useRef<SVGSVGElement>(null);
  const dot = useRef<SVGGElement>(null);
  const loop = useMemo(sample, []);
  const art = useMemo(
    () => ({
      ink: brush(loop.at, 6.4, 0, 1.015),
      wash: brush(loop.at, 11, 0.01, 0.99),
      // Hairs that ran out of ink and let the paper through.
      dry: [
        [0.55, 0.78, -2.6, 0.45],
        [0.62, 0.99, 1.4, 0.6],
        [0.7, 0.94, 3.6, 0.5],
        [0.76, 1.005, -0.6, 0.45],
        [0.83, 1.01, -3.4, 0.7],
      ].map(([a, b, side, w]) => brush(loop.at, w, a, b, side)),
    }),
    [loop],
  );

  useEffect(() => {
    if (!started) return;
    let t = 0;
    let seen = true;
    const place = () => {
      const f = t * N;
      const p = loop.at(Math.floor(f));
      const q = loop.at(Math.floor(f) + 1);
      const k = f % 1;
      dot.current?.setAttribute("transform", `translate(${(p.x + (q.x - p.x) * k).toFixed(2)} ${(p.y + (q.y - p.y) * k).toFixed(2)})`);
    };
    place();
    if (reducedMotion()) return;
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    });
    io.observe(svg.current!);
    const stop = onFrame((_, dt) => {
      if (!seen) return false;
      t = (t + dt * 0.012) % 1;
      place();
      return true;
    });
    return () => {
      io.disconnect();
      stop();
    };
  }, [started, loop]);

  return (
    <svg
      ref={svg}
      className={`course ${started ? "is-drawn" : ""}`}
      viewBox="20 40 570 370"
      role="img"
      aria-label="A garden path, drawn with one stroke of a brush"
    >
      <mask id="stroke-on" maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="460">
        <path className="c-reveal" d={LOOP} pathLength={1} />
      </mask>
      <g mask="url(#stroke-on)">
        <path className="c-wash" d={art.wash} />
        <path className="c-ink" d={art.ink} />
        {art.dry.map((d) => (
          <path key={d} className="c-dry" d={d} />
        ))}
      </g>
      <g ref={dot}>
        <circle className="c-stone" r="7" />
      </g>
    </svg>
  );
};

const Course = ({ started }: { started: boolean }) =>
  useStyle().style === "pitlane" ? <Circuit started={started} /> : <Path started={started} />;

export default Course;
