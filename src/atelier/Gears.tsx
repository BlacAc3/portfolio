import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../components/Story/chapters";
import { onFrame } from "./loop";
import { useStyle } from "./style";

/** Shift lights: how many fill as a chapter is read. The last two are the redline. */
const LIGHTS = 12;

/** Each word lights as it is reached. It stays ordinary text for readers and search. */
const Words = ({ text }: { text: string }) => {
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

/**
 * Eight chapters, and a Formula 1 gearbox has eight gears. The gear stays in
 * view and shifts up as each chapter arrives; the lights fill as it is read.
 */
const Gears = () => {
  const { style } = useStyle();
  const list = useRef<HTMLOListElement>(null);
  const lights = useRef<HTMLDivElement>(null);
  const [gear, setGear] = useState(0);

  useEffect(() => {
    const items = [...list.current!.children] as HTMLElement[];
    const leds = [...lights.current!.children] as HTMLElement[];
    let now = 0;
    let lit = -1;
    return onFrame(() => {
      const mark = innerHeight * 0.58;
      const tops = items.map((el) => el.getBoundingClientRect());
      if (tops[0].top > innerHeight || tops[tops.length - 1].bottom < 0) return false;
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1].top < mark) i++;
      const p = Math.min(1, Math.max(0, (mark - tops[i].top) / tops[i].height));
      const n = Math.round(p * LIGHTS);
      if (n !== lit) {
        lit = n;
        leds.forEach((l, k) => l.classList.toggle("is-lit", k < n));
      }
      if (i !== now) {
        now = i;
        setGear(i);
      }
      return false;
    });
  }, [style]);

  return (
    <div className="wrap gears">
      <div className="gear" aria-hidden="true">
        <div ref={lights} className="gear-lights">
          {Array.from({ length: LIGHTS }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className="gear-window">
          <div className="gear-strip" style={{ transform: `translateY(${(-gear * 100) / CHAPTERS.length}%)` }}>
            {CHAPTERS.map((c, i) => (
              <b key={c.id}>{i + 1}</b>
            ))}
          </div>
        </div>
        <p key={gear}>{CHAPTERS[gear].stop}</p>
      </div>
      <ol ref={list} className="chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c.id} className={i === gear ? "is-now" : ""}>
            <p className="chapter-stop">{c.stop}</p>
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
  );
};

export default Gears;
