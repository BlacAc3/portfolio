/**
 * One animation loop for the whole page. Each part is called once a frame and
 * returns true while it still has something to do; when nothing does, the loop
 * stops until `wake` is called.
 */
type Part = (now: number, dt: number) => boolean | void;

const parts = new Set<Part>();
let raf = 0;
let last = 0;

const frame = (now: number) => {
  raf = 0;
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  let busy = false;
  for (const part of parts) {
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

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

for (const type of ["scroll", "pointermove", "resize"] as const)
  window.addEventListener(type, wake, { passive: true });
document.addEventListener("visibilitychange", wake);
