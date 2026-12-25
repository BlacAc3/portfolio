import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { hasWebGL, usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import type { Holiday } from "../../holidays/registry";
import { bentoCells } from "./bentoData";
import type { PieceRect } from "./BentoBoxScene";

const BentoBoxScene = lazy(() => import("./BentoBoxScene"));

/** The lid opens once per visit; coming back to Home finds it open. */
let openedBefore = false;

interface BentoBoxProps {
  active: number | null;
  onSelect: (index: number) => void;
  holiday: Holiday | null;
  holidayPresses: number;
}

/**
 * The box on the first screen. It opens by itself shortly after it is seen.
 * The 3D is only a picture: the controls are ordinary buttons laid over it.
 */
const BentoBox = ({ active, onSelect, holiday, holidayPresses }: BentoBoxProps) => {
  const still = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const stage = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(openedBefore || still);
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(false);
  const [lifted, setLifted] = useState<number | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  const [rects, setRects] = useState<PieceRect[]>([]);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!stage.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.45 });
    io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (open || !ready || !seen) return;
    const timer = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(timer);
  }, [open, ready, seen]);

  useEffect(() => {
    if (open) openedBefore = true;
  }, [open]);

  if (!webgl) return null;

  const release = () => setPressed(null);
  return (
    <div ref={stage} className="relative h-full w-full">
      {/* A pool of warm light for the box to sit in */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[12%] -inset-y-[8%] bg-[radial-gradient(closest-side,rgb(var(--accent-rgb)/0.2),transparent)]"
      />
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
        <Suspense fallback={null}>
          <BentoBoxScene
            open={open}
            still={still}
            lifted={lifted}
            pressed={pressed}
            active={active}
            holiday={holiday}
            holidayPresses={holidayPresses}
            onLayout={setRects}
            onReady={onReady}
          />
        </Suspense>
      </div>
      {ready &&
        rects.map((r, i) => (
          <button
            key={bentoCells[i].id}
            type="button"
            aria-haspopup="dialog"
            aria-label={`${bentoCells[i].eyebrow}: ${bentoCells[i].title}`}
            className="absolute cursor-pointer touch-manipulation rounded-xl"
            style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              setLifted(i);
              setOpen(true);
            }}
            onPointerLeave={() => {
              setLifted((v) => (v === i ? null : v));
              release();
            }}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setLifted(i);
              setOpen(true);
            }}
            onBlur={() => setLifted((v) => (v === i ? null : v))}
            onPointerDown={() => {
              setPressed(i);
              setOpen(true);
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onClick={() => onSelect(i)}
          />
        ))}
    </div>
  );
};

export default BentoBox;
