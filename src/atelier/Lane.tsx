import { useLayoutEffect, useRef, type ReactNode } from "react";
import { onFrame, wake } from "./loop";

/** Wide and tall enough for a whole card, and happy with motion. Otherwise the cards simply stack. */
const ROOM = "(min-width: 960px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";

/**
 * Work passes by like cars down a pit lane: the page holds still while
 * scrolling moves the projects sideways, one pixel for one pixel, so it never
 * feels taken over. A car on the line below shows how far along you are.
 */
const Lane = ({ head, count, children }: { head: ReactNode; count: number; children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);
  const car = useRef<HTMLElement>(null);
  const line = useRef<HTMLElement>(null);
  const spot = useRef<HTMLSpanElement>(null);

  // Before paint, so the page already has its full height when Back restores the scroll.
  useLayoutEffect(() => {
    const el = root.current!;
    const list = el.querySelector<HTMLElement>(".cards")!;
    const cards = [...list.children] as HTMLElement[];
    const media = window.matchMedia(ROOM);
    let travel = 0;
    let was = "";
    let lean = 0;
    let shown = 0;

    const measure = () => {
      el.classList.toggle("is-lane", media.matches);
      list.style.transform = "";
      cards.forEach((c) => (c.style.transform = ""));
      was = "";
      if (!media.matches) {
        travel = 0;
        el.style.height = "";
        return;
      }
      const last = cards[cards.length - 1];
      travel = Math.max(0, last.offsetLeft + last.offsetWidth + 2 * list.offsetLeft - innerWidth);
      el.style.height = `${innerHeight + travel}px`;
      wake();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    media.addEventListener("change", measure);

    const stop = onFrame((_, dt) => {
      if (!travel) return false;
      const gone = Math.min(Math.max(-el.getBoundingClientRect().top, 0), travel);
      const speed = (gone - shown) / Math.max(dt, 0.008);
      shown = gone;
      // Cars lean when they move off and settle when they stop.
      const want = Math.max(-1, Math.min(1, speed / 3200));
      lean += (want - lean) * (1 - Math.exp(-dt * 9));
      if (Math.abs(lean) < 0.002 && !want) lean = 0;
      const sig = `${gone.toFixed(1)},${lean.toFixed(3)}`;
      if (sig === was) return false;
      was = sig;
      const p = gone / travel;
      list.style.transform = `translate3d(${-gone.toFixed(1)}px,0,0)`;
      const mid = innerWidth / 2;
      cards.forEach((c) => {
        const off = (c.offsetLeft + c.offsetWidth / 2 - gone + list.offsetLeft - mid) / innerWidth;
        const far = Math.min(1, Math.max(0, Math.abs(off) - 0.18) / 0.6);
        c.style.transform = `skewX(${(-lean * 3).toFixed(2)}deg) scale(${(1 - far * 0.07).toFixed(4)})`;
        // Pictures drift slower than their frames, which gives them depth.
        c.style.setProperty("--drift", `${(-off * 9).toFixed(2)}%`);
      });
      car.current!.style.transform = `translateX(${(p * line.current!.clientWidth).toFixed(1)}px)`;
      line.current!.style.setProperty("--p", p.toFixed(4));
      const n = String(Math.min(count, 1 + Math.round(p * (count - 1))));
      if (spot.current!.textContent !== n) spot.current!.textContent = n;
      return true;
    });

    // Tabbing to a card that is still off to the side drives to it.
    const reach = (e: FocusEvent) => {
      const card = cards.find((c) => c.contains(e.target as Node));
      if (!travel || !card) return;
      list.parentElement!.scrollLeft = 0;
      const top = el.getBoundingClientRect().top + scrollY;
      const at = Math.min(Math.max(card.offsetLeft + card.offsetWidth / 2 + list.offsetLeft - innerWidth / 2, 0), travel);
      window.scrollTo({ top: top + at, behavior: "instant" });
    };
    list.addEventListener("focusin", reach);
    return () => {
      stop();
      ro.disconnect();
      media.removeEventListener("change", measure);
      list.removeEventListener("focusin", reach);
    };
  }, [count]);

  return (
    <div ref={root} className="lane">
      <div className="lane-view">
        <div className="wrap work-head">{head}</div>
        {children}
        <div className="wrap lane-foot" aria-hidden="true">
          <p>
            <span ref={spot}>1</span> of {count}
          </p>
          <i ref={line} className="lane-line">
            <b ref={car} />
          </i>
        </div>
      </div>
    </div>
  );
};

export default Lane;
