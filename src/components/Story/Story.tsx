import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiXMark } from "react-icons/hi2";
import { jumpTo } from "../../lib/jump";
import Panel from "../Shared/Panel";
import { CHAPTERS } from "./chapters";

const LAST = CHAPTERS.length - 1;

/** Opens "The short version" from anywhere on the page. */
export const openShortVersion = () => window.dispatchEvent(new CustomEvent("story:short"));

const goTo = (i: number) => {
  const el = document.getElementById(`stop-${CHAPTERS[i].id}`);
  if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY - 72);
};

const ShortVersion = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("story:short", show);
    return () => window.removeEventListener("story:short", show);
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

/** Eight things I love, each under one big word. */
const Story = () => (
  <>
    <section id="journey" aria-label="What I love, in eight stops" className="mx-auto max-w-7xl px-5 sm:px-6 md:px-8">
      {CHAPTERS.map((c, i) => (
        <article
          key={c.id}
          id={`stop-${c.id}`}
          aria-labelledby={`title-${c.id}`}
          className="grid gap-x-12 gap-y-7 border-t border-ink/15 py-14 md:grid-cols-12 md:py-24"
        >
          <p className="font-display text-[clamp(2.75rem,13vw,4.5rem)] font-black uppercase leading-[0.86] tracking-[-0.055em] text-accent md:col-span-7 md:text-[min(8.4vw,7.25rem)]">
            {c.stop}
          </p>
          <div className="md:col-span-5 md:pt-1">
            <h2 id={`title-${c.id}`} className="text-balance text-[clamp(1.6rem,2.6vw,2.25rem)] font-black leading-[1.02] tracking-[-0.03em]">
              {c.title}
            </h2>
            <p className="mt-4 max-w-[36rem] text-base leading-relaxed md:text-[17px] md:leading-relaxed">{c.body}</p>
            <p className="mt-4 text-[15px] text-muted">{c.facts.join(", ")}</p>
            {i === LAST && (
              <Link
                to="/work"
                className="press mt-8 inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[15px] font-bold text-canvas"
              >
                See my work
              </Link>
            )}
          </div>
        </article>
      ))}
    </section>
    <ShortVersion />
  </>
);

export default Story;
