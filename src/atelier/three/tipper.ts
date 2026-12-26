import { drop, knock } from "./sound";
import type { Act, Rig } from "./stage";

/** Mouth up and resting on its stone, and mouth down and pouring, in radians. */
const REST = -0.31;
const DOWN = 0.46;
/** Seconds for the trickle to fill it. */
const FILL = 11;

/** Water moves its balance point past the axle; it tips, empties, and its heavy tail brings it back. */
export const tipper = (rig: Rig): Act => {
  const tube = rig.part("Tube");
  const trickle = rig.part("Trickle");
  const pour = rig.part("Pour");
  let turn = REST;
  let speed = 0;
  let water = 0.35;
  let tipping = false;
  let flow = 0;

  const tip = () => {
    if (tipping) return;
    water = 1;
    tipping = true;
    rig.tell("start");
  };
  const place = () => {
    tube.rotation.z = turn;
    const k = (turn - REST) / (DOWN - REST);
    trickle.scale.y = 0.50 + 1.12 * Math.min(1, Math.max(0, k * 1.6));
    pour.visible = flow > 0.02;
    pour.scale.set(0.35 + 0.65 * flow, 0.30, 0.35 + 0.65 * flow);
  };
  place();

  return {
    update: (dt) => {
      if (!rig.calm && !tipping) {
        water += dt / FILL;
        if (water >= 1) {
          water = 1;
          tipping = true;
        }
      }
      if (tipping) {
        const down = turn > DOWN - 0.12;
        if (turn > 0.1) water = Math.max(0, water - dt * 1.25);
        flow += ((turn > 0.12 && water > 0.03 ? 1 : 0) - flow) * Math.min(1, dt * 12);
        // Weight either side of the axle, against a little friction.
        speed += ((water > 0.12 ? 5.2 : -6.4) - speed * 1.1) * dt;
        turn += speed * dt;
        if (turn > DOWN) {
          turn = DOWN;
          if (down && speed > 1) drop();
          speed *= -0.12;
        }
        if (turn < REST) {
          turn = REST;
          if (speed < -0.5) knock(0.95);
          speed *= -0.24;
          if (Math.abs(speed) < 0.12 && water < 0.2) {
            speed = 0;
            water = 0;
            flow = 0;
            tipping = false;
          }
        }
      }
      place();
      return tipping;
    },
    over: (x, y) => {
      const [ax, ay] = rig.screen(tube, -1.3, 0.15, 0.1);
      const [bx, by] = rig.screen(tube, 1.05, -0.15, 0.1);
      return x > ax && x < bx && y > Math.min(ay, by) - 0.25 && y < Math.max(ay, by) + 0.25 ? "pointer" : null;
    },
    down: () => true,
    up: (tapped) => {
      if (tapped) tip();
    },
    control: (_id, down) => {
      if (down) tip();
    },
    nudge: () => {
      if (!tipping) water = Math.max(water, 0.8);
    },
  };
};
