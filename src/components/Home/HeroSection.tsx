import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";

interface HeroProps {
  box: ReactNode;
  /** A line under the introduction: the holiday greeting. */
  note?: ReactNode;
  children: ReactNode;
}

/**
 * The first screen. The headline steps down left to right; the introduction
 * sits under the first line and the box under the second.
 */
const HeroSection = ({ box, note, children }: HeroProps) => (
  <section
    id="home"
    className="mx-auto w-full max-w-7xl max-xl:overflow-x-clip px-5 pb-10 pt-28 sm:px-6 md:px-8 md:pt-[clamp(6.5rem,13svh,9rem)] short:pt-20"
  >
    <div className="grid gap-x-8 md:grid-cols-12">
      <h1 className="contents font-black uppercase leading-[0.88] tracking-[-0.06em] text-[clamp(2.4rem,13vw,3.5rem)] sm:text-[clamp(3.25rem,9vw,104px)]">
        <span className="-ml-[0.05em] block md:col-span-12">Designing</span>
        <span className="mt-1 block text-right text-accent md:col-span-8 md:col-start-5 md:row-start-2 md:pr-4">
          The Future
        </span>
      </h1>

      <div className="mt-8 md:col-span-4 md:col-start-1 md:row-span-2 md:row-start-2 md:mt-7">
        <p className="text-[15px] font-semibold text-accent">The Architect</p>
        <p className="mt-2 max-w-[21rem] text-base leading-relaxed text-muted md:text-[17px] md:leading-relaxed">
          Hi, I&apos;m <span className="font-semibold text-ink">Aaron Ezeala</span>. I build{" "}
          <span className="whitespace-nowrap">high-fidelity</span> interfaces and robust systems for the next
          generation of the web.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 whitespace-nowrap">
          <Link
            to="/work"
            className="press inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 text-[15px] font-bold text-canvas"
          >
            Explore work
            <HiArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center text-[15px] font-bold text-ink underline decoration-accent decoration-2 underline-offset-8 transition-colors hover:text-accent"
          >
            Get in touch
          </Link>
        </div>
        {note}
      </div>

      {box && (
        <div className="mt-6 h-[108vw] max-h-[34rem] sm:h-[clamp(24rem,70vw,34rem)] md:col-span-8 md:col-start-5 md:row-start-3 md:mt-2 md:h-[clamp(20rem,calc(100svh-27rem),42rem)] short:h-[24rem]">
          {box}
        </div>
      )}
    </div>
    {children}
  </section>
);

export default HeroSection;
