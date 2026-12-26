import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 to 1 as v goes from a to b. */
export const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Where the visitor is along the shelf: -1 at the opening, 0 at the first
 * stop, 7 at the last. `u` rests at each stop while it is read; `p` never
 * rests, so an object can keep moving with the scroll while the shelf is
 * still. The page writes both; the scene reads them.
 */
export const shelf = { u: -1, p: -1 };
/** 1 when stop `i` is centred, 0 by the time it is `reach` away. */
export const nearness = (i: number, reach = 0.5) => smooth(1 - clamp01(Math.abs(shelf.u - i) / reach));

export interface Spring {
  x: number;
  v: number;
  to: number;
}

/**
 * Springs that wake the canvas when they have somewhere to go and let it
 * sleep once they arrive. `apply` runs every drawn frame.
 */
export const useSprings = (
  count: number,
  { k = 170, c = 18, still, order = 0 }: { k?: number; c?: number; still: boolean; /** Negative runs before the frame's other work. */ order?: number },
  apply: (springs: Spring[], dt: number) => void,
) => {
  const invalidate = useThree((s) => s.invalidate);
  const ref = useRef<Spring[]>([]);
  while (ref.current.length < count) ref.current.push({ x: 0, v: 0, to: 0 });
  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    let moving = false;
    for (const s of ref.current) {
      if (still) {
        s.x = s.to;
        s.v = 0;
        continue;
      }
      for (let n = 0; n < 4; n++) {
        s.v += (k * (s.to - s.x) - c * s.v) * (dt / 4);
        s.x += s.v * (dt / 4);
      }
      if (Math.abs(s.to - s.x) > 0.0005 || Math.abs(s.v) > 0.003) moving = true;
      else {
        s.x = s.to;
        s.v = 0;
      }
    }
    apply(ref.current, dt);
    if (moving) invalidate();
  }, order);
  return ref;
};

/** Runs `onPress` for every press after the object appeared, not for old ones. */
export const usePress = (presses: number, onPress: () => void) => {
  const invalidate = useThree((s) => s.invalidate);
  const seen = useRef(presses);
  const fn = useRef(onPress);
  useEffect(() => {
    fn.current = onPress;
  });
  useEffect(() => {
    if (seen.current === presses) return;
    seen.current = presses;
    fn.current();
    invalidate();
  }, [presses, invalidate]);
};
