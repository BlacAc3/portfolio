import { useEffect, useRef, useState } from "react";
import { strike } from "./particles";
import { reducedMotion } from "./loop";
import { useStyle } from "./style";

const KEY = "atelier-intro";
const STEP = 380;

const seen = () => {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};

/**
 * Five red lights, one after another, a hold nobody can predict, then out.
 * In the garden style, five drops of ink on paper keep the same time.
 */
const Intro = ({ onDone }: { onDone: () => void }) => {
  const { style } = useStyle();
  const [show, setShow] = useState(() => !seen() && !reducedMotion());
  const [lit, setLit] = useState(0);
  const [phase, setPhase] = useState<"on" | "out" | "leave">("on");
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!show) {
      done.current();
      return;
    }
    const hold = 700 + Math.random() * 500;
    const timers = [1, 2, 3, 4, 5].map((n) => window.setTimeout(() => setLit(n), 350 + n * STEP));
    timers.push(window.setTimeout(() => setPhase((p) => (p === "leave" ? p : "out")), 350 + 5 * STEP + hold));
    timers.push(window.setTimeout(() => setPhase("leave"), 350 + 5 * STEP + hold + 230));
    return () => timers.forEach(clearTimeout);
  }, [show]);

  useEffect(() => {
    if (phase !== "leave") return;
    try {
      sessionStorage.setItem(KEY, "seen");
    } catch {
      /* Then it plays again next time. */
    }
    done.current();
    strike({ x: innerWidth * 0.5, y: innerHeight - 30, dir: -Math.PI * 0.82, spread: 0.7, speed: 1500, count: 70, floor: innerHeight - 24 });
    const t = window.setTimeout(() => setShow(false), 1000);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!show) return;
    const skip = (e: KeyboardEvent) => e.key === "Escape" && setPhase("leave");
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, [show]);

  if (!show) return null;
  return (
    <div className={`intro ${phase === "leave" ? "is-leaving" : ""}`}>
      {style === "pitlane" ? (
        <div className="gantry" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={`pod ${phase === "on" && lit >= n ? "is-lit" : ""}`}>
              <i />
              <i />
              <i />
              <i />
            </div>
          ))}
        </div>
      ) : (
        <div className="drops" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} className={lit >= n ? "is-lit" : ""} />
          ))}
        </div>
      )}
      <button type="button" className="skip" onClick={() => setPhase("leave")}>
        Skip intro
      </button>
    </div>
  );
};

export default Intro;
