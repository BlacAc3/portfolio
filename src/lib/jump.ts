/**
 * Scroll to a point on the page: a smooth native scroll when it is close by,
 * a straight cut when it is far, so nobody watches the page fly past.
 */
export function jumpTo(y: number) {
  const top = Math.max(0, Math.round(y));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const far = Math.abs(window.scrollY - top) > window.innerHeight * 1.5;
  window.scrollTo({ top, behavior: reduced || far ? "instant" : "smooth" });
}
