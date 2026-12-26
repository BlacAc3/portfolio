import { start as word } from "../gl/decals";
import { click, clunk, hum, tap } from "./sound";
import { Spring } from "./springs";
import type { Act, Rig } from "./stage";
import { print, tone } from "./surfaces";

const OPEN = 2.3;
const AMBER = tone([1, 0.27, 0.05]);

/** Lift the guard, press, and the rest runs by itself. */
export const starter = (rig: Rig): Act => {
  const guard = rig.part("Guard");
  const button = rig.part("Button");
  const glow = rig.finish("Glow");
  const cap = rig.finish("Cap");
  glow.emissive = AMBER.clone();
  cap.map = print((ctx, s) => {
    ctx.fillStyle = "#1f1d1b";
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = "#8f897e";
    ctx.lineWidth = s * 0.0075;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, (s / 2 / 0.7) * 0.545, 0, 7);
    ctx.stroke();
    word(ctx, s, s, [s / 2, s / 2, s / 2 / 0.7]);
  }, 0.7);

  const lift = new Spring(0, 11, 0.55);
  const push = new Spring(0, 42, 0.75);
  const light = new Spring(0.35, 9);
  const engine = hum("engine");
  let open = false;
  let pressed = false;
  let running = false;
  let ran = 0;
  let hint = 0;
  let after = 0;
  let shut = true;

  const press = () => {
    if (pressed) return;
    pressed = true;
    clunk();
    tap(18);
  };
  const release = () => {
    if (!pressed) return;
    pressed = false;
    click(0.4);
    running = true;
    ran = 0;
    rig.tell("start");
  };
  const toggle = (to = !open) => {
    if (to === open) return;
    open = to;
    shut = false;
    click(0.6);
    tap();
  };
  const onButton = (x: number, y: number) => {
    const [bx, by] = rig.screen(button, 0, 0.39, 0);
    return Math.hypot(x - bx, (y - by) / Math.sin(rig.info.slant)) < 0.66;
  };
  const onGuard = (x: number, y: number) => {
    const [ax, ay] = rig.screen(guard, 0, 0.3, 0.55);
    const [bx, by] = rig.screen(guard, 0, 0.34, 1.6);
    return Math.hypot(x - ax, y - ay) < 0.55 || Math.hypot(x - bx, y - by) < 0.4;
  };
  let on: "button" | "guard" | null = null;

  return {
    update: (dt, now, awake) => {
      if (hint > 0) hint -= dt;
      if (after > 0) {
        after -= dt;
        // The keyboard asked for a press while the guard was down.
        if (after <= 0) {
          press();
          setTimeout(() => {
            release();
            rig.redraw();
          }, 130);
        }
      }
      let busy = lift.step(open ? OPEN : hint > 0 ? 0.32 : 0, dt);
      if (lift.x < 0) {
        lift.x = 0;
        if (lift.v < -1.5 && !shut) clunk();
        lift.v *= -0.28;
        shut = Math.abs(lift.v) < 0.2;
      }
      guard.rotation.x = -lift.x;
      busy = push.step(pressed ? 0.062 : 0, dt, 0.0002) || busy;
      if (running) {
        ran += dt;
        if (ran > 4.2) running = false;
        engine(Math.min(1, 0.12 + 0.5 * Math.exp(-((ran - 0.8) ** 2) * 5)), ran > 0.15 && ran < 3.4 ? 0.09 : 0);
        busy = true;
      }
      const breath = awake ? 0.12 * Math.sin(now * 0.0021) : 0;
      const want = running ? 2.6 : pressed ? 1.6 : 0.42 + breath;
      busy = light.step(want, dt, 0.004) || busy || awake;
      glow.emissiveIntensity = light.x * 0.95;
      // A running engine is felt more than seen.
      const shiver = running && !rig.calm ? Math.sin(now * 0.19) * 0.0022 * Math.min(1, 4.2 - ran) : 0;
      button.position.y = -push.x + shiver;
      return busy || hint > 0 || after > 0;
    },
    over: (x, y) => ((open ? onButton(x, y) : false) || onGuard(x, y) || (!open && onButton(x, y)) ? "pointer" : null),
    down: (x, y) => {
      hint = 0;
      if (open && onButton(x, y)) {
        on = "button";
        press();
        return true;
      }
      if (onGuard(x, y) || onButton(x, y)) {
        on = "guard";
        return true;
      }
      return false;
    },
    up: (tapped) => {
      if (on === "button") {
        if (tapped) release();
        else pressed = false;
      } else if (tapped) toggle();
      on = null;
    },
    control: (id, held) => {
      hint = 0;
      if (id === "guard" && held) toggle();
      if (id !== "start" || !held || after > 0) return;
      const wait = open ? 0.01 : 0.45;
      toggle(true);
      after = wait;
    },
    nudge: () => {
      if (!open) hint = 0.2;
    },
    dispose: () => engine(0, 0),
  };
};
