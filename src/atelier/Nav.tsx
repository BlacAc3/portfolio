import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { STYLES, type Style } from "./content";
import Mark from "./Mark";
import { useStyle } from "./style";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/work", label: "Work" },
  { to: "/about", label: "About" },
];

const StyleSwitch = () => {
  const { style, setStyle } = useStyle();
  return (
    <fieldset className="switch">
      <legend className="sr-only">Site style</legend>
      {(Object.keys(STYLES) as Style[]).map((s) => (
        <label key={s} className={`switch-${s}`}>
          <input type="radio" name="style" value={s} checked={style === s} onChange={() => setStyle(s)} />
          <i aria-hidden="true" />
          <span>{STYLES[s].name}</span>
        </label>
      ))}
    </fieldset>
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
