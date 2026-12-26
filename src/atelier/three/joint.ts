import { knock, tap } from "./sound";
import { Spring } from "./springs";
import type { Act, Rig } from "./stage";

const OUT = 1.18;
const SLIDE = 0.15;

/** The key comes out, then the halves slide until their tongues clear, and only then lift. */
export const joint = (rig: Rig): Act => {
  const key = rig.part("Key");
  const right = rig.part("Right");
  const pull = new Spring(0, 7, 1);
  const part = new Spring(0, 5.5, 1);
  let state = 0;
  let quiet = true;
  let hint = 0;

  const go = (next: number) => {
    if (next === state) return;
    state = next;
    quiet = false;
    rig.tell(["locked", "key", "apart"][state]);
    tap();
  };
  const near = (x: number, y: number, on: typeof key, a: [number, number, number], r: number) => {
    const [px, py] = rig.screen(on, ...a);
    return Math.hypot(x - px, y - py) < r;
  };

  return {
    update: (dt) => {
      if (hint > 0) hint -= dt;
      // Neither moves until the other is out of its way.
      const keyTo = state ? OUT : part.x < 0.01 ? (hint > 0 ? 0.16 : 0) : OUT;
      const partTo = state === 2 && pull.x > OUT * 0.8 ? 1 : 0;
      const a = pull.step(keyTo, dt);
      const b = part.step(partTo, dt);
      if (!a && !b && !quiet && keyTo === (state ? OUT : 0) && partTo === (state === 2 ? 1 : 0)) {
        quiet = true;
        knock(state === 0 ? 0.6 : 0.4);
      }
      key.position.z = pull.x;
      // It also drops to the board once it is clear of the beam.
      const fall = Math.max(0, pull.x - 0.92) / (OUT - 0.92);
      key.position.y = -0.345 * fall * fall;
      const along = Math.min(1, part.x / 0.35);
      const lift = Math.max(0, part.x - 0.35) / 0.65;
      right.position.x = SLIDE * along + 0.12 * lift;
      right.position.y = 0.62 * lift * lift * (3 - 2 * lift);
      return a || b || hint > 0 || !quiet;
    },
    over: () => "pointer",
    down: () => true,
    up: (tapped) => {
      if (tapped) go(state === 0 ? 1 : state === 1 ? 2 : 0);
    },
    move: (x, y, dx, dy, dt) => {
      // Drawing the key by hand: a pull towards you is enough.
      if (state === 0 && dy / dt > 1.2 && near(x, y, key, [0, 0.43, 0.5], 0.6)) go(1);
      else if (state === 1 && (dx - dy) / dt > 2 && near(x, y, right, [1.2, 0.5, 0.3], 0.8)) go(2);
    },
    control: (id, down) => {
      if (!down) return;
      if (id === "key") go(state ? 0 : 1);
      else go(state === 2 ? 1 : 2);
    },
    nudge: () => {
      hint = 0.35;
    },
  };
};
