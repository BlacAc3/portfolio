import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigationType, type Location } from "react-router-dom";
import { reducedMotion, wake } from "./loop";
import { strike } from "./particles";

const EASE = "cubic-bezier(.76, 0, .24, 1)";
const NAV = 84;

const toHash = (hash: string, smooth: boolean) => {
  const el = hash && document.getElementById(hash.slice(1));
  if (!el) return false;
  window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - NAV, behavior: smooth ? "smooth" : "instant" });
  return true;
};

/** Scroll position of each visit, so Back returns to the same place. */
const places = new Map<string, number>();

/**
 * Pages are sheets. The old one drops back and darkens while the new one is
 * pushed in from the side on top of it. Both stay whole while they move: each
 * becomes a fixed window onto its own page, kept at its own scroll position.
 */
const Sheets = ({ children }: { children: (location: Location) => ReactNode }) => {
  const location = useLocation();
  const type = useNavigationType();
  const [stack, setStack] = useState<Location[]>([location]);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const top = stack[stack.length - 1];
  const moving = stack.length > 1;
  const leftAt = useRef(0);

  useEffect(() => {
    history.scrollRestoration = "manual";
    if (location.hash) requestAnimationFrame(() => toHash(location.hash, false));
    // Only the first address matters here; later ones arrive as sheets.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (moving) return;
    const keep = () => places.set(location.key, scrollY);
    window.addEventListener("scroll", keep, { passive: true });
    return () => window.removeEventListener("scroll", keep);
  }, [location.key, moving]);

  // A new address on the same page is a scroll; on another page, a new sheet.
  const first = useRef(location.key);
  useLayoutEffect(() => {
    if (moving || location.key === first.current) return;
    first.current = location.key;
    if (location.pathname === top.pathname) {
      const smooth = !reducedMotion();
      if (type === "POP") window.scrollTo({ top: places.get(location.key) ?? 0, behavior: "instant" });
      else if (!toHash(location.hash, smooth)) window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
      return;
    }
    leftAt.current = scrollY;
    setStack([top, location]);
  }, [location, moving, top, type]);

  const land = useCallback(
    (next: Location) => {
      setStack([next]);
      requestAnimationFrame(() => {
        const title = refs.current.get(next.pathname)?.querySelector<HTMLElement>("h1");
        title?.focus({ preventScroll: true });
      });
    },
    [],
  );

  useLayoutEffect(() => {
    if (!moving) return;
    const [old, next] = stack.map((l) => refs.current.get(l.pathname)!);
    const saved = type === "POP" ? (places.get(top.key) ?? 0) : 0;
    const settle = () => {
      for (const el of [old, next]) el.classList.remove("is-moving", "is-new");
      old.style.display = "none";
      if (saved) window.scrollTo({ top: saved, behavior: "instant" });
      else if (!toHash(top.hash, false)) window.scrollTo({ top: 0, behavior: "instant" });
      land(top);
      wake();
    };
    if (reducedMotion()) return settle();

    const back = type === "POP";
    old.classList.add("is-moving");
    next.classList.add("is-moving", "is-new");
    old.scrollTop = leftAt.current;
    next.scrollTop = saved;
    if (!saved && top.hash) {
      const el = document.getElementById(top.hash.slice(1));
      if (el && next.contains(el)) next.scrollTop = el.getBoundingClientRect().top - NAV;
    }
    old.animate(
      [
        { transform: "none", filter: "brightness(1)" },
        { transform: "scale(.86)", filter: "brightness(.4)" },
      ],
      { duration: 800, easing: EASE, fill: "forwards" },
    );
    const from = back ? "translateX(-104%) rotate(-2.4deg)" : "translateX(104%) rotate(2.4deg)";
    const push = next.animate([{ transform: from }, { transform: "none" }], {
      duration: 950,
      delay: 110,
      easing: EASE,
      fill: "both",
    });
    let on = true;
    const keepLight = () => {
      if (!on) return;
      wake();
      requestAnimationFrame(keepLight);
    };
    keepLight();
    const hit = window.setTimeout(
      () =>
        strike({
          x: back ? innerWidth - 6 : 6,
          y: innerHeight - 8,
          dir: back ? -Math.PI * 0.88 : -Math.PI * 0.12,
          spread: 0.6,
          speed: 1500,
          count: 60,
          floor: innerHeight - 4,
        }),
      870,
    );
    push.onfinish = () => {
      on = false;
      settle();
      push.cancel();
    };
    return () => {
      on = false;
      clearTimeout(hit);
      push.onfinish = null;
    };
    // One run per pushed sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stack]);

  return (
    <div className="sheets">
      {stack.map((l, i) => (
        <div
          key={l.pathname}
          ref={(el) => {
            if (el) refs.current.set(l.pathname, el);
            else refs.current.delete(l.pathname);
          }}
          className="sheet"
          inert={moving && i === 0}
        >
          {children(l)}
        </div>
      ))}
    </div>
  );
};

export default Sheets;
