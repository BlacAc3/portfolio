import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { HiXMark } from "react-icons/hi2";
import { hasWebGL, useMediaQuery, usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { useHoliday } from "../../holidays/useHoliday";
import { jumpTo } from "../../lib/jump";
import Panel from "../Shared/Panel";
import { CHAPTERS } from "./chapters";
import { LINE, places } from "./layout";
import type * as Motion from "./motion";
import ShelfLoader from "./ShelfLoader";
import { preloadShelf, shelfLoad } from "./loading";

const ShelfScene = lazy(preloadShelf);
const LAST = CHAPTERS.length - 1;

/** Opens "The short version" from anywhere on the page. */
export const openShortVersion = () => window.dispatchEvent(new CustomEvent("shelf:short"));

const goTo = (i: number) => document.getElementById(`stop-${CHAPTERS[i].id}`)?.dispatchEvent(new CustomEvent("shelf:go"));

const ShortVersion = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("shelf:short", show);
    return () => window.removeEventListener("shelf:short", show);
  }, []);
  const close = () => setOpen(false);

  return (
    <Panel
      open={open}
      onClose={close}
      label="The short version"
      className="max-h-[min(88svh,52rem)] w-[min(100%-1.5rem,42rem)] max-w-none overflow-y-auto rounded-[24px] border border-ink/10 bg-surface shadow-[var(--card-shadow)]"
    >
      <div className="sticky top-0 flex items-start justify-between gap-6 border-b border-ink/10 bg-surface px-6 pb-5 pt-6 md:px-8">
        <div>
          <h2 className="text-2xl font-black tracking-tight md:text-3xl">The short version</h2>
          <p className="mt-1 text-[15px] text-muted">Eight stops, one line each. Pick one to go straight there.</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-raised"
        >
          <HiXMark aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <ol>
        {CHAPTERS.map((c, i) => (
          <li key={c.id} className="border-b border-ink/10">
            <button
              type="button"
              onClick={() => {
                close();
                goTo(i);
              }}
              className="w-full px-6 py-4 text-left transition-colors hover:bg-raised md:px-8"
            >
              <span className="block font-semibold">{c.stop}</span>
              <span className="mt-0.5 block text-[15px] leading-relaxed text-muted">{c.short}</span>
            </button>
          </li>
        ))}
      </ol>
      <a
        href="#about"
        onClick={close}
        className="flex min-h-14 items-center px-6 text-[15px] font-semibold text-accent underline underline-offset-4 md:px-8"
      >
        Skip to experience and toolkit
      </a>
    </Panel>
  );
};

/** A small red car, seen from above: you are here. */
const Marker = () => (
  <svg viewBox="0 0 34 16" className="h-4 w-[34px]" aria-hidden="true">
    <rect x="1" y="1" width="32" height="14" rx="5.5" fill="#c41e2a" />
    <path d="M20 3.2q3.6 4.8 0 9.6l-3-1.3V4.5zM8 3.8l-2.2 1v6.4l2.2 1z" fill="#1b1310" opacity=".8" />
  </svg>
);

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** The shelf rests while a stop is read and slides between them. */
const rest = (p: number) => Math.floor(p) + smooth(clamp((p - Math.floor(p) - 0.2) / 0.6, 0, 1));

/** How quickly the shelf catches up with the scroll, per second. */
const FOLLOW = 6.5;
/** Screens of scrolling from one stop to the next. */
const STRIDE = 1;
/** The opening, then the stops. */
const BEATS = CHAPTERS.length + 1;

const button = "press inline-flex min-h-11 items-center rounded-full bg-raised px-5 text-[15px] font-semibold text-ink";

const SeeWork = () => (
  <Link to="/work" className="press inline-flex min-h-11 items-center self-start rounded-full bg-accent px-5 text-[15px] font-bold text-canvas">
    See my work
  </Link>
);

const INTRO =
  "Full-stack engineer with a designer\u2019s eye — building platforms that are fast under load and calm to use. Off the keyboard: V12s, Arch Linux, French and boxing.";

const IntroButtons = () => (
  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
    <button type="button" onClick={() => goTo(0)} className="press inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-[15px] font-bold text-canvas md:min-h-12">
      Take the drive
    </button>
    <button
      type="button"
      onClick={openShortVersion}
      className="inline-flex min-h-11 items-center text-[15px] font-bold underline decoration-accent decoration-2 underline-offset-8 transition-colors hover:text-accent"
    >
      The short version
    </button>
  </div>
);

/** The opening without the stage behind it. */
const PlainIntro = () => (
  <header className="mx-auto max-w-7xl px-5 pb-10 pt-28 sm:px-6 md:px-8">
    <h1 className="text-[clamp(3rem,8.6vw,112px)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
      The <br />
      <span className="text-accent">Craftsman</span>
    </h1>
    <p className="mb-8 mt-7 max-w-[34rem] text-lg leading-relaxed text-muted">{INTRO}</p>
    <IntroButtons />
  </header>
);

/** One stop's words in the flow of the page. */
const Chapter = ({ i }: { i: number }) => {
  const c = CHAPTERS[i];
  return (
    <article
      id={`stop-${c.id}`}
      data-chapter
      aria-labelledby={`title-${c.id}`}
      className="flex min-h-[62svh] flex-col justify-center py-10"
    >
      <p className="text-[15px] font-semibold text-accent">{c.stop}</p>
      <h2 id={`title-${c.id}`} className="mt-2 text-balance text-[clamp(2rem,3.7vw,3.25rem)] font-black leading-[0.98] tracking-[-0.035em]">
        {c.title}
      </h2>
      <p className="mt-4 text-base leading-relaxed text-ink">{c.body}</p>
      <p className="mt-4 text-[15px] text-muted">{c.facts.join(", ")}</p>
      {c.note && <p className="mt-3 text-[15px] leading-relaxed text-muted">{c.note}</p>}
      {i === LAST && (
        <div className="mt-7">
          <SeeWork />
        </div>
      )}
    </article>
  );
};

/** One stop's words under the shelf. They all share one place; only one shows. */
const Caption = ({ i, active, action }: { i: number; active: boolean; action: ReactNode }) => {
  const c = CHAPTERS[i];
  return (
    <article
      id={`stop-${c.id}`}
      data-caption
      aria-labelledby={`title-${c.id}`}
      style={{ opacity: 0 }}
      className={`col-start-1 row-start-1 flex flex-col gap-y-3 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-8 ${active ? "" : "pointer-events-none"}`}
    >
      <div>
        <p className="sr-only">{c.stop}</p>
        <h2 id={`title-${c.id}`} className="max-w-[16ch] text-balance text-[1.6rem] font-black leading-none tracking-[-0.03em] max-md:max-w-none md:text-[clamp(1.75rem,2.5vw,2.5rem)]">
          {c.title}
        </h2>
        <p className="mt-3 text-[15px] text-muted max-md:sr-only">{c.facts.join(", ")}</p>
      </div>
      <div className="flex min-h-11 justify-center max-md:order-last md:pt-0.5">{active && action}</div>
      <div className="md:max-w-[38rem] md:justify-self-end">
        <p className="text-[15px] leading-[1.55] text-ink md:text-base md:leading-relaxed">{c.body}</p>
        {c.note && <p className="mt-2 text-[15px] leading-relaxed text-muted max-md:sr-only">{c.note}</p>}
      </div>
    </article>
  );
};

/**
 * Whether there is room for the full stage: the word, the object and the text
 * on one screen. Judged in rem, so larger text counts as less room, and only
 * again when the width changes, because a phone's address bar comes and goes.
 */
const useRoom = () => {
  const measure = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return window.innerHeight >= 38 * rem && window.innerWidth >= 21 * rem;
  };
  const [room, setRoom] = useState(measure);
  useEffect(() => {
    let width = window.innerWidth;
    const on = () => {
      const phone = window.matchMedia("(pointer: coarse)").matches;
      if (phone && window.innerWidth === width) return;
      width = window.innerWidth;
      setRoom(measure());
    };
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return room;
};

/**
 * Eight things I love, along one wooden shelf. The object stands in the middle
 * of the screen with its word on the wall behind it and the text below. Where
 * that does not fit, the text scrolls under a smaller shelf instead.
 */
const Shelf = () => {
  const still = usePrefersReducedMotion();
  const tree = useHoliday().id === "christmas";
  const wide = useMediaQuery("(min-width: 768px)");
  const [webgl] = useState(hasWebGL);
  const staged = useRoom() && webgl;
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  /** -1 at the opening. */
  const [stop, setStop] = useState(-1);
  const [soon, setSoon] = useState(false);
  const [loaded, setLoaded] = useState(shelfLoad.ready);
  const [presses, setPresses] = useState(() => CHAPTERS.map(() => 0));
  const [box, setBox] = useState({ w: window.innerWidth, h: window.innerHeight, foot: 260 });
  const press = useCallback((i: number) => setPresses((p) => p.map((n, k) => (k === i ? n + 1 : n))), []);
  const onReady = useCallback(() => setLoaded(true), []);

  useLayoutEffect(() => {
    const a = stage.current;
    const b = foot.current;
    if (!a || !b) return;
    const read = () => setBox({ w: a.clientWidth, h: a.clientHeight, foot: b.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(a);
    ro.observe(b);
    return () => ro.disconnect();
  }, [staged]);

  const place = useMemo(() => places(box.w, box.h, wide), [box, wide]);
  const roofs = useMemo(() => place.map((p) => (staged ? p.roof : 14)), [place, staged]);

  // Build the shelf shortly before it is needed.
  useEffect(() => {
    if (!webgl || !section.current) return;
    void preloadShelf();
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSoon(true), { rootMargin: "100% 0px" });
    io.observe(section.current);
    return () => io.disconnect();
  }, [webgl]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const chapters = Array.from(el.querySelectorAll<HTMLElement>("[data-chapter]"));
    const captions = Array.from(el.querySelectorAll<HTMLElement>("[data-caption]"));
    const signs = Array.from(words.current?.children ?? []) as HTMLElement[];
    let raf = 0;
    let live = true;
    let motion: typeof Motion | null = null;

    /** The line a chapter's middle crosses when it is the one being read. */
    const readingLine = () => {
      const s = stage.current?.getBoundingClientRect();
      const above = s ? s.height + 60 : 0;
      return above + (window.innerHeight - above) / 2;
    };
    const middle = (c: HTMLElement) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2;
    };
    const stride = () => (el.offsetHeight - (stage.current?.offsetHeight ?? 0)) / (BEATS - 1);
    /** How far along the visitor is, without any resting. */
    const progress = () => {
      if (staged) return clamp(-el.getBoundingClientRect().top / stride(), 0, BEATS - 1) - 1;
      const line = readingLine();
      const mids = chapters.map(middle);
      let i = 0;
      while (i < LAST && mids[i + 1] <= line) i++;
      return i < LAST ? i + clamp((line - mids[i]) / (mids[i + 1] - mids[i]), 0, 1) : LAST;
    };

    // The shelf glides after the scroll, so a click of the wheel is a movement
    // and not a jump. It stops asking for frames once it has arrived.
    let p = NaN;
    let last = 0;
    const update = (now = performance.now()) => {
      raf = 0;
      let to = progress();
      if (still) to = Math.round(to);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (still || Number.isNaN(p)) p = to;
      else if (Math.abs(to - p) > 1.7) {
        // Too far to travel: cut to just before it, and glide in from there.
        p = to - Math.sign(to - p) * 0.55;
        layer.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
      } else p += (to - p) * (1 - Math.exp(-dt * FOLLOW));
      if (Math.abs(to - p) < 0.0006) p = to;
      else raf = requestAnimationFrame(update);
      const u = Math.min(LAST, rest(p));
      if (marker.current) marker.current.style.left = `${((Math.max(0, u) + 0.5) / CHAPTERS.length) * 100}%`;
      // The words are on the wall, so they travel with it.
      signs.forEach((s, k) => {
        const away = k - 1 - u;
        s.style.transform = `translate3d(${away * 115}%, 0, 0)`;
        s.style.visibility = Math.abs(away) < 1 ? "visible" : "hidden";
      });
      captions.forEach((c, k) => {
        const off = k - 1 - p;
        const gone = smooth(clamp((Math.abs(off) - 0.2) / 0.24, 0, 1));
        c.style.opacity = String(1 - gone);
        c.style.transform = `translate3d(0, ${Math.sign(off) * gone * 18}px, 0)`;
      });
      setStop(Math.round(u));
      if (!motion || (motion.shelf.u === u && motion.shelf.p === p)) return;
      motion.shelf.u = u;
      motion.shelf.p = p;
      window.dispatchEvent(new Event("shelf:move"));
    };
    const queue = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(update);
    };
    const go = Array.from(el.querySelectorAll<HTMLElement>("article")).map((a, i) => {
      const on = () =>
        jumpTo(
          window.scrollY + (staged ? el.getBoundingClientRect().top + (i + 1) * stride() : middle(a) - readingLine()),
        );
      a.addEventListener("shelf:go", on);
      return () => a.removeEventListener("shelf:go", on);
    });
    update();
    if (webgl)
      void import("./motion").then((m) => {
        motion = m;
        if (live) update();
      });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      go.forEach((off) => off());
    };
  }, [wide, still, webgl, staged]);

  const at = Math.max(0, stop);
  const { action, motionOnly } = CHAPTERS[at];
  const label = Array.isArray(action) ? action[presses[at] % 2] : action;
  const act = loaded && !(still && motionOnly) && (
    <button type="button" onClick={() => press(at)} className={button}>
      {label}
    </button>
  );

  const scene = soon && (
    <Suspense fallback={null}>
      <ShelfScene
        presses={presses}
        onPress={press}
        near={stop}
        still={still}
        tree={tree}
        roofs={roofs}
        bottom={staged ? box.foot : 82}
        onReady={onReady}
      />
    </Suspense>
  );

  const route = (
    <nav aria-label="Stops on the shelf" className="relative mx-auto w-full max-w-4xl">
      <span aria-hidden="true" className="absolute inset-x-0 top-2.5 h-px bg-ink/25 md:top-3.5" />
      <span
        ref={marker}
        aria-hidden="true"
        className={`pointer-events-none absolute left-[6.25%] top-0.5 z-10 -translate-x-1/2 transition-opacity md:top-1.5 ${staged && stop < 0 ? "opacity-0" : ""}`}
      >
        <Marker />
      </span>
      <ol className="grid grid-cols-8">
        {CHAPTERS.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-label={c.stop}
              aria-current={i === stop ? "step" : undefined}
              className="group flex h-11 w-full flex-col items-center pt-1.5 max-md:-mb-5 md:h-14 md:pt-2.5"
            >
              <span className="h-2 w-2 rounded-full bg-muted transition-colors group-hover:bg-accent" />
              <span className="mt-3 hidden whitespace-nowrap text-sm text-muted transition-colors group-hover:text-ink group-aria-[current=step]:font-semibold group-aria-[current=step]:text-ink lg:block">
                {c.stop}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );

  if (staged)
    return (
      <>
        <section
          ref={section}
          id="journey"
          aria-label="The Craftsman: what I love, in eight stops"
          style={{ height: `${100 + (BEATS - 1) * STRIDE * 100}svh` }}
          className="relative"
        >
          <div ref={stage} className="sticky top-0 h-[100svh] overflow-clip">
            <h1 className="sr-only">The Craftsman</h1>
            <div ref={layer} className="absolute inset-0">
            <div ref={words} aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
              {place.map((p, k) => (
                <div
                  key={k}
                  className="absolute inset-x-0 text-center font-display font-black uppercase tracking-[-0.05em]"
                  style={{ top: p.top, fontSize: p.font, lineHeight: LINE }}
                >
                  {p.lines.map((l) => (
                    <span key={l} className="block whitespace-nowrap">
                      {k ? l : l.split(" ").map((w) => <span key={w} className={w === "Craftsman" ? "text-accent" : ""}>{w} </span>)}
                    </span>
                  ))}
                </div>
              ))}
            </div>
              <div className="absolute inset-0">{scene}</div>
            </div>
            {!loaded && <ShelfLoader />}
            <div ref={foot} className="absolute inset-x-0 bottom-0 px-4 pb-2 pt-4 sm:px-6 md:px-10 md:pb-4 md:pt-7">
              <div className="mx-auto grid max-w-[90rem]">
                <div
                  data-caption
                  style={{ opacity: 0 }}
                  className={`col-start-1 row-start-1 flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-12 ${stop < 0 ? "" : "pointer-events-none"}`}
                >
                  <p className="max-w-[38rem] text-base leading-relaxed text-ink md:text-lg md:leading-relaxed">{INTRO}</p>
                  <div inert={stop >= 0} className="shrink-0">
                    <IntroButtons />
                  </div>
                </div>
                {CHAPTERS.map((c, i) => (
                  <Caption
                    key={c.id}
                    i={i}
                    active={i === stop}
                    action={
                      <div className="flex flex-wrap items-start justify-center gap-3">
                        {act}
                        {i === LAST && <SeeWork />}
                      </div>
                    }
                  />
                ))}
              </div>
              <div className="mt-2 md:mt-4">{route}</div>
            </div>
          </div>
        </section>
        <ShortVersion />
      </>
    );

  return (
    <>
      <PlainIntro />
      <section
        ref={section}
        id="journey"
        aria-label="What I love, in eight stops"
        className={webgl ? "relative" : "relative mx-auto max-w-3xl px-5 sm:px-6 [&_article]:!min-h-0"}
      >
        {webgl && (
          <div ref={stage} className="sticky top-[60px] z-10 h-[43svh] min-h-[15rem] border-b border-ink/10 bg-canvas">
            <div className="absolute inset-0">{scene}</div>
            {!loaded && <ShelfLoader />}
            <div ref={foot} className="absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-2">
              <div className="flex h-11 items-center">{act}</div>
              {route}
            </div>
          </div>
        )}
        <div className={webgl ? "mx-auto max-w-3xl px-5 sm:px-6" : ""}>
          {CHAPTERS.map((c, i) => (
            <Chapter key={c.id} i={i} />
          ))}
        </div>
      </section>
      <ShortVersion />
    </>
  );
};

export default Shelf;
