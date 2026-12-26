import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { STYLES, type Style } from "./content";
import { settled } from "./gl/engine";
import { reducedMotion } from "./loop";

const KEY = "atelier-style";
const Ctx = createContext<{ style: Style; setStyle: (s: Style) => void } | null>(null);

/** The inline script in atelier/index.html has already chosen the style. */
const initial = (): Style => (document.documentElement.dataset.theme === "garden" ? "garden" : "pitlane");

let switching = false;

export const StyleProvider = ({ children }: { children: ReactNode }) => {
  const [style, set] = useState<Style>(initial);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", STYLES[style].themeColor);
  }, [style]);

  const setStyle = useCallback((next: Style) => {
    if (switching || next === document.documentElement.dataset.theme) return;
    const apply = () => {
      document.documentElement.dataset.theme = next;
      flushSync(() => set(next));
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* Private windows may refuse; the choice then lasts for this visit. */
      }
    };
    if (reducedMotion() || !document.startViewTransition) return apply();
    // The new style is itself a sheet pushed over the old one.
    switching = true;
    document.documentElement.classList.add("restyling");
    const t = document.startViewTransition(async () => {
      apply();
      await settled(900);
    });
    t.finished.finally(() => {
      switching = false;
      document.documentElement.classList.remove("restyling");
    });
  }, []);

  const value = useMemo(() => ({ style, setStyle }), [style, setStyle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useStyle = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStyle needs a StyleProvider");
  return { ...ctx, content: STYLES[ctx.style] };
};
