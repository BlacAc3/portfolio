import { DIAL_FROM, DIAL_SWEEP, gauge } from "../gl/decals";
import { hum } from "./sound";
import type { Act, Rig } from "./stage";
import { print } from "./surfaces";

/** Thousands of revs a minute: ticking over, held for the start, and as far as it goes. */
const IDLE = 1.1;
const LAUNCH = 8.1;
const LIMIT = 9.7;

/**
 * The needle follows an engine that gains revs faster than it loses them.
 * It wakes when the footer arrives and holds at launch revs.
 */
export const dial = (rig: Rig): Act => {
  const needle = rig.part("Needle");
  const gears = [rig.part("GearA"), rig.part("GearB")];
  rig.finish("Face").map = print((ctx, s) => {
    const g = ctx.createConicGradient(0.6, s / 2, s / 2);
    // Fine circular graining catches the light in two opposite fans.
    for (let i = 0; i <= 24; i++) {
      const v = 30 + 9 * Math.cos((i / 24) * Math.PI * 4);
      g.addColorStop(i / 24, `rgb(${v},${v * 0.97},${v * 0.94})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.lineWidth = 1;
    for (let r = 6; r < s / 2; r += 3) {
      ctx.strokeStyle = `rgb(255 245 230 / ${0.015 + 0.02 * ((r * 7) % 5) * 0.25})`;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, r, 0, 7);
      ctx.stroke();
    }
    gauge(ctx, s, s, [s / 2, s / 2, s / 2 / 0.9]);
  }, 0.9, 1024);

  const engine = hum("engine");
  let revs = rig.calm ? LAUNCH : 0;
  let pos = revs;
  let vel = 0;
  let since = 0;
  let held = false;
  let used = false;
  let cut = 0;

  return {
    update: (dt, now, awake) => {
      since = awake || held ? since + dt : since;
      const settled = used || since > 0.9 || rig.calm ? LAUNCH : IDLE;
      let want = settled;
      if (held) {
        // At the limit the ignition cuts, and the needle bounces off it.
        if (revs > LIMIT) cut = 0.07;
        cut = Math.max(0, cut - dt);
        want = cut > 0 ? 7.5 : 11.5;
      }
      revs += (want - revs) * (1 - Math.exp(-dt * (cut > 0 ? 9 : want > revs ? 4.2 : 2.4)));
      const shake = awake || held ? (Math.sin(now * 0.071) + Math.sin(now * 0.113 + 1)) * 0.03 : 0;
      for (let i = 0; i < 4; i++) {
        vel += ((revs + shake - pos) * 520 - vel * 27) * (dt / 4);
        pos += vel * (dt / 4);
      }
      pos = Math.max(-0.05, Math.min(10.1, pos));
      needle.rotation.y = (-(DIAL_FROM + (pos / 10) * DIAL_SWEEP) * Math.PI) / 180;
      if (!rig.calm && (awake || held)) {
        const turn = dt * revs * 0.55;
        gears[0].rotation.y += turn;
        gears[1].rotation.y -= turn * (20 / 11);
      }
      engine(Math.min(1, pos / 10), held || revs > LAUNCH + 0.4 ? 0.13 : 0);
      return awake || held || Math.abs(revs - pos) > 0.004 || Math.abs(want - revs) > 0.004;
    },
    over: (x, y) => (Math.hypot(x, y) < 1 ? "pointer" : null),
    down: (x, y) => {
      if (Math.hypot(x, y) > 1) return false;
      held = used = true;
      return true;
    },
    up: () => {
      held = false;
    },
    control: (_, down) => {
      held = down;
      if (down) used = true;
    },
    dispose: () => engine(0, 0),
  };
};
