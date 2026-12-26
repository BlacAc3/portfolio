import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "../components/Story/chapters";
import { onFrame } from "./loop";
import Surface from "./Surface";
import type { SurfaceLook } from "./content";
import { Words } from "./layouts/shared";

const CARBON: SurfaceLook = { kind: "carbon", scale: 1.15 };
const WIDTHS = ["expanded", "semi-expanded", "normal", "semi-condensed", "condensed", "extra-condensed"] as const;

/** Cuts a chapter's name into a plate, with its details beneath. The name keeps one height; its width gives way. */
const engrave =
  (rows: string[], notes: string[]): NonNullable<SurfaceLook["decal"]> =>
  (ctx, w, h) => {
    const pad = w * 0.07;
    const size = w * 0.186;
    const base = h * 0.535;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.font = `600 ${w * 0.043}px "Archivo", sans-serif`;
    ctx.fillText("Aaron", pad, pad + w * 0.03);
    ctx.font = `800 ${size}px "Archivo", sans-serif`;
    // One width for the whole board, set by its longest word.
    for (const width of WIDTHS) {
      ctx.fontStretch = width;
      if (rows.every((r) => ctx.measureText(r).width <= w - pad * 2)) break;
    }
    rows.forEach((r, i) => ctx.fillText(r, pad - size * 0.05, base - (rows.length - 1 - i) * size * 0.86));
    ctx.fontStretch = "normal";
    ctx.font = `600 ${w * 0.049}px "Archivo", sans-serif`;
    const step = h * 0.122;
    notes.forEach((n, i) => {
      const y = base + h * 0.075 + i * step;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(pad, y, w - pad * 2, 1);
      ctx.globalAlpha = 1;
      ctx.fillText(n, pad, y + step * 0.66);
    });
  };

/** One plate a chapter: its name, then its details, without saying the name twice. */
const PLATES = CHAPTERS.map((c): SurfaceLook => ({
  kind: "aluminium",
  scale: 2,
  engrave: 1,
  eager: true,
  decal: engrave(
    c.stop.toUpperCase().split(" "),
    c.facts.filter((f) => f.toLowerCase() !== c.stop.toLowerCase()),
  ),
}));

/**
 * The story as a pit board: the sign a crew holds out so that a driver can
 * read one message at a glance. It stays in view, and a fresh plate
 * slides up into the frame as each chapter arrives.
 */
const PitBoard = () => {
  const list = useRef<HTMLOListElement>(null);
  const read = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const items = [...list.current!.children] as HTMLElement[];
    let was = 0;
    return onFrame(() => {
      const mark = innerHeight * 0.58;
      const tops = items.map((el) => el.getBoundingClientRect());
      const end = tops[tops.length - 1].bottom;
      if (tops[0].top > innerHeight || end < 0) return false;
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1].top < mark) i++;
      const p = Math.min(1, Math.max(0, (mark - tops[0].top) / (end - tops[0].top)));
      read.current!.style.transform = `scaleX(${p.toFixed(4)})`;
      if (i !== was) {
        was = i;
        setNow(i);
      }
      return false;
    });
  }, []);

  return (
    <div className="wrap story">
      <div className="pitboard" aria-hidden="true">
        <div className="pitboard-frame">
          <Surface look={CARBON} />
        </div>
        <i className="pitboard-grip" />
        <div className="pitboard-slot">
          {PLATES.map((look, i) => (
            <div key={i} className={`pitboard-plate ${i <= now ? "is-in" : ""}`}>
              <Surface look={look} idle={i !== now} />
            </div>
          ))}
        </div>
        <div className="pitboard-read">
          <i ref={read} />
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
