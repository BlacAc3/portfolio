import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { Plate } from "./content";
import { setAngle } from "./gl/engine";
import { onFrame, reducedMotion } from "./loop";
import Mark from "./Mark";
import { Notes, type ActAt } from "./Notes";
import { strike } from "./particles";
import Surface from "./Surface";
import Handle from "./three/Handle";

const TOP = 84;
const LIP = 14;

/**
 * Plates pushed on top of each other. Each slides in from its own side,
 * tilted, straightens as it lands, and leaves the edge of the last one showing.
 */
const Stack = ({ plates }: { plates: Plate[] }) => {
  const root = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const [acts, setActs] = useState<Record<string, ActAt>>({});
  const onAct = useCallback((plate: string, id: string) => setActs((a) => ({ ...a, [plate]: { id, at: performance.now() } })), []);

  useEffect(() => {
    if (reducedMotion()) return;
    const slots = [...root.current!.querySelectorAll<HTMLElement>(".plate")];
    const parts = slots.map((el) => ({
      slot: el,
      body: el.querySelector<HTMLElement>(".plate-body")!,
      shade: el.querySelector<HTMLElement>(".plate-shade")!,
      canvas: el.querySelector("canvas"),
      landed: true,
      was: "",
    }));
    let y = scrollY;
    return onFrame((_, dt) => {
      const speed = (scrollY - y) / Math.max(dt, 0.008);
      y = scrollY;
      const vh = innerHeight;
      const q = parts.map((p, i) => 1 - Math.min(Math.max(p.slot.getBoundingClientRect().top - (TOP + i * LIP), 0) / (vh * 0.9), 1));
      parts.forEach((p, i) => {
        const next = q[i + 1] ?? 0;
        const sig = `${q[i].toFixed(4)},${next.toFixed(4)}`;
        if (sig === p.was) return;
        p.was = sig;
        const side = i % 2 ? 1 : -1;
        // Ease the last few degrees, so it settles instead of stopping dead.
        const k = Math.pow(1 - q[i], 1.25);
        const turn = i ? k * 5 * side : 0;
        p.body.style.transform = `translate3d(${i ? k * 15 * side : 0}vw,0,0) rotate(${turn}deg) scale(${1 - next * 0.045})`;
        p.shade.style.opacity = String(next * 0.45);
        setAngle(p.canvas, (turn * Math.PI) / 180);
        if (!i) return;
        const landed = q[i] > 0.996;
        const r = p.body.getBoundingClientRect();
        const x = side > 0 ? r.left + 12 : r.right - 12;
        const out = side > 0 ? Math.PI : 0;
        if (landed && !p.landed && speed > 0)
          strike({ x, y: Math.min(r.bottom, vh) - 6, dir: out + side * 0.32, spread: 0.7, speed: 700 + Math.min(speed, 2200) * 0.4, count: 26, floor: Math.min(r.bottom, vh) - 2 });
        else if (!landed && speed > 500 && q[i] > 0.25)
          strike({ x: side > 0 ? r.left + 20 : r.right - 20, y: r.top + 10, dir: Math.PI / 2 + side * 0.9, spread: 0.6, speed: 420, count: Math.min(4, Math.round(speed / 900)) });
        p.landed = landed;
      });
    });
  }, [plates]);

  return (
    <div ref={root} className="stack">
      {plates.map((p, i) => (
        <article key={p.id} className="plate" style={{ ["--i" as string]: i }} aria-labelledby={`plate-${p.id}`}>
          <div className={`plate-body on-${p.on}`}>
            <Surface look={p.look} />
            {p.prop && <Handle {...p.prop} onAct={(id) => onAct(p.id, id)} />}
            <div className="plate-head">
              <h3 id={`plate-${p.id}`} className="plate-title">
                {p.title}
              </h3>
              {p.line && <p className="plate-line">{p.line}</p>}
            </div>
            <Notes plate={p} act={acts[p.id] ?? null} />
            <Link to={{ pathname, hash: "#contact" }} className="btn btn-go">
              {p.action} <Mark />
            </Link>
            <div className="plate-shade" />
          </div>
        </article>
      ))}
    </div>
  );
};

export default Stack;
