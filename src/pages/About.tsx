import AboutSection from "../components/About/AboutSection";
import Shelf, { openShortVersion } from "../components/Shelf/Shelf";
import { Link } from "react-router-dom";
import { jumpTo } from "../lib/jump";
import me from "../assets/me.webp";

const STATEMENT =
  "Software engineering is more than typing lines of code. It is architecting digital environments that respect the user's attention and intelligence.";

const PRINCIPLES = [
  {
    title: "Fast under load",
    body: "Systems designed for scale from the schema up: queues, caching and search that stay quick when traffic spikes.",
  },
  {
    title: "Calm to use",
    body: "Interfaces that feel effortless. Every motion and every millisecond is there to serve the person using it.",
  },
  {
    title: "Built to last",
    body: "Clear architecture and strict patterns, so the codebase stays maintainable long after launch.",
  },
];

const About = () => (
  <>
    <header className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-28 sm:px-6 md:min-h-[100svh] md:grid-cols-12 md:items-center md:gap-12 md:px-8 md:pb-20">
      <div className="md:col-span-7">
        <h1 className="text-[clamp(3rem,8.6vw,112px)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
          The <br />
          <span className="text-accent">Craftsman</span>
        </h1>
        <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-muted md:mt-9 md:text-xl md:leading-relaxed">
          Full-stack engineer with a designer&apos;s eye — building platforms that are fast under load and calm to
          use. Off the keyboard: V12s, Arch Linux, French and boxing.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("journey");
              if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY);
            }}
            className="press inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[15px] font-bold text-canvas"
          >
            Take the drive
          </button>
          <button
            type="button"
            onClick={openShortVersion}
            className="inline-flex min-h-12 items-center text-[15px] font-bold underline decoration-accent decoration-2 underline-offset-8 transition-colors hover:text-accent"
          >
            The short version
          </button>
        </div>
      </div>
      <figure className="md:col-span-5 md:ml-auto md:w-[min(100%,calc(66svh*0.8))]">
        <img
          src={me}
          alt="Aaron Ezeala, standing in front of a red Porsche"
          className="aspect-[4/5] w-full rounded-[24px] object-cover object-[center_35%] shadow-[var(--card-shadow)]"
        />
        <figcaption className="mt-4 flex justify-between gap-4 text-[15px]">
          <span className="font-semibold">Aaron Ezeala</span>
          <span className="text-muted">Full-stack engineer</span>
        </figcaption>
      </figure>
    </header>

    <Shelf />

    <AboutSection />

    <section aria-labelledby="philosophy-title" className="mx-auto max-w-7xl px-5 pb-24 sm:px-6 md:px-8 md:pb-36">
      <h2 id="philosophy-title" className="text-[15px] font-semibold text-accent">
        Philosophy
      </h2>
      <p className="mt-4 max-w-[24ch] text-balance font-display text-[clamp(1.9rem,4.6vw,3.75rem)] font-black leading-[1.04] tracking-[-0.035em]">
        {STATEMENT}
      </p>
      <ul className="mt-12 grid gap-10 border-t border-ink/15 pt-10 md:mt-16 md:grid-cols-3 md:gap-12">
        {PRINCIPLES.map((p) => (
          <li key={p.title}>
            <h3 className="text-2xl font-bold tracking-tight">{p.title}</h3>
            <p className="mt-2.5 leading-relaxed text-muted">{p.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-16 text-[15px] text-muted">
        <Link className="underline underline-offset-4 hover:text-accent" to="/credits">
          3D model credits
        </Link>
      </p>
    </section>
  </>
);

export default About;
