import { gate as numbers } from "../gl/decals";
import { click, tap } from "./sound";
import { clamp, Spring } from "./springs";
import type { Act, Rig } from "./stage";
import { print } from "./surfaces";

const COLS = [-0.52, 0, 0.52];
const THROW = 0.36;
/** The lever turns about a point this far under the plate. */
const DEEP = 2.2;
const KNOB = 0.95;

const spot = (gear: number): [number, number] => [COLS[Math.floor((gear - 1) / 2)], gear % 2 ? THROW : -THROW];

/**
 * The lever may only go where the slots let it: along a column, or across the
 * middle. Dragging, tapping a gear and the keyboard all just say where it
 * should end up, and it finds the way there.
 */
export const gate = (rig: Rig): Act => {
  const lever = rig.part("Lever");
  const bridge = rig.part("Bridge");
  const rods = [rig.part("RodX"), rig.part("RodY")];
  const rockers = [rig.part("RockerX"), rig.part("RockerY")];
  const home = lever.position.y;

  const face = rig.finish("TiPlate");
  const ink = print((ctx, s) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, s, s);
    numbers(ctx, s, s, [s / 2, s / 2, s / 2 / 1.05]);
  }, 1.05);
  face.map = ink;

  let gear = 3;
  const [x0, y0] = spot(gear);
  const x = new Spring(x0, 26);
  const y = new Spring(y0, 30, 0.72);
  let want: [number, number] = [x0, y0];
  let held = false;
  let grip: [number, number] = [0, 0];
  let seated = true;
  let hint = 0;

  /** The next place to head for, given where the lever is. */
  const next = (): [number, number] => {
    const across = Math.abs(want[0] - x.x);
    if (Math.abs(y.x) > 0.035) {
      const col = COLS.reduce((a, b) => (Math.abs(b - x.x) < Math.abs(a - x.x) ? b : a));
      return [col, across > 0.2 ? 0 : want[1]];
    }
    const col = COLS.reduce((a, b) => (Math.abs(b - want[0]) < Math.abs(a - want[0]) ? b : a));
    const there = Math.abs(x.x - col) < 0.035;
    return [Math.abs(want[1]) > 0.06 || !held ? col : clamp(want[0], COLS[0], COLS[2]), there ? want[1] : 0];
  };

  const choose = (g: number) => {
    gear = g;
    want = spot(g);
    seated = false;
  };

  const pose = (shake: number) => {
    const px = x.x;
    const pz = -y.x;
    lever.position.set(px, home, pz);
    lever.rotation.set(pz / DEEP + shake, 0, -px / DEEP + shake * 0.6);
    bridge.position.z = pz * 0.91;
    [px * 0.115, y.x * 0.165].forEach((d, i) => {
      rods[i].position.x = d;
      rockers[i].rotation.z = -Math.asin(clamp(d / 0.13, -0.9, 0.9));
    });
  };

  /** Where the pointer asks the lever to be, on the plate. */
  const under = (px: number, py: number): [number, number] => {
    const t = rig.info.yaw;
    const rise = 1 + KNOB / DEEP;
    const a = px / rise;
    const b = py / rise / Math.sin(rig.info.slant);
    return [a * Math.cos(t) - b * Math.sin(t), -(a * Math.sin(t) + b * Math.cos(t))];
  };

  /** The gear whose slot end lies under a point, if any. */
  const slot = (px: number, py: number) => {
    let best = 0;
    let near = 0.24;
    for (let g = 1; g <= 6; g++) {
      const [cx, cy] = spot(g);
      const [sx, sy] = rig.screen(rig.turntable, cx, 0.65, -cy);
      const d = Math.hypot(px - sx, py - sy);
      if (d < near) {
        near = d;
        best = g;
      }
    }
    return best;
  };

  const onLever = (px: number, py: number) => {
    const [kx, ky] = rig.screen(lever, 0, KNOB, 0);
    const [fx, fy] = rig.screen(lever, 0, 0.05, 0);
    if (Math.hypot(px - kx, py - ky) < 0.34) return true;
    const t = clamp(((px - fx) * (kx - fx) + (py - fy) * (ky - fy)) / ((kx - fx) ** 2 + (ky - fy) ** 2), 0, 1);
    return Math.hypot(px - fx - (kx - fx) * t, py - fy - (ky - fy) * t) < 0.13;
  };

  let tapped = 0;
  return {
    update: (dt, now, awake) => {
      if (hint > 0) {
        hint -= dt;
        if (hint <= 0) want = spot(gear);
      }
      const [tx, ty] = next();
      const mx = x.step(tx, dt);
      let my = y.step(ty, dt);
      if (Math.abs(y.x) > THROW) {
        // The end of the slot: metal on metal.
        y.x = Math.sign(y.x) * THROW;
        y.v *= -0.22;
        my = Math.abs(y.v) > 0.05 || my;
      }
      const home_ = Math.hypot(want[0] - x.x, want[1] - y.x);
      if (!seated && !held && home_ < 0.02) {
        seated = true;
        click(0.8);
        tap(10);
        rig.tell(String(gear));
      }
      // An engine turning over somewhere below.
      const shake = awake && !held ? (Math.sin(now * 0.083) + Math.sin(now * 0.131 + 1)) * 0.0016 : 0;
      pose(shake);
      return mx || my || awake || home_ > 0.02 || hint > 0;
    },
    over: (px, py) => (onLever(px, py) ? "grab" : slot(px, py) ? "pointer" : null),
    down: (px, py, touch) => {
      tapped = slot(px, py);
      const lev = onLever(px, py);
      if (!lev && !tapped) return false;
      hint = 0;
      // On a phone the page must keep scrolling, so gears are tapped there, not dragged.
      if (lev && !touch) {
        held = true;
        tapped = 0;
        const [ux, uy] = under(px, py);
        grip = [x.x - ux, y.x - uy];
        want = [x.x, y.x];
      } else if (lev && !tapped) tapped = (gear % 6) + 1;
      return true;
    },
    move: (px, py) => {
      if (!held) return;
      const [ux, uy] = under(px, py);
      const was = Math.abs(want[1]) > THROW * 0.8;
      want = [clamp(ux + grip[0], COLS[0], COLS[2]), clamp(uy + grip[1], -THROW, THROW)];
      if (!was && Math.abs(want[1]) > THROW * 0.8) click(0.35);
    },
    up: (tap_) => {
      if (!held) {
        if (tap_ && tapped) choose(tapped);
        return;
      }
      held = false;
      // Let go between gears and it drops into the nearest one.
      const col = COLS.reduce((a, b, i) => (Math.abs(b - x.x) < Math.abs(COLS[a] - x.x) ? i : a), 0);
      choose(col * 2 + (y.x >= 0 ? 1 : 2));
    },
    control: (id) => {
      hint = 0;
      choose(Number(id));
    },
    nudge: () => {
      want = [x.x, THROW * 0.35];
      hint = 0.22;
    },
  };
};
