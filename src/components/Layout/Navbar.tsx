import { useState, useEffect, type MouseEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { preloadShelf } from "../Shelf/loading";
import { jumpTo } from "../../lib/jump";
import { RiMenu4Line, RiCloseLine } from "react-icons/ri";
import ThemeToggle from "./ThemeToggle";

/** Hovering or focusing About starts loading the 3D drive's models. */
const aboutIntent = {
  onPointerEnter: () => void preloadShelf(),
  onFocus: () => void preloadShelf(),
};

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Work", href: "/work" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

const MOBILE_MENU_ID = "mobile-menu";

/** True when the keystroke is meant for a form control / editable region. */
const isTypingTarget = (el: Element | null) => {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    (el as HTMLElement).isContentEditable
  );
};

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Vim motions (h / l) for route navigation — ignored while typing or with modifiers.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (document.querySelector("dialog[open]")) return;
      if (e.key !== "h" && e.key !== "l") return;

      const currentIndex = navLinks.findIndex(
        (link) => link.href === location.pathname
      );
      const validIndex = currentIndex === -1 ? 0 : currentIndex;
      const nextIndex =
        e.key === "h"
          ? (validIndex - 1 + navLinks.length) % navLinks.length
          : (validIndex + 1) % navLinks.length;
      navigate(navLinks[nextIndex].href);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [location.pathname, navigate]);

  // Already home? Go back to the top instead of reloading the route.
  const homeJump = (href: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (href !== "/" || location.pathname !== "/") return;
    e.preventDefault();
    setIsMobileMenuOpen(false);
    jumpTo(0);
  };

  // Scroll to top and close the mobile menu on route change.
  useEffect(() => {
    window.scrollTo(0, 0);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Mobile menu: Escape closes it, page behind it doesn't scroll.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:px-5 focus:py-3 focus:rounded-full focus:bg-accent focus:text-canvas focus:font-bold focus:text-sm"
      >
        Skip to content
      </a>

      <motion.nav
        aria-label="Primary"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-0 z-50 w-full border-b px-5 transition-[padding,background-color,border-color] duration-300 md:px-6 short:py-1.5 ${
          isScrolled ? "border-ink/10 bg-canvas py-2.5" : "border-transparent py-5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between md:px-2">
          <Link
            to="/"
            aria-label="Blacac3 — home"
            onClick={homeJump("/")}
            className="text-xl md:text-2xl font-black tracking-tighter text-ink hover:text-accent transition-colors"
          >
            Blacac3<span className="text-accent">.</span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-6 lg:gap-10">
            <ul className="flex items-center gap-8 lg:gap-12">
              {navLinks.map((link) => {
                const active = location.pathname === link.href;
                return (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={homeJump(link.href)}
                      {...(link.href === "/about" ? aboutIntent : {})}
                      className={`relative group py-2 text-[15px] font-semibold transition-colors ${
                        active
                          ? "text-accent"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {link.name}
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0 left-0 h-[2px] bg-accent transition-all duration-300 ${
                          active ? "w-full" : "w-0 group-hover:w-full"
                        }`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <ThemeToggle />

            <Link
              to="/contact"
              className="press inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-bold text-canvas"
            >
              Hire me
            </Link>
          </div>

          {/* Mobile: theme switch + menu toggle — 44px touch targets */}
          <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            className="-mr-2 w-11 h-11 flex items-center justify-center text-ink"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls={MOBILE_MENU_ID}
          >
            {isMobileMenuOpen ? (
              <RiCloseLine size={28} aria-hidden="true" />
            ) : (
              <RiMenu4Line size={28} aria-hidden="true" />
            )}
          </button>
          </div>
        </div>
      </motion.nav>

      {/* Mobile menu overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id={MOBILE_MENU_ID}
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-40 bg-canvas md:hidden flex flex-col items-center justify-center"
          >
            <ul className="flex flex-col items-center gap-8">
              {navLinks.map((link) => {
                const active = location.pathname === link.href;
                return (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={homeJump(link.href)}
                      {...(link.href === "/about" ? aboutIntent : {})}
                      className={`text-4xl font-black uppercase tracking-tighter transition-colors ${
                        active
                          ? "text-accent"
                          : "text-ink/75 hover:text-ink"
                      }`}
                    >
                      {link.name}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/contact"
                  className="press mt-6 inline-flex min-h-14 items-center rounded-full bg-ink px-10 text-base font-bold text-canvas"
                >
                  Hire me
                </Link>
              </li>
            </ul>

            <div
              aria-hidden="true"
              className="absolute bottom-12 left-0 w-full px-8 flex justify-between items-end text-muted"
            >
              <p className="text-sm font-semibold">
                Blacac3 Portfolio
              </p>
              <p className="text-sm font-semibold">
                {new Date().getFullYear()}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
