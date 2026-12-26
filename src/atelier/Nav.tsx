import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { STYLES, type Style } from "./content";
import Mark from "./Mark";
import { useStyle } from "./style";
import { click, knock, setSound, soundOn } from "./three/sound";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/work", label: "Work" },
  { to: "/about", label: "About" },
];

const StyleSwitch = () => {
  const { style, setStyle } = useStyle();
  return (
    <fieldset className="switch">
      <legend className="sr-only">Colour mode</legend>
      {(["garden", "pitlane"] as Style[]).map((s) => (
        <label key={s} className={`switch-${s}`}>
          <input type="radio" name="style" value={s} checked={style === s} onChange={() => setStyle(s)} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {s === "garden" ? <path d="M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM12 2v2.200M12 19.800V22M2 12h2.200M19.800 12H22M4.930 4.930l1.560 1.560M17.510 17.510l1.560 1.560M4.930 19.070l1.560-1.560M17.510 6.490l1.560-1.560" /> : <path d="M20.200 14.400A8.600 8.600 0 0 1 9.600 3.800a8.600 8.600 0 1 0 10.600 10.600Z" />}
          </svg>
          <span>{STYLES[s].name}</span>
        </label>
      ))}
    </fieldset>
  );
};

/** The objects' mechanical sounds: off until asked for. */
const SoundSwitch = () => {
  const { style } = useStyle();
  const [on, set] = useState(soundOn);
  const flip = () => {
    setSound(!on);
    set(!on);
    if (!on) (style === "garden" ? knock : click)(0.6);
  };
  return (
    <button type="button" className="sound" aria-pressed={on} aria-label="Sound" onClick={flip}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4Z" fill="currentColor" />
        {on ? <path d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" /> : <path d="m15.4 9.6 4.8 4.8m0-4.8-4.8 4.8" />}
      </svg>
      <span aria-hidden="true">{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
};

const Nav = () => {
  const { pathname, key } = useLocation();
  const { style } = useStyle();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const links = useRef<HTMLUListElement>(null);
  const [dot, setDot] = useState<number | null>(null);

  useEffect(() => {
    const on = () => setStuck(scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => setOpen(false), [key]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  useLayoutEffect(() => {
    const place = () => {
      const a = links.current?.querySelector<HTMLElement>("[aria-current]");
      setDot(a ? a.offsetLeft + a.offsetWidth / 2 : null);
    };
    place();
    document.fonts.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname, style]);

  return (
    <header className={`nav ${stuck ? "is-stuck" : ""} ${open ? "is-open" : ""}`}>
      <nav aria-label="Main">
        <Link to="/" className="logo">
          The Black Ace
        </Link>
        <ul ref={links} id="nav-links" className="nav-links">
          {LINKS.map((l) => (
            <li key={l.to}>
              <Link to={l.to} aria-current={pathname === l.to ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <SoundSwitch />
          </li>
          <li className="nav-dot" aria-hidden="true" style={{ opacity: dot === null ? 0 : 1, transform: `translateX(${dot ?? 0}px)` }} />
        </ul>
        <StyleSwitch />
        <Link to={{ pathname, hash: "#contact" }} className="btn btn-line nav-contact">
          Contact <Mark />
        </Link>
        <button type="button" className="menu" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
        </button>
      </nav>
    </header>
  );
};

export default Nav;
