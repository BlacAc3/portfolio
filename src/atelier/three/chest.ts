import { knock, tap } from "./sound";
import { clamp, Spring } from "./springs";
import type { Act, Rig } from "./stage";

const ROWS = [
  { id: "top", part: "Top", z: 1.55, half: 0.18 },
  { id: "middle", part: "Middle", z: 1.095, half: 0.22 },
  { id: "bottom", part: "Bottom", z: 0.54, half: 0.275 },
];
const OPEN = 0.86;
const FRONT = 0.8;

/** Three drawers on wooden runners. Pull one, or tap it; opening one lets the last slide home. */
export const chest = (rig: Rig): Act => {
  const drawers = ROWS.map((r) => ({ ...r, body: rig.part(r.part), slide: new Spring(0, 8.5, 0.92), to: 0, home: true }));
  let held: (typeof drawers)[number] | null = null;
  let hint = 0;

  const find = (x: number, y: number) =>
    drawers.find((d) => {
      const [ax, ay] = rig.screen(d.body, -1.08, d.z + d.half, FRONT);
      const [bx] = rig.screen(d.body, 1.08, d.z + d.half, FRONT);
      const [, cy] = rig.screen(d.body, 1.08, d.z - d.half, FRONT);
      const [, dy] = rig.screen(d.body, -1.08, d.z - d.half, FRONT);
      return x > Math.min(ax, bx) && x < Math.max(ax, bx) && y > ay - 0.12 && y < Math.max(cy, dy) + 0.06;
    });
  const settle = (d: (typeof drawers)[number], open: boolean) => {
    d.to = open ? OPEN : 0;
    d.home = false;
    if (open) {
      drawers.forEach((o) => {
        if (o !== d && o.to) {
          o.to = 0;
          o.home = false;
        }
      });
      rig.tell(d.id);
      knock(0.3);
      tap();
    } else if (!drawers.some((o) => o.to)) rig.tell("");
  };

  return {
    update: (dt) => {
      if (hint > 0) hint -= dt;
      let busy = hint > 0;
      for (const d of drawers) {
        if (d !== held) busy = d.slide.step(hint > 0 && d.id === "middle" ? 0.2 : d.to, dt) || busy;
        // It meets the back of the case with a soft knock.
        if (d.slide.x <= 0.004 && !d.home && !d.to && d !== held) {
          d.home = true;
          knock(clamp(0.3 - d.slide.v * 0.08, 0.2, 0.7));
        }
        if (d.slide.x < 0) d.slide.set(0);
        d.body.position.z = d.slide.x;
      }
      return busy || held !== null;
    },
    over: (x, y) => (find(x, y) ? "grab" : null),
    down: (x, y) => {
      hint = 0;
      held = find(x, y) ?? null;
      return held !== null;
    },
    move: (_x, _y, dx, dy, dt) => {
      if (!held) return;
      // Towards the viewer is down the picture, and a little to one side.
      const pull = dy * Math.sin(rig.info.slant) * 1.7 + dx * Math.sin(rig.info.yaw);
      const was = held.slide.x;
      held.slide.x = clamp(was + pull, 0, OPEN * 1.04);
      held.slide.v = (held.slide.x - was) / dt;
      held.home = false;
    },
    up: (tapped) => {
      if (!held) return;
      const d = held;
      held = null;
      settle(d, tapped ? !d.to : d.slide.x + d.slide.v * 0.12 > OPEN * 0.42);
    },
    control: (id, down) => {
      const d = drawers.find((o) => o.id === id);
      if (d && down) settle(d, !d.to);
    },
    nudge: () => {
      hint = 0.28;
    },
  };
};
