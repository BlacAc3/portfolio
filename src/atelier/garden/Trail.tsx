import { useLayoutEffect, useRef, useState } from "react";
import { onFrame, reducedMotion, wake } from "../loop";
import { brush } from "./brush";

/**
 * A brush line running down between things on alternate sides, drawn as the
 * page is read. `bends` counts the things it passes.
 */
const Trail = ({ bends }: { bends: number }) => {
  const svg = useRef<SVGSVGElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = svg.current!;
    const measure = () => {
      const box = el.parentElement!;
      setSize((s) => (s.w === box.clientWidth && s.h === box.clientHeight ? s : { w: box.clientWidth, h: box.clientHeight }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el.parentElement!);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = svg.current!;
    if (reducedMotion() || !h) return;
    let shown = -1;
    let was = -1;
    wake();
    return onFrame((_, dt) => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * 1.2 || r.bottom < -200) return false;
      const want = Math.min(1, Math.max(0.02, (innerHeight * 0.72 - r.top) / r.height));
      shown = shown < 0 ? want : shown + (want - shown) * (1 - Math.exp(-dt * 6));
      if (Math.abs(shown - was) > 0.0002) el.style.clipPath = `inset(-1% -20% ${((1 - shown) * 100).toFixed(2)}% -20%)`;
      was = shown;
      return Math.abs(want - shown) > 0.0005;
    });
  }, [h]);

  const at = (i: number) => {
    const t = i / 260;
    // Leans away from each piece as it passes, with a slower drift under it.
    return { x: w / 2 + Math.sin(t * Math.PI * bends + 0.2) * w * 0.045 + Math.sin(t * 5 + 1) * w * 0.012, y: t * h };
  };
  return (
    <svg ref={svg} className="g-trail" width={w} height={h} aria-hidden="true">
      {h > 0 && (
        <>
          <path className="c-wash" d={brush(at, 260, 10)} />
          <path className="c-ink" d={brush(at, 260, 4.6)} />
        </>
      )}
    </svg>
  );
};

export default Trail;
