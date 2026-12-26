import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { STYLES, type Style } from "./content";
import { settled } from "./gl/engine";
import { arrange, reducedMotion } from "./loop";
import { canSweep, ready, sweep } from "./sweep";

const KEY = "atelier-style";
const Ctx = createContext<{ style: Style; setStyle: (s: Style) => void } | null>(null);

const DARK = "(prefers-color-scheme: dark)";

/** What the visitor chose, or null while the page still follows their device. */
const chosen = (): Style | null => {
  try {
    const s = localStorage.getItem(KEY);
    return s === "garden" || s === "pitlane" ? s : null;
  } catch {
    return null;
  }
};

/** Where the reader is: which part of the page, and how far through it. */
const place = () => {
  const mid = innerHeight * 0.4;
  if (scrollY < innerHeight * 0.3) return null;
  for (const el of document.querySelectorAll<HTMLElement>("[data-part]")) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) return { part: el.dataset.part!, at: (mid - r.top) / r.height };
  }
  return null;
};

/** The two layouts differ in height, so return to the same part rather than the same number of pixels. */
const returnTo = (was: ReturnType<typeof place>) => {
  const el = was && document.querySelector<HTMLElement>(`[data-part="${was.part}"]`);
  if (!el) return;
  if (was.part === "services") {
    // One layout stacks the services, the other opens one at a time: go to the same service.
    el.scrollIntoView({ behavior: "instant" });
    const to = document.querySelector(".g-screens") ?? document.querySelectorAll(".plate")[service.at];
    if (to) scrollTo({ top: to.getBoundingClientRect().top + scrollY - 84, behavior: "instant" });
    return;
  }
  const r = el.getBoundingClientRect();
  scrollTo({ top: r.top + scrollY + was.at * r.height - innerHeight * 0.4, behavior: "instant" });
};

/** The inline script in atelier/index.html has already chosen the style. */
const initial = (): Style => (document.documentElement.dataset.theme === "garden" ? "garden" : "pitlane");

/** The service being looked at, shared by both layouts. */
export const service = { at: 0 };

let switching = false;
/** Asked for while a switch was still running. */
let waiting: Style | null = null;

export const StyleProvider = ({ children }: { children: ReactNode }) => {
  const [style, set] = useState<Style>(initial);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", STYLES[style].themeColor);
  }, [style]);

  // What the next switch needs is fetched ahead of time, once the page has settled.
  useEffect(() => {
    if (reducedMotion() || !canSweep()) return;
    const id = window.setTimeout(() => ready(style === "garden" ? "pitlane" : "garden"), 2500);
    return () => clearTimeout(id);
  }, [style]);

  const again = useRef<(next: Style) => void>(() => {});
  const change = useCallback((next: Style) => {
    if (switching) {
      waiting = next;
      return;
    }
    if (next === document.documentElement.dataset.theme) return;
    const apply = () => {
      const was = place();
      const plates = [...document.querySelectorAll(".plate")];
      if (plates.length) service.at = Math.max(0, plates.filter((e) => e.getBoundingClientRect().top < innerHeight * 0.4).length - 1);
      document.documentElement.dataset.theme = next;
      flushSync(() => set(next));
      returnTo(was);
    };
    if (reducedMotion() || !canSweep()) return apply();
    switching = true;
    document.documentElement.classList.add("restyling");
    sweep(next, apply, () => {
      arrange();
      return settled(700);
    }).finally(() => {
      switching = false;
      document.documentElement.classList.remove("restyling");
      const then = waiting;
      waiting = null;
      if (then) again.current(then);
    });
  }, []);
  again.current = change;

  const mine = useRef(chosen() !== null);
  const setStyle = useCallback(
    (next: Style) => {
      mine.current = true;
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* Private windows may refuse; the choice then lasts for this visit. */
      }
      change(next);
    },
    [change],
  );

  // Until the visitor chooses, the page turns with their device.
  useEffect(() => {
    const m = matchMedia(DARK);
    const on = () => {
      if (!mine.current) change(m.matches ? "pitlane" : "garden");
    };
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [change]);

  const value = useMemo(() => ({ style, setStyle }), [style, setStyle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useStyle = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStyle needs a StyleProvider");
  return { ...ctx, content: STYLES[ctx.style] };
};

// Every page shares this one, so while developing, a change here starts the page afresh.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
