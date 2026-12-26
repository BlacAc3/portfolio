import AboutSection from "../components/About/AboutSection";
import Shelf from "../components/Shelf/Shelf";
import { Link } from "react-router-dom";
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
    <Shelf />

      <figure className="mx-auto max-w-md px-5 pt-24">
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
