import { useEffect, useMemo, useRef } from "react";
import { LOOP } from "../line";
import { N, sample } from "../Course";
import { onFrame, reducedMotion, wake } from "../loop";
import { brush } from "./brush";

/** The circuit again, as a garden path: one brush stroke, and a stone that walks it slowly. */
const Path = ({ started }: { started: boolean }) => {
  const svg = useRef<SVGSVGElement>(null);
  const dot = useRef<SVGGElement>(null);
  const loop = useMemo(sample, []);
  const art = useMemo(() => {
    const part = (from: number, to: number, wide: number, side = 0) => {
      const count = Math.round((to - from) * 300);
      return brush((i) => loop.at(Math.round((from + ((to - from) * i) / count) * N)), count, wide, side);
    };
    return {
      ink: part(0, 1.015, 6.4),
      wash: part(0.01, 0.99, 11),
      // Hairs that ran out of ink and let the paper through.
      dry: [
        [0.55, 0.78, 0.45, -2.6],
        [0.62, 0.99, 0.6, 1.4],
        [0.7, 0.94, 0.5, 3.6],
        [0.76, 1.005, 0.45, -0.6],
        [0.83, 1.01, 0.7, -3.4],
      ].map(([a, b, w, side]) => part(a, b, w, side)),
    };
  }, [loop]);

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
    <svg ref={svg} className={`course g-path ${started ? "is-drawn" : ""}`} viewBox="20 40 570 370" role="img" aria-label="A garden path, drawn with one stroke of a brush">
      <defs>
        <mask id="stroke-on" maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="460">
          <path className="c-reveal" d={LOOP} pathLength={1} />
        </mask>
        <radialGradient id="pebble" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#c3c8bd" />
          <stop offset="0.5" stopColor="#8d9489" />
          <stop offset="1" stopColor="#4d544c" />
        </radialGradient>
      </defs>
      <g mask="url(#stroke-on)">
        <path className="c-wash" d={art.wash} />
        <path className="c-ink" d={art.ink} />
        {art.dry.map((d) => (
          <path key={d} className="c-dry" d={d} />
        ))}
      </g>
      <g ref={dot}>
        <ellipse className="c-pebble-shade" cx="2.6" cy="4.6" rx="10" ry="7.4" />
        <path d="M-9.4 .8C-9.6-4.6-4.6-7.6 1-7.4 6.6-7.2 10-3.8 9.7.9 9.4 5.200 5 7.300-.6 7.200-6 7.100-9.200 4.700-9.400.8Z" fill="url(#pebble)" />
      </g>
    </svg>
  );
};

export default Path;
