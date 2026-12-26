import { useEffect, useRef, useState } from "react";
import { DIAL_FROM, DIAL_SWEEP, gauge } from "./gl/decals";
import { dial } from "./gl/dial";
import { onFrame, reducedMotion, wake } from "./loop";
import Surface from "./Surface";
import { useStyle } from "./style";

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r].map((v) => v.toFixed(2)).join(" ");
};

const at = (v: number) => DIAL_FROM + v * DIAL_SWEEP;

/** A moon at `p` of its month, where 0 is new and 1 is full. */
const moon = (p: number, r: number) => {
  const k = (1 - 2 * p) * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(k).toFixed(2)} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z`;
};

const FACE = { kind: "dark" as const, scale: 2, solid: dial, object: (w: number): [number, number, number] => [w / 2, w / 2, w * 0.497], decal: gauge };

/** Thousands of revs a minute: ticking over, and held for the start. */
const IDLE = 1.1;
const LAUNCH = 8.1;

/**
 * The rev counter. The dial is baked once; only the needle moves, following
 * an engine that gains revs faster than it loses them. It comes to rest, and
 * stops drawing, a few seconds after the footer arrives.
 */
const RevCounter = () => {
  const box = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGGElement>(null);
  const shade = useRef<SVGGElement>(null);
  const left = useRef<SVGPathElement>(null);
  const right = useRef<SVGPathElement>(null);

  useEffect(() => {
    const calm = reducedMotion();
    let seen = false;
    let since = 0;
    let blip = 0;
    let revs = calm ? LAUNCH : 0;
    let pos = revs;
    let vel = 0;

    const place = () => {
      const turn = at(pos / 10) + 90;
      const t = `rotate(${turn.toFixed(2)} 200 200)`;
      needle.current?.setAttribute("transform", t);
      // The light stays put, so the shadow always falls the same way.
      shade.current?.setAttribute("transform", `translate(5 7) ${t}`);
      // Each long side of the needle catches light when it faces it.
      const a = ((turn - 130) * Math.PI) / 180;
      const lit = (v: number) => `rgb(${[255, 246, 230].map((c) => Math.round(c * (0.66 + 0.34 * v))).join()})`;
      left.current?.setAttribute("fill", lit(Math.cos(a + Math.PI / 2)));
      right.current?.setAttribute("fill", lit(Math.cos(a - Math.PI / 2)));
    };
    place();

    const io = new IntersectionObserver(
      ([e]) => {
        const now = e.intersectionRatio > 0.45;
        if (now && !seen) since = 0;
        seen = now;
        wake();
      },
      { threshold: [0, 0.45] },
    );
    io.observe(box.current!);

    const button = box.current!.closest(".closing")?.querySelector(".btn-go");
    const rev = () => {
      if (calm) return;
      blip = 0.26;
      wake();
    };
    button?.addEventListener("pointerenter", rev);
    button?.addEventListener("focus", rev);

    const glass = (e: PointerEvent) => {
      if (calm || !seen || e.pointerType !== "mouse") return;
      box.current?.style.setProperty("--gx", `${((0.5 - e.clientX / innerWidth) * 5).toFixed(2)}%`);
      box.current?.style.setProperty("--gy", `${((0.5 - e.clientY / innerHeight) * 5).toFixed(2)}%`);
    };
    window.addEventListener("pointermove", glass, { passive: true });

    const stop = onFrame((now, dt) => {
      if (calm || !seen) return false;
      since += dt;
      blip = Math.max(0, blip - dt);
      const want = blip > 0 ? 10.6 : since < 0.9 ? IDLE : LAUNCH;
      revs += (want - revs) * (1 - Math.exp(-dt * (want > revs ? 6.5 : 2.6)));
      // Uneven firing shows at the needle, and fades as the engine settles.
      const shake = (Math.sin(now * 0.071) + Math.sin(now * 0.113 + 1)) * 0.035 * Math.max(0, 1 - since / 5);
      for (let i = 0; i < 4; i++) {
        vel += ((revs + shake - pos) * 520 - vel * 27) * (dt / 4);
        pos += vel * (dt / 4);
      }
      pos = Math.max(-0.05, Math.min(10.1, pos));
      place();
      return since < 5 || blip > 0 || Math.abs(revs - pos) > 0.004 || Math.abs(want - revs) > 0.004;
    });
    return () => {
      io.disconnect();
      button?.removeEventListener("pointerenter", rev);
      button?.removeEventListener("focus", rev);
      window.removeEventListener("pointermove", glass);
      stop();
    };
  }, []);

  return (
    <div ref={box} className="dial dial-real" aria-hidden="true">
      <Surface look={FACE} />
      <svg viewBox="0 0 400 400">
        <defs>
          <radialGradient id="boss" cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor="#f3cfab" />
            <stop offset=".45" stopColor="#b9794a" />
            <stop offset="1" stopColor="#5e3820" />
          </radialGradient>
        </defs>
        <g ref={shade} opacity=".6" style={{ filter: "blur(2.2px)" }}>
          <path d="M194.5 252 196 200 199.1 62h1.8L204 200l1.5 52Z" />
          <circle cx="200" cy="200" r="19" />
        </g>
        <g ref={needle}>
          <path ref={left} d="M194.8 250 196.2 200 199.2 92H200V250Z" />
          <path ref={right} d="M205.2 250 203.8 200 200.8 92H200V250Z" />
          <path d="M199.2 92 199.5 60h1L200.8 92Z" fill="#d08a55" />
          <circle cx="200" cy="243" r="6.5" fill="#cfc6b8" />
          <circle cx="200" cy="243" r="3" fill="#14120f" />
        </g>
        <circle cx="200" cy="200" r="18" fill="#2a2622" />
        <circle cx="200" cy="200" r="16.4" fill="url(#boss)" />
        <circle cx="200" cy="200" r="5" fill="#1b1613" />
      </svg>
      <span className="dial-glass" />
    </div>
  );
};

/** The garden's year of moons. The needle climbs once, when it is reached. */
const Moons = () => {
  const ref = useRef<SVGSVGElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setRun(true), { threshold: 0.45 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <svg ref={ref} className={`dial ${run ? "is-run" : ""}`} viewBox="0 0 400 400" aria-hidden="true">
      <circle cx="200" cy="200" r="186" fill="none" stroke="var(--ink)" strokeWidth="1.2" />
      <path d={`M${polar(at(0) - 1, 178)}A178 178 0 1 1 ${polar(at(1) + 1, 178)}`} fill="none" stroke="var(--ink)" strokeWidth=".6" />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i} transform={`translate(${polar(at(i / 10), 146)}) rotate(${-18})`}>
          <circle r="14" fill="none" stroke="var(--ink)" strokeWidth=".8" />
          {i > 0 && <path d={moon(i / 10, 14)} fill="var(--ink)" />}
        </g>
      ))}
      <g className="needle">
        <path d="M200 228 198.6 200 199.6 88h.8L201.4 200Z" fill="var(--ink)" />
      </g>
      <circle cx="200" cy="200" r="5" fill="var(--ink)" />
    </svg>
  );
};

const Dial = () => (useStyle().style === "pitlane" ? <RevCounter /> : <Moons />);

export default Dial;
