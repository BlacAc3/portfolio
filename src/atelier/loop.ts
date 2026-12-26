/**
 * One animation loop for the whole page. Each part is called once a frame and
 * returns true while it still has something to do; when nothing does, the loop
 * stops until `wake` is called.
 */
type Part = (now: number, dt: number) => boolean | void;

const parts = new Set<Part>();
let raf = 0;
/** While something fills the whole screen, only that is drawn. */
let only: Part | null = null;
let waiting: (() => void)[] = [];
let last = 0;

const frame = (now: number) => {
  raf = 0;
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  let busy = false;
  for (const part of only ? [only] : parts) {
    // One part failing must not freeze the others.
    try {
      busy = part(now, dt) === true || busy;
    } catch (error) {
      reportError(error);
    }
  }
  if (busy) wake();
};

export const wake = () => {
  if (raf || document.hidden) return;
  // After a pause, measure from now, not from the last frame before it.
  if (performance.now() - last > 100) last = performance.now() - 16;
  raf = requestAnimationFrame(frame);
};

export const onFrame = (part: Part) => {
  parts.add(part);
  wake();
  return () => void parts.delete(part);
};

/** Runs `part` alone until it is released. Everything else picks up where it was. */
export const alone = (part: Part) => {
  only = part;
  wake();
  return () => {
    only = null;
    waiting.forEach((go) => go());
    waiting = [];
    wake();
  };
};

/** Resolves when nothing is holding the screen, for heavy work that can wait. */
export const free = () => new Promise<void>((go) => (only ? waiting.push(go) : go()));

/** Places everything that follows the scroll, for when the browser is giving out no frames. */
export const arrange = () => {
  for (let i = 0; i < 2; i++) for (const part of parts) part(performance.now(), 0.016);
};

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

for (const type of ["scroll", "pointermove", "resize"] as const)
  window.addEventListener(type, wake, { passive: true });
document.addEventListener("visibilitychange", wake);
