import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";
import me from "../../assets/me.webp";
import { preloadShelf } from "../Shelf/loading";
import type { BentoCell } from "./bentoData";
import { drawMotif, fontsReady } from "./covers";

interface BentoPageContentProps {
  cell: BentoCell;
  experience?: string;
  onExpandImage: () => void;
  /** A link inside is taking the visitor to another page. */
  onLeave: () => void;
}

/** The page inside a piece. Its header is the piece itself: same glaze, same stamp. */
const BentoPageContent = ({ cell, experience, onExpandImage, onLeave }: BentoPageContentProps) => {
  const { page } = cell;
  const isAaron = cell.id === "aaron";
  const motif = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    fontsReady().then(() => motif.current && drawMotif(motif.current, cell));
  }, [cell]);

  // Live Sanity value overrides the placeholder "Years" figure.
  const stats = page.stats?.map((stat) =>
    cell.id === "experience" && stat.label === "In the craft"
      ? { ...stat, value: experience || stat.value }
      : stat,
  );

  return (
    <article>
      <header
        style={{ background: cell.glaze, color: cell.ink }}
        className="flex items-end justify-between gap-8 px-6 pb-8 pt-20 sm:px-10 md:px-14 md:pb-10 md:pt-16"
      >
        <div>
          <p className="text-[15px] font-semibold">{cell.eyebrow}</p>
          <h2 className="mt-3 max-w-[14ch] text-balance font-display text-[clamp(2.25rem,5.4vw,4rem)] font-black leading-[0.95] tracking-[-0.035em]">
            {cell.title.replace(" —", "\u00a0—")}
          </h2>
        </div>
        <canvas ref={motif} aria-hidden="true" className="hidden h-44 w-44 shrink-0 opacity-80 sm:block md:mr-10" />
      </header>

      <div className="px-6 pb-12 pt-9 sm:px-10 md:px-14 md:pb-16 md:pt-12">
        <div className={isAaron ? "grid gap-10 md:grid-cols-[1fr_18rem] md:gap-14" : ""}>
          <div>
            <p className="max-w-[58ch] text-lg leading-relaxed text-ink md:text-xl md:leading-relaxed">{page.lead}</p>
            <dl
              className={`mt-10 grid gap-8 border-t border-ink/10 pt-8 ${isAaron ? "" : "md:mt-12 md:grid-cols-3 md:gap-10"}`}
            >
              {page.points.map((point) => (
                <div key={point.title}>
                  <dt className="font-display text-xl font-bold tracking-tight">{point.title}</dt>
                  <dd className="mt-2 max-w-[48ch] text-[15px] leading-relaxed text-muted">{point.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          {isAaron && (
            <button
              type="button"
              onClick={onExpandImage}
              aria-label="View full photo of Aaron"
              className="press block aspect-[4/5] w-full max-w-[18rem] overflow-hidden rounded-2xl max-md:row-start-1"
            >
              <img
                src={me}
                alt="Aaron Ezeala"
                loading="lazy"
                className="h-full w-full object-cover object-[center_30%]"
              />
            </button>
          )}
        </div>

        {stats && (
          <dl className="mt-12 flex flex-wrap gap-x-16 gap-y-6">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-[15px] text-muted">{stat.label}</dt>
                <dd className="font-display text-4xl font-black tracking-tight">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {page.quote && (
          <blockquote className="mt-12 max-w-[24ch] text-balance font-display text-[clamp(1.6rem,3.6vw,2.6rem)] font-black leading-[1.05] tracking-[-0.03em] md:mt-14">
            <span className="text-accent">&ldquo;</span>
            {page.quote}
            <span className="text-accent">&rdquo;</span>
          </blockquote>
        )}

        {page.toolkit && (
          <div className="mt-12">
            <h3 className="text-[15px] font-semibold text-muted">Toolkit</h3>
            <ul className="mt-3 flex flex-wrap gap-2.5">
              {page.toolkit.map((tool) => (
                <li key={tool} className="rounded-full bg-raised px-4 py-2 text-sm font-semibold">
                  {tool}
                </li>
              ))}
            </ul>
          </div>
        )}

        {page.cta && (
          <Link
            to={page.cta.to}
            onClick={onLeave}
            onPointerEnter={page.cta.to === "/about" ? () => void preloadShelf() : undefined}
            className="press mt-12 inline-flex min-h-12 items-center gap-3 rounded-full bg-accent px-6 text-[15px] font-bold text-canvas"
          >
            {page.cta.label}
            <HiArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )}
      </div>
    </article>
  );
};

export default BentoPageContent;
