import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import me from "../assets/me.webp";
import { EMAIL } from "../components/Contact/email";
import Cards from "./Cards";
import { ART, FAQ, PROJECTS, SECTOR, STATS, TOOLS } from "./content";
import Course, { LagosTime } from "./Course";
import Dial from "./Dial";
import Gears from "./Gears";
import Lane from "./Lane";
import { reducedMotion } from "./loop";
import Mark from "./Mark";
import Stack from "./Stack";
import { useStyle } from "./style";
import Surface from "./Surface";

const Title = ({ parts: [a, b] }: { parts: [string, string] }) => (
  <h2 className="title">
    <span className="rise">
      <span>
        {a} <em>{b}</em>
      </span>
    </span>
  </h2>
);

const useTitle = (name: string) =>
  useEffect(() => {
    document.title = name;
  }, [name]);

/** The last word of the headline changes; screen readers get it once, whole. */
const TurningWord = ({ words }: { words: string[] }) => {
  const [i, setI] = useState(0);
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (words.length < 2 || reducedMotion()) return;
    let swap = 0;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setAway(true);
      swap = window.setTimeout(() => {
        setI((n) => (n + 1) % words.length);
        setAway(false);
      }, 460);
    }, 3200);
    return () => {
      clearInterval(id);
      clearTimeout(swap);
    };
  }, [words]);
  return (
    <>
      <span className="sr-only">{words.join(" ")}</span>
      <em aria-hidden="true" className={`turning ${away ? "is-away" : ""}`}>
        {words[i % words.length]}
      </em>
    </>
  );
};

const Hero = ({ started }: { started: boolean }) => {
  const { style, content } = useStyle();
  return (
    <section className="hero">
      <Surface look={content.hero.look} />
      <div className="wrap hero-grid">
        <div className="hero-text">
          <h1 tabIndex={-1}>
            {content.hero.lines.map((l) => (
              <span key={l} className="line">
                {l}{" "}
              </span>
            ))}
            <TurningWord words={content.hero.words} />
          </h1>
          <p className="lede">{content.hero.lede}</p>
          {style === "garden" && <LagosTime />}
        </div>
        <Course started={started} />
      </div>
    </section>
  );
};

const useSeen = <T extends Element>() => {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.25 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
};

const Tower = () => {
  const { style, content } = useStyle();
  const [ref, seen] = useSeen<HTMLOListElement>();
  const pit = style === "pitlane";
  return (
    <section className="tower">
      <div className="wrap tower-grid">
        <div>
          <Title parts={content.tower.title} />
          <p className="body">{content.tower.body}</p>
          {pit && (
            <ul className="legend" aria-label="Sector colours">
              {(Object.keys(SECTOR) as (keyof typeof SECTOR)[]).map((k) => (
                <li key={k} className={`sector-${k}`}>
                  {SECTOR[k]}
                </li>
              ))}
            </ul>
          )}
        </div>
        <ol ref={ref} className={`rows ${seen ? "is-in" : ""}`}>
          {TOOLS.map((t, i) => (
            <li key={t.name} className={`compound-${t.compound}`} style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="row-pos">{pit ? `P${i + 1}` : i + 1}</span>
              <span className="row-tag" aria-hidden="true" />
              <strong>{t.name}</strong>
              <span className="row-use">{t.use}</span>
              {pit && (
                <>
                  <span className="row-lap">{t.lap}</span>
                  <span className="row-sectors">
                    <span className="sr-only">Sectors: {t.sectors.map((s) => SECTOR[s]).join(", ")}</span>
                    {t.sectors.map((s, n) => (
                      <i key={n} className={`sector-${s}`} aria-hidden="true" />
                    ))}
                  </span>
                </>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

const Art = () => (
  <section className="art">
    <div className="wrap art-grid">
      <div>
        <Title parts={ART.title} />
        <p className="body">{ART.body}</p>
        <Link to="/about" className="btn btn-line">
          See what I love <Mark />
        </Link>
      </div>
      <ul>
        {ART.loves.map((l) => (
          <li key={l.title}>
            <h3>{l.title}</h3>
            <p>{l.body}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Questions = () => {
  const { style, content } = useStyle();
  return (
    <section className="faq">
      <div className="wrap faq-grid">
        <Title parts={content.faq} />
        <div>
          {FAQ.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0}>
              <summary>
                <span className="faq-n">{style === "pitlane" ? `L0${i + 1}` : i + 1}</span>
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

const Closing = () => {
  const { content } = useStyle();
  return (
    <footer id="contact" className="closing">
      <div className="wrap closing-grid">
        <div>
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
        <Dial />
      </div>
      <div className="wrap closing-foot">
        <ul>
          <li>
            <Link to="/">Home</Link>
          </li>
          <li>
            <Link to="/work">Work</Link>
          </li>
          <li>
            <Link to="/about">About</Link>
          </li>
          <li>
            <a href="https://github.com/blacac3" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href="https://linkedin.com/in/aaron-ezeala" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
        </ul>
        <p>Designed and built by Aaron Ezeala</p>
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
      <Tower />
      <section className="services" id="services">
        <div className="wrap">
          <Title parts={content.services} />
        </div>
        <Stack plates={content.plates} />
      </section>
      <section className="work" id="work">
        <div className="wrap">
          <div className="work-head">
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
      <section className="work work-page">
        <Lane
          count={PROJECTS.length}
          head={
            <>
              <h1 className="title" tabIndex={-1}>
                {content.work.title[0]} <em>{content.work.title[1]}</em>
              </h1>
              <p className="body">{content.work.body}</p>
            </>
          }
        >
          <Cards />
        </Lane>
      </section>
    </Page>
  );
};

export const About = () => {
  useTitle("About, Aaron Ezeala");
  return (
    <Page>
      <section className="about">
        <div className="wrap about-grid">
          <div>
            <h1 tabIndex={-1}>
              <span className="line">Engineer </span>
              by <em>heart.</em>
            </h1>
            <p className="lede">
              Full-stack engineer, and just as much an artist. I love design that is unique, efficient and creative. Off the
              keyboard: V12s, Arch Linux, French and boxing.
            </p>
            <dl className="spec">
              {STATS.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <figure>
            <img src={me} alt="Aaron Ezeala, standing in front of a red car" />
          </figure>
        </div>
        <Gears />
      </section>
    </Page>
  );
};
