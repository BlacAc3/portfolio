import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { hasWebGL, usePrefersReducedMotion } from "../../hooks/useMediaQuery";

const StackTrays = lazy(() => import("../Three/StackTrays"));

const LAYERS = [
  { name: "Interface", tools: "React, motion, a11y" },
  { name: "API", tools: "Django, Go, RBAC" },
  { name: "Queue", tools: "Celery, Redis" },
  { name: "Data", tools: "PostgreSQL, search" },
];

/** The layers I build: a list, with each layer's tray sitting on its row. */
const Stack = () => {
  const still = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const [row, setRow] = useState(0);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRow(el.clientHeight / LAYERS.length));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="relative">
      <ul ref={list} aria-label="Layers I build">
        {LAYERS.map((l, i) => (
          <li key={l.name} className="border-b border-ink/15 last:border-0">
            <button
              type="button"
              aria-pressed={active === i}
              onClick={() => setActive(i)}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={`flex h-24 w-full flex-col justify-center text-left sm:h-28 ${webgl ? "pl-[54%]" : ""}`}
            >
              <span className={`text-xl font-bold tracking-tight transition-colors ${active === i ? "text-accent" : ""}`}>
                {l.name}
              </span>
              <span className="mt-0.5 text-[15px] text-muted">{l.tools}</span>
            </button>
          </li>
        ))}
      </ul>
      {webgl && row > 0 && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[50%]">
          <Suspense fallback={null}>
            <StackTrays active={active} still={still} row={row} />
          </Suspense>
        </div>
      )}
    </div>
  );
};

export default Stack;
