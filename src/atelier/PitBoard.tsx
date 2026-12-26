import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../components/Story/chapters";
import { onFrame } from "./loop";
import Surface from "./Surface";
import type { SurfaceLook } from "./content";
import { Words } from "./layouts/shared";

/** Lights along the top: how much of the whole story has been read. */
const LIGHTS = 12;
/** Slots in a row; the longest words, "Computers" and "Languages", just fit. */
const SLOTS = 9;
const BACK: SurfaceLook = { kind: "carbon", scale: 3 };

/** What the board says for each chapter: its name in slotted letters, then details, without repeating the name. */
const BOARDS = CHAPTERS.map((c) => ({
  rows: c.stop.toUpperCase().split(" "),
  notes: c.facts.filter((f) => f.toLowerCase() !== c.stop.toLowerCase()),
}));

/**
 * The story as a pit board: the sign a crew holds out so that a driver can
 * read one message at a glance. It stays in view, and its panels are swapped
 * as each chapter arrives.
 */
const PitBoard = () => {
  const list = useRef<HTMLOListElement>(null);
  const lights = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const items = [...list.current!.children] as HTMLElement[];
    const leds = [...lights.current!.children] as HTMLElement[];
    let was = 0;
    let lit = -1;
    return onFrame(() => {
      const mark = innerHeight * 0.58;
      const tops = items.map((el) => el.getBoundingClientRect());
      const end = tops[tops.length - 1].bottom;
      if (tops[0].top > innerHeight || end < 0) return false;
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1].top < mark) i++;
      const n = Math.round(Math.min(1, Math.max(0, (mark - tops[0].top) / (end - tops[0].top))) * LIGHTS);
      if (n !== lit) {
        lit = n;
        leds.forEach((l, k) => l.classList.toggle("is-lit", k < n));
      }
      if (i !== was) {
        was = i;
        setNow(i);
      }
      return false;
    });
  }, []);

  const { rows, notes } = BOARDS[now];
  return (
    <div className="wrap story">
      <div className="pitboard" aria-hidden="true">
        <div className="pitboard-frame">
          <div className="pitboard-back">
            <Surface look={BACK} />
            <div className="pitboard-top">
              <span>Aaron</span>
              <div ref={lights} className="pitboard-lights">
                {Array.from({ length: LIGHTS }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            </div>
            <div className="pitboard-rows" key={now}>
              {rows.map((word) => (
                <div key={word} className="pitboard-row">
                  {Array.from({ length: SLOTS }, (_, i) => (
                    <b key={i} style={{ ["--i" as string]: i }}>
                      {word[i] ?? ""}
                    </b>
                  ))}
                </div>
              ))}
            </div>
            <ul key={`n${now}`} className="pitboard-notes">
              {notes.map((n, i) => (
                <li key={n} style={{ ["--i" as string]: i }}>
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <ol ref={list} className="chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c.id} className={i === now ? "is-now" : ""}>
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

export default PitBoard;
