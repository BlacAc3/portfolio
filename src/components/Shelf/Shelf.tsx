import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HiXMark } from "react-icons/hi2";
import { hasWebGL, useMediaQuery, usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { useHoliday } from "../../holidays/useHoliday";
import { jumpTo } from "../../lib/jump";
import Panel from "../Shared/Panel";
import { CHAPTERS } from "./chapters";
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

const smooth = (t: number) => t * t * (3 - 2 * t);

const Chapter = ({ i }: { i: number }) => {
  const c = CHAPTERS[i];
  return (
    <article
      id={`stop-${c.id}`}
      data-chapter
      aria-labelledby={`title-${c.id}`}
      className="flex min-h-[62svh] flex-col justify-center py-10 md:min-h-[96svh] md:py-24"
    >
      <p className="text-[15px] font-semibold text-accent">{c.stop}</p>
      <h2
        id={`title-${c.id}`}
        className="mt-2 text-balance text-[clamp(2rem,3.7vw,3.25rem)] font-black leading-[0.98] tracking-[-0.035em]"
      >
        {c.title}
      </h2>
      <p className="mt-4 text-base leading-relaxed text-ink md:mt-5 md:text-[17px]">{c.body}</p>
      <p className="mt-4 text-[15px] text-muted">{c.facts.join(", ")}</p>
      {c.note && <p className="mt-3 text-[15px] leading-relaxed text-muted">{c.note}</p>}
      {i === LAST && (
        <Link
          to="/work"
          className="press mt-7 inline-flex min-h-12 items-center self-start rounded-full bg-accent px-6 text-[15px] font-bold text-canvas"
        >
          See my work
        </Link>
      )}
    </article>
  );
};

/**
 * Eight things I love, along one wooden shelf. Words and objects never share
 * space: on wide screens the shelf stays put on the right while the words
 * scroll past on the left; on phones it stays above them.
 */
const Shelf = () => {
  const still = usePrefersReducedMotion();
  const tree = useHoliday().id === "christmas";
  const wide = useMediaQuery("(min-width: 768px)");
  const [webgl] = useState(hasWebGL);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [stop, setStop] = useState(0);
  const [soon, setSoon] = useState(false);
  const [loaded, setLoaded] = useState(shelfLoad.ready);
  const [presses, setPresses] = useState(() => CHAPTERS.map(() => 0));
  const press = useCallback((i: number) => setPresses((p) => p.map((n, k) => (k === i ? n + 1 : n))), []);
  const onReady = useCallback(() => setLoaded(true), []);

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
    let raf = 0;

    /** The line a chapter's middle crosses when it is the one being read. */
    const readingLine = () => {
      const s = stage.current?.getBoundingClientRect();
      const above = !wide && s ? s.height + 60 : 0;
      return above + (window.innerHeight - above) / 2;
    };
    const middle = (c: HTMLElement) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2;
    };
    const update = async () => {
      raf = 0;
      const line = readingLine();
      const mids = chapters.map(middle);
      let i = 0;
      while (i < LAST && mids[i + 1] <= line) i++;
      const f = i < LAST ? Math.min(1, Math.max(0, (line - mids[i]) / (mids[i + 1] - mids[i]))) : 0;
      // The shelf rests while a chapter is read and slides between them.
      let u = i + smooth(Math.min(1, Math.max(0, (f - 0.28) / 0.44)));
      if (still) u = Math.round(u);
      if (marker.current) marker.current.style.left = `${((u + 0.5) / CHAPTERS.length) * 100}%`;
      setStop(Math.round(u));
      if (!webgl) return;
      const { shelf } = await import("./motion");
      if (shelf.u === u) return;
      shelf.u = u;
      window.dispatchEvent(new Event("shelf:move"));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(() => void update());
    };
    const go = chapters.map((c) => {
      const on = () => jumpTo(window.scrollY + middle(c) - readingLine());
      c.addEventListener("shelf:go", on);
      return () => c.removeEventListener("shelf:go", on);
    });
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      go.forEach((off) => off());
    };
  }, [wide, still, webgl]);

  const { action, motionOnly } = CHAPTERS[stop];
  const label = Array.isArray(action) ? action[presses[stop] % 2] : action;

  return (
    <>
      <section
        ref={section}
        id="journey"
        aria-label="What I love, in eight stops"
        className={
          webgl
            ? "relative scroll-mt-0 md:flex md:flex-row-reverse"
            : "relative mx-auto max-w-3xl px-5 sm:px-6 [&_article]:!min-h-0 [&_article]:md:!py-10"
        }
      >
        {webgl && (
          <div
            ref={stage}
            className="sticky top-[60px] z-10 h-[43svh] min-h-[17rem] border-b border-ink/10 bg-canvas md:top-0 md:h-[100svh] md:flex-1 md:border-0 md:bg-transparent"
          >
            {/* The shelf runs off the right of the page and fades out before the words. */}
            <div className="absolute inset-0 md:[mask-image:linear-gradient(to_right,transparent,black_12%)]">
              {soon && (
                <Suspense fallback={null}>
                  <ShelfScene
                    presses={presses}
                    onPress={press}
                    near={stop}
                    still={still}
                    tree={tree}
                    top={wide ? 96 : 14}
                    bottom={wide ? 168 : 82}
                    onReady={onReady}
                  />
                </Suspense>
              )}
            </div>
            {!loaded && <ShelfLoader />}

            {/* What you can do with it, right under it */}
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-2 md:px-10 md:pb-8">
              <div className="flex h-11 items-center md:mb-3">
                {loaded && !(still && motionOnly) && (
                  <button
                    type="button"
                    onClick={() => press(stop)}
                    className="press inline-flex min-h-11 items-center rounded-full bg-raised px-5 text-[15px] font-semibold text-ink"
                  >
                    {label}
                  </button>
                )}
              </div>
              <nav aria-label="Stops on the shelf" className="relative w-full max-w-3xl">
                <span aria-hidden="true" className="absolute inset-x-0 top-2.5 h-px bg-ink/25 md:top-3.5" />
                <span
                  ref={marker}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[6.25%] top-0.5 z-10 -translate-x-1/2 md:top-1.5"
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
            </div>
          </div>
        )}
        <div
          className={
            webgl
              ? "px-5 sm:px-6 md:w-[calc(max(1.5rem,50vw-38rem)+min(25rem,33vw))] md:shrink-0 md:pl-[max(1.5rem,calc(50vw-38rem))] md:pr-0"
              : ""
          }
        >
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
