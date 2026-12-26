import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { reducedMotion } from "../loop";

/** Pieces both layouts are built from. */
export const Title = ({ parts: [a, b] }: { parts: [string, string] }) => (
  <h2 className="title">
    <span className="rise">
      <span>
        {a} <em>{b}</em>
      </span>
    </span>
  </h2>
);

export const useTitle = (name: string) =>
  useEffect(() => {
    document.title = name;
  }, [name]);

/** The last word of the headline changes; screen readers get it once, whole. */
export const TurningWord = ({ words }: { words: string[] }) => {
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

export const useSeen = <T extends Element>() => {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.25 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
};

/** Each word lights as it is reached. It stays ordinary text for readers and search. */
export const Words = ({ text }: { text: string }) => {
  const words = text.split(" ");
  return (
    <p className="words" style={{ ["--n" as string]: words.length }}>
      {words.map((w, i) => (
        <span key={i} style={{ ["--i" as string]: i }}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
};

/** The links that end every page. */
export const Foot = () => (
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
);
