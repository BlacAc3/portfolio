import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import type { Plate, SurfaceLook } from "../content";
import Mark from "../Mark";
import { Notes, type ActAt } from "../Notes";
import { service } from "../style";
import Surface from "../Surface";
import Handle from "../three/Handle";
import { knock } from "../three/sound";

const WOOD: SurfaceLook = { kind: "hinoki", scale: 2 };
/** Lying flat above a screen on phones and tablets, it is one long board. */
const RAIL: SurfaceLook = { ...WOOD, across: true };
/** Room for four screens side by side; narrower than this they stand one under another. */
const WIDE = "(min-width: 961px)";

/**
 * Services as sliding screens. All four overlap in one track; the open one
 * shows whole, the others only their wooden edge and name. Every screen keeps
 * its full width all the time and is only moved, so nothing inside is redrawn.
 */
const Screens = ({ plates }: { plates: Plate[] }) => {
  const { pathname } = useLocation();
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(service.at);
  useEffect(() => {
    service.at = open;
  }, [open]);
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  const [acts, setActs] = useState<Record<string, ActAt>>({});
  const onAct = useCallback((plate: string, id: string) => setActs((a) => ({ ...a, [plate]: { id, at: performance.now() } })), []);

  useLayoutEffect(() => {
    const m = matchMedia(WIDE);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  // Swiping sideways slides the screens too.
  useEffect(() => {
    const el = track.current!;
    if (!wide) return;
    let from: [number, number] | null = null;
    const down = (e: PointerEvent) => (from = e.pointerType !== "mouse" && !(e.target as Element).closest("canvas") ? [e.clientX, e.clientY] : null);
    const up = (e: PointerEvent) => {
      if (!from) return;
      const dx = e.clientX - from[0];
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - from[1])) setOpen((o) => Math.min(Math.max(o - Math.sign(dx), 0), plates.length - 1));
      from = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, [wide, plates]);

  const slide = (i: number) => {
    if (i !== open) knock(0.35);
    setOpen(i);
  };
  const keys = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: plates.length - 1 }[e.key];
    if (to === undefined || !plates[to]) return;
    e.preventDefault();
    slide(to);
    track.current!.querySelectorAll<HTMLElement>(".g-edge button")[to]?.focus({ preventScroll: true });
  };

  return (
    <div ref={track} className="g-screens" style={{ ["--n" as string]: plates.length }}>
      {plates.map((p, i) => {
        const shown = !wide || i === open;
        return (
          <article key={p.id} className={`g-screen ${i === open ? "is-open" : ""}`} style={{ ["--i" as string]: i, ["--after" as string]: i > open ? 1 : 0 }} aria-labelledby={`plate-${p.id}`}>
            <div className="g-edge">
              <Surface look={wide ? WOOD : RAIL} />
              <h3 id={`plate-${p.id}`}>
                {wide ? (
                  <button type="button" aria-expanded={shown} aria-controls={`screen-${p.id}`} onClick={() => slide(i)} onKeyDown={(e) => keys(e, i)}>
                    <span>{p.title}</span>
                  </button>
                ) : (
                  p.title
                )}
              </h3>
            </div>
            <div className="g-screen-body" id={`screen-${p.id}`} inert={!shown}>
              <div className="g-slip">
                <p className="g-screen-title" aria-hidden="true">
                  {p.title}
                </p>
                <p className="g-screen-line">{p.line}</p>
                <Notes plate={p} act={acts[p.id] ?? null} />
                <Link to={{ pathname, hash: "#contact" }} className="btn btn-go">
                  {p.action} <Mark />
                </Link>
              </div>
              <div className="g-stage">
                <Surface look={p.look} idle={!shown} />
                {p.prop && <Handle {...p.prop} shown={shown} onAct={(id) => onAct(p.id, id)} />}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default Screens;
