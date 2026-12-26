import { useEffect, useId, useRef, useState } from "react";
import { free, reducedMotion } from "../loop";
import { PROPS, type PropName } from "./props";
import { live as stages } from "./registry";
import type { Mounted } from "./stage";

interface Props {
  name: PropName;
  /** Centre and size of the object within its parent, in CSS pixels. */
  place: (w: number, h: number) => [number, number, number];
  onAct?: (id: string) => void;
  /** Chosen at first, for objects where one control is always in effect. */
  first?: string;
  /** False while something covers it. */
  shown?: boolean;
}

/** Hints are shown until the object has been used once, this visit. */
const learned = new Set<string>();

/**
 * One touchable object: its picture, real buttons for keyboards and screen
 * readers, and a short hint. A still of the same model stands in until the
 * 3D code and model arrive, and stays if they never do.
 */
const Handle = ({ name, place, onAct, first, shown = true }: Props) => {
  const info = PROPS[name];
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Mounted | null>(null);
  const act = useRef(onAct);
  act.current = onAct;
  const seen = useRef(false);
  const load = useRef<(() => void) | null>(null);
  const open = useRef(shown);
  open.current = shown;
  const [live, setLive] = useState(false);
  const [known, setKnown] = useState(() => learned.has(name));
  const [value, setValue] = useState(first ?? "");
  const group = useId();

  useEffect(() => {
    const el = box.current!;
    const parent = el.parentElement!;
    let gone = false;
    seen.current = false;
    let asked = false;
    let timer = 0;
    let later = 0;

    const fit = () => {
      const [x, y, r] = place(parent.offsetWidth, parent.offsetHeight);
      const [a, b] = info.reach;
      Object.assign(el.style, { left: `${x - a * r}px`, top: `${y - b * r}px`, width: `${2 * a * r}px`, height: `${2 * b * r}px` });
      stage.current?.resize();
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(parent);

    const fetchIt = async () => {
      try {
        // Its lettering is drawn in the site's own typefaces, so wait for those too.
        const faces = info.faces.map((f) => document.fonts.load(f));
        const [{ mount }] = await Promise.all([import("./stage"), Promise.allSettled(faces)]);
        await free();
        if (gone) return;
        const m = await mount(view.current!, name, {
          tell: (id) => {
            setValue(id);
            act.current?.(id);
          },
          used: () => {
            learned.add(name);
            setKnown(true);
          },
        });
        if (gone) return m.remove();
        stage.current = m;
        stages.set(name, m);
        m.resize();
        m.see(seen.current && open.current);
        setLive(true);
      } catch (e) {
        // No WebGL or no connection: the still picture stays.
        console.info(`${name} stays a picture:`, e);
      }
    };

    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || asked) return;
        asked = true;
        let begun = false;
        load.current = () => {
          if (!begun) fetchIt();
          begun = true;
        };
        // What can be seen comes first; the rest follow once things are quiet.
        if (open.current) load.current();
        else later = window.setTimeout(load.current, 6000);
      },
      { rootMargin: "120% 0px" },
    );
    near.observe(parent);
    const onScreen = new IntersectionObserver(
      ([e]) => {
        seen.current = e.isIntersecting;
        stage.current?.see(seen.current && open.current);
        clearTimeout(timer);
        if (e.intersectionRatio > 0.6 && open.current && !learned.has(name) && !reducedMotion())
          timer = window.setTimeout(() => stage.current?.nudge(), 1100);
      },
      { threshold: [0, 0.6] },
    );
    onScreen.observe(el);
    return () => {
      gone = true;
      load.current = null;
      clearTimeout(timer);
      clearTimeout(later);
      sizes.disconnect();
      near.disconnect();
      onScreen.disconnect();
      stage.current?.remove();
      if (stages.get(name) === stage.current) stages.delete(name);
      stage.current = null;
    };
  }, [name, place, info]);

  useEffect(() => {
    if (shown) load.current?.();
    stage.current?.see(seen.current && shown);
  }, [shown]);

  const use = (id: string, held: boolean) => {
    learned.add(name);
    setKnown(true);
    stage.current?.control(id, held);
  };

  return (
    <div ref={box} className={`prop prop-${name} ${live ? "is-live" : ""}`}>
      <img src={`${import.meta.env.BASE_URL}models/atelier/${name}.webp`} alt="" loading="lazy" draggable={false} />
      <canvas ref={view} aria-hidden="true" />
      {live && (
        <fieldset className="prop-keys">
          <legend className="sr-only">{info.title}</legend>
          {info.controls.map((c) =>
            info.kind === "pick" ? (
              <label key={c.id}>
                <input type="radio" name={group} value={c.id} checked={value === c.id} onChange={() => { setValue(c.id); use(c.id, false); }} />
                <span>{c.label}</span>
              </label>
            ) : (
              <button
                key={c.id}
                type="button"
                onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); use(c.id, true); } }}
                onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); use(c.id, false); } }}
                onClick={() => { use(c.id, true); use(c.id, false); }}
                onBlur={() => stage.current?.control("", false)}
              >
                {c.label}
              </button>
            ),
          )}
        </fieldset>
      )}
      {live && <span className={`prop-hint ${known ? "is-known" : ""}`} aria-hidden="true">{info.hint}</span>}
    </div>
  );
};

export default Handle;
