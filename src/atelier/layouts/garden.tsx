import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import me from "../../assets/me.webp";
import { EMAIL } from "../../components/Contact/email";
import { CHAPTERS } from "../../components/Story/chapters";
import Cards from "../Cards";
import { ART, FAQ, PROJECTS, STATS, TOOLS, type SurfaceLook } from "../content";
import LagosTime from "../garden/LagosTime";
import Path from "../garden/Path";
import Screens from "../garden/Screens";
import Trail from "../garden/Trail";
import "../garden/garden.css";
import Mark from "../Mark";
import { useStyle } from "../style";
import Surface from "../Surface";
import { bamboo } from "../garden/bamboo";
import Handle from "../three/Handle";
import { Foot, Title, TurningWord, useTitle, Words } from "./shared";

/** The light mode: a veranda and a moss garden in the morning. */
const SHELF: SurfaceLook = { kind: "hinoki", scale: 2.2, across: true };
const VERANDA: SurfaceLook = { kind: "washi", scale: 2.6, band: 0.999 };
const FRAME: SurfaceLook = { kind: "hinoki", scale: 2, band: 0.5 };
/** One stone a chapter. */
const STONES: SurfaceLook = { kind: "moss", scale: 2.6, band: 1 / CHAPTERS.length };

const Hero = ({ started }: { started: boolean }) => {
  const { content } = useStyle();
  return (
    <section className="g-hero" data-part="hero">
      <Surface look={content.hero.look} />
      <LagosTime />
      <div className="wrap g-hero-grid">
        <Path started={started} />
        <div className="g-hero-text">
          <h1 tabIndex={-1}>
            {content.hero.lines.map((l) => (
              <span key={l} className="line">
                {l}{" "}
              </span>
            ))}
            <TurningWord words={content.hero.words} />
          </h1>
          <p className="lede">{content.hero.lede}</p>
        </div>
      </div>
    </section>
  );
};

const Shelf = () => {
  const { content } = useStyle();
  return (
    <section className="g-shelf" data-part="tools">
      <div className="wrap">
        <div className="g-shelf-head">
          <Title parts={content.tower.title} />
          <p className="body">{content.tower.body}</p>
        </div>
        <ol className="g-tools">
          {TOOLS.map((t) => (
            <li key={t.name}>
              <strong>{t.name}</strong>
              <span>{t.use}</span>
            </li>
          ))}
        </ol>
        <div className="g-board" aria-hidden="true">
          <Surface look={SHELF} />
        </div>
      </div>
    </section>
  );
};

/** Pressed leather, hung from a rail like a picture. */
const PRESSED: SurfaceLook = { kind: "hide", scale: 2, engrave: 1, decal: bamboo };
const RAKED: SurfaceLook = { kind: "sand", scale: 2, object: (w, h) => [w * 0.515, h * 0.48, Math.min(w, h) * 0.53] };

const Art = () => (
  <section className="g-art" data-part="art">
    <div className="wrap g-offset">
      <div className="g-aside g-hanging" aria-hidden="true">
        <svg viewBox="0 0 100 20" preserveAspectRatio="none">
          <path d="M8 20 50 1 92 20" vectorEffect="non-scaling-stroke" />
        </svg>
        <i className="g-pin" />
        <div className="g-rail">
          <Surface look={SHELF} />
        </div>
        <div className="g-hide">
          <Surface look={PRESSED} />
        </div>
        <div className="g-rail">
          <Surface look={SHELF} />
        </div>
      </div>
      <Title parts={ART.title} />
      <p className="body">{ART.body}</p>
      <ul>
        {ART.loves.map((l) => (
          <li key={l.title}>
            <h3>{l.title}</h3>
            <p>{l.body}</p>
          </li>
        ))}
      </ul>
      <Link to="/about" className="btn btn-line">
        See what I love <Mark />
      </Link>
    </div>
  </section>
);

const Questions = () => {
  const { content } = useStyle();
  return (
    <section className="g-faq" data-part="faq">
      <div className="wrap g-offset">
        <div className="g-aside g-tray" aria-hidden="true">
          {(["top", "right", "bottom", "left"] as const).map((side, i) => (
            <div key={side} className={`g-side is-${side}`}>
              <Surface look={i % 2 ? FRAME : SHELF} />
            </div>
          ))}
          <div className="g-sand">
            <Surface look={RAKED} />
          </div>
        </div>
        <Title parts={content.faq} />
        <div className="g-questions">
          {FAQ.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <i aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

const hang = (w: number, h: number): [number, number, number] => [w / 2, h / 2, Math.min(w / 2.2, h / 4.8)];

const Closing = () => {
  const { content } = useStyle();
  return (
    <footer id="contact" className="g-closing" data-part="contact">
      <div className="wrap g-closing-grid">
        <div className="g-bell">
          <Handle name="bell" place={hang} />
        </div>
        <div className="g-closing-text">
          <h2>
            {content.close.lines.map((l) => (
              <span key={l} className="line">
                {l}{" "}
              </span>
            ))}
            <em>{content.close.word}</em>
          </h2>
          <a className="btn btn-go btn-big" href={`mailto:${EMAIL}`}>
            Email me <Mark />
          </a>
          <p className="body">
            {EMAIL}
            <br />
            Lagos, Nigeria
          </p>
        </div>
      </div>
      <Foot />
      <div className="g-veranda" aria-hidden="true">
        <Surface look={VERANDA} />
      </div>
    </footer>
  );
};

const Page = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <Closing />
  </>
);

export const Home = ({ started }: { started: boolean }) => {
  const { content } = useStyle();
  useTitle("The Black Ace, Aaron Ezeala");
  return (
    <Page>
      <Hero started={started} />
      <Shelf />
      <section className="g-services" data-part="services" id="services">
        <div className="wrap">
          <Title parts={content.services} />
        </div>
        <Screens plates={content.plates} />
      </section>
      <section className="g-work" data-part="work" id="work">
        <div className="wrap">
          <div className="g-work-head">
            <Title parts={content.work.title} />
            <p className="body">{content.work.body}</p>
          </div>
          <Cards ids={["1", "8", "2", "6"]} />
          <Link to="/work" className="btn btn-line">
            See all eight projects <Mark />
          </Link>
        </div>
      </section>
      <Art />
      <Questions />
    </Page>
  );
};

export const Work = () => {
  const { content } = useStyle();
  useTitle("Work, Aaron Ezeala");
  return (
    <Page>
      <section className="g-walk" data-part="projects">
        <div className="wrap">
          <div className="g-walk-head">
            <h1 className="title" tabIndex={-1}>
              {content.work.title[0]} <em>{content.work.title[1]}</em>
            </h1>
            <p className="body">{content.work.body}</p>
          </div>
          <div className="g-walk-way">
            <Trail bends={PROJECTS.length} />
            <Cards />
          </div>
        </div>
      </section>
    </Page>
  );
};

export const About = () => {
  useTitle("About, Aaron Ezeala");
  return (
    <Page>
      <section className="g-about" data-part="about">
        <div className="wrap g-about-grid">
          <figure className="g-alcove">
            <Surface look={FRAME} />
            <img src={me} alt="Aaron Ezeala, standing in front of a red car" />
          </figure>
          <div>
            <h1 tabIndex={-1}>
              <span className="line">Engineer </span>
              by <em>heart.</em>
            </h1>
            <p className="lede">
              Full-stack engineer, and just as much an artist. I love design that is unique, efficient and creative. Off the
              keyboard: V12s, Arch Linux, French and boxing.
            </p>
            <dl className="g-spec">
              {STATS.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="wrap g-story">
          <div className="g-stones" aria-hidden="true">
            <Surface look={STONES} />
          </div>
          <ol>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <p className="g-stop">{c.stop}</p>
                <h2>
                  <span className="rise">
                    <span>{c.title}</span>
                  </span>
                </h2>
                <Words text={c.body} />
              </li>
            ))}
          </ol>
        </div>
      </section>
    </Page>
  );
};
