import { knock, tap } from "./sound";
import { clamp, Spring } from "./springs";
import type { Act, Rig } from "./stage";

/** How far the panel travels: from meeting the fixed one to standing in front of it. */
const FAR = 1.47;
const START = 0.92;

export const screen = (rig: Rig): Act => {
  const panel = rig.part("Panel");
  const slide = new Spring(START, 6.5, 1);
  let to = START;
  let held = false;
  let end = true;

  const over = (x: number, y: number) => {
    const [ax, ay] = rig.screen(panel, -1.55, 2.25, 0.1);
    const [bx, by] = rig.screen(panel, 0.08, 0.15, 0.1);
    return x > ax && x < bx && y > ay - 0.25 && y < by + 0.25;
  };
  const go = (x: number) => {
    to = clamp(x, 0, FAR);
    end = false;
    rig.tell(to > FAR * 0.8 ? "open" : to < FAR * 0.15 ? "shut" : "half");
    tap();
  };

  return {
    update: (dt) => {
      const busy = held || slide.step(to, dt);
      // A soft knock as it reaches either post.
      if (!held && !end && (to === 0 || to === FAR) && Math.abs(slide.x - to) < 0.012) {
        end = true;
        knock(0.35);
      }
      panel.position.x = slide.x;
      return busy;
    },
    over: (x, y) => (over(x, y) ? "grab" : null),
    down: (x, y) => (held = over(x, y)),
    move: (_x, _y, dx, _dy, dt) => {
      if (!held) return;
      const was = slide.x;
      slide.x = clamp(was + dx / Math.cos(rig.info.yaw), 0, FAR);
      slide.v = (slide.x - was) / dt;
    },
    up: (tapped) => {
      if (!held) return;
      held = false;
      if (tapped) return go(slide.x > FAR * 0.9 ? 0 : FAR);
      const x = slide.x + slide.v * 0.18;
      go(x > FAR * 0.8 ? FAR : x < FAR * 0.15 ? 0 : x);
    },
    control: (id, down) => {
      if (down) go(id === "open" ? FAR : 0);
    },
    nudge: () => {
      slide.v += 1.1;
    },
  };
};
