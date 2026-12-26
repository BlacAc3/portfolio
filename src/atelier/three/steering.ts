import * as THREE from "three";
import { controls, screen } from "../gl/decals";
import { click, tap } from "./sound";
import { clamp, Spring } from "./springs";
import type { Act, Rig } from "./stage";
import { CREAM, CU, print, tone } from "./surfaces";

const BUTTONS = ["UX", "DEV", "API", "LOG", "TEST", "RUN", "DB", "CI", "GO", "OK"] as const;
/** Buttons with something to say; the rest just press. */
const SPEAKS = ["UX", "API", "DB", "RUN"];
const LOCK = 1.9;
const LIGHTS = 15;

const ink = "#ece5d8";
const copper = "#c98d5b";
const dim = "#4b4740";

/** What each button brings up. Pictures of the idea, with no invented figures. Drawn on a 960 by 540 screen. */
const PAGES: Record<string, (c: CanvasRenderingContext2D, t: number) => void> = {
  UX: (c, t) => {
    const k = Math.min(1, t * 2.2);
    c.strokeStyle = ink;
    c.lineWidth = 7;
    c.strokeRect(70, 120, 820 * k, 340);
    c.fillStyle = copper;
    c.fillRect(105, 155, 330 * k, 120);
    c.fillStyle = dim;
    [0, 1, 2].forEach((i) => c.fillRect(480, 160 + i * 42, (370 - i * 70) * k, 22));
    [0, 1, 2].forEach((i) => c.fillRect(105 + i * 255, 315, 225 * k, 105));
  },
  API: (c, t) => {
    const at = [150, 480, 810];
    c.strokeStyle = dim;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(150, 290);
    c.lineTo(810, 290);
    c.stroke();
    const p = Math.min(1, t * 1.1);
    c.strokeStyle = copper;
    c.beginPath();
    c.moveTo(150, 290);
    c.lineTo(150 + 660 * p, 290);
    c.stroke();
    ["APP", "API", "DATA"].forEach((n, i) => {
      const lit = p >= i / 2 - 0.02;
      c.fillStyle = lit ? copper : "#191715";
      c.strokeStyle = lit ? copper : dim;
      c.lineWidth = 8;
      c.beginPath();
      c.arc(at[i], 290, 52, 0, 7);
      c.fill();
      c.stroke();
      c.fillStyle = ink;
      c.textAlign = "center";
      c.fillText(n, at[i], 415);
    });
  },
  DB: (c, t) => {
    const row = Math.min(4, Math.floor(t * 7));
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === 3 && t > 0.75 ? copper : i <= row ? dim : "#191715";
      [0, 1, 2].forEach((j) => c.fillRect(70 + [0, 190, 560][j], 130 + i * 68, [160, 340, 260][j], 46));
    }
  },
  RUN: (c, t) => {
    c.textAlign = "left";
    ["BUILD", "TEST", "SHIP"].forEach((n, i) => {
      const done = t > 0.25 + i * 0.35;
      c.fillStyle = done ? copper : dim;
      c.beginPath();
      c.arc(120, 180 + i * 115, 30, 0, 7);
      c.fill();
      if (done) {
        c.strokeStyle = "#14110f";
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(107, 181 + i * 115);
        c.lineTo(117, 192 + i * 115);
        c.lineTo(135, 168 + i * 115);
        c.stroke();
      }
      c.fillStyle = done ? ink : "#8d877c";
      c.fillText(n, 190, 184 + i * 115);
    });
  },
};

/** Turn it, and it comes back to centre. Its buttons bring up the work behind each app. */
export const steering = (rig: Rig): Act => {
  const wheel = rig.part("Wheel");
  const caps = BUTTONS.map((n) => ({ name: n as string, part: rig.part(`Btn_${n}`), spring: new Spring(0, 45, 0.8), rest: 0, down: 0 }));
  caps.forEach((c) => (c.rest = c.part.position.y));

  // One sheet of printing covers every cap and scale, colours included.
  const sheet = print((ctx, s) => {
    const u = s / 2 / 1.05;
    ctx.fillStyle = "#2a2826";
    ctx.fillRect(0, 0, s, s);
    ctx.translate(s / 2, s / 2);
    ctx.scale(u, u);
    const col = (c: readonly number[], k: number) => `#${tone(c, k).getHexString()}`;
    for (const [x, y, c] of [[-0.645, 0.5, col(CREAM, 0.8)], [-0.645, 0.1, col(CU, 0.85)], [0.645, 0.3, col(CU, 0.85)], [0.645, 0.1, col(CREAM, 0.8)], [-0.835, 0.65, col(CU, 0.85)], [0.835, 0.65, col(CREAM, 0.8)]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, -y, 0.066, 0, 7);
      ctx.fill();
    }
    controls(ctx);
  }, 1.05, innerWidth < 720 ? 1024 : 2048);
  ["CapCream", "CapCopper", "CapDark", "Scale"].forEach((n) => (rig.finish(n).map = sheet));

  // The screen is a live drawing.
  const view = document.createElement("canvas");
  view.width = 960;
  view.height = 540;
  const pen = view.getContext("2d")!;
  const live = new THREE.CanvasTexture(view);
  live.colorSpace = THREE.SRGBColorSpace;
  live.flipY = false;
  live.anisotropy = 8;
  // The glass is 0.96 by 0.54, centred 0.33 above the middle of the wheel.
  live.repeat.set(4 / 0.96, 4 / 0.54);
  live.offset.set(0.5 - 2 / 0.96, 0.5 - (0.5 - 0.33 / 4) * (4 / 0.54));
  const glass = rig.finish("Screen");
  Object.assign(glass, { color: new THREE.Color(0x030303), roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.05, map: null, emissiveMap: live, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1 });
  let page = "";
  let shown = 0;
  const draw = () => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = "#0b0b0a";
    pen.fillRect(0, 0, 960, 540);
    if (!page) {
      screen(pen, 960, 540, [480, 270, 1000]);
    } else {
      pen.font = '600 50px "JetBrains Mono", monospace';
      pen.textBaseline = "middle";
      pen.textAlign = "left";
      pen.fillStyle = ink;
      pen.fillText(page, 70, 66);
      pen.fillStyle = dim;
      pen.fillRect(70, 100, 820, 4);
      PAGES[page](pen, rig.calm ? 9 : shown);
    }
    live.needsUpdate = true;
  };
  draw();

  const leds = Array.from({ length: LIGHTS }, (_, i) => rig.finish(`Led${String(i).padStart(2, "0")}`));
  leds.forEach((m, i) => (m.emissive = tone(i < 5 ? CREAM : i < 10 ? CU : [1, 0.24, 0.06], 1)));
  const sides = rig.finish("LedSide");
  sides.emissive = tone(CU);
  const lit = leds.map(() => new Spring(0, 22));

  const turn = new Spring(0, 9, 0.5);
  let want = 0;
  let held = false;
  let hint = 0;
  let sweep = rig.calm ? 9 : -0.4;
  let pressed = -1;

  const press = (i: number) => {
    pressed = i;
    caps[i].down = 0.13;
    click(0.3);
    tap(7);
    const n = caps[i].name;
    if (!SPEAKS.includes(n)) return;
    page = page === n ? "" : n;
    shown = 0;
    draw();
    rig.tell(page);
  };
  const cap = (x: number, y: number) => {
    let best = -1;
    let near = 0.13;
    caps.forEach((c, i) => {
      const [cx, cy] = rig.screen(c.part, 0, 0.13, 0);
      const d = Math.hypot(x - cx, y - cy);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    return best;
  };
  const onWheel = (x: number, y: number) => {
    const [cx, cy] = rig.screen(wheel, 0, 0, 0);
    // Undo the wheel's own turn, then ask whether that spot is grip or body.
    const a = rig.info.yaw - turn.x;
    const u = x - cx;
    const v = (y - cy) / Math.sin(rig.info.slant);
    const p = Math.abs(u * Math.cos(a) - v * Math.sin(a));
    const q = u * Math.sin(a) + v * Math.cos(a);
    return p < 1.42 && Math.abs(q) < 0.86;
  };

  return {
    update: (dt, now, awake) => {
      if (hint > 0) {
        hint -= dt;
        if (hint <= 0) want = 0;
      }
      let busy = turn.step(want, dt);
      if (held) busy = true;
      wheel.rotation.y = -turn.x;
      caps.forEach((c, i) => {
        c.down = Math.max(0, c.down - dt);
        const m = c.spring.step(c.down > 0 || (held === false && pressed === i) ? 0.026 : 0, dt, 0.0002);
        c.part.position.y = c.rest - c.spring.x;
        busy = m || c.down > 0 || busy;
      });
      if (page && shown < 1.6) {
        shown += dt;
        draw();
        busy = true;
      }
      // One sweep of the shift lights on arrival; after that they follow the wheel.
      if (awake || sweep > -0.4) sweep += dt;
      const show = sweep > 0 && sweep < 1.5 ? (sweep < 0.75 ? sweep / 0.75 : (1.5 - sweep) / 0.75) * (LIGHTS + 1) : 0;
      const n = Math.max(show, (Math.abs(turn.x) / LOCK) * (LIGHTS + 4), 4.5);
      lit.forEach((s, i) => {
        busy = s.step(i < n - 0.5 ? 1 : 0, dt, 0.01) || busy;
        leds[i].emissiveIntensity = s.x * 1.5;
      });
      if (sweep < 1.6 && awake) busy = true;
      const glow = awake ? 0.5 + 0.5 * Math.sin(now * 0.0018) : 0.5;
      glass.emissiveIntensity = 0.98 + glow * 0.14;
      sides.emissiveIntensity = 0.35 + glow * 0.25;
      return busy || awake || hint > 0;
    },
    over: (x, y) => (cap(x, y) >= 0 ? "pointer" : onWheel(x, y) ? "grab" : null),
    down: (x, y) => {
      const i = cap(x, y);
      if (i >= 0) {
        press(i);
        return true;
      }
      if (!onWheel(x, y)) return false;
      held = true;
      hint = 0;
      want = turn.x;
      return true;
    },
    move: (x, y, dx, dy) => {
      if (!held) return;
      const [cx, cy] = rig.screen(wheel, 0, 0, 0);
      const k = Math.sin(rig.info.slant);
      const rx = x - dx / 2 - cx;
      const ry = (y - dy / 2 - cy) / k;
      const a = (rx * (dy / k) - ry * dx) / Math.max(rx * rx + ry * ry, 0.2);
      // Heavier towards full lock.
      want = clamp(want + a * (1 - 0.6 * Math.abs(want / LOCK) ** 3), -LOCK, LOCK);
      turn.stiff = 34;
      turn.damp = 1;
    },
    up: () => {
      pressed = -1;
      if (!held) return;
      held = false;
      want = 0;
      turn.stiff = 8;
      turn.damp = 0.42;
    },
    control: (id, down) => {
      const i = caps.findIndex((c) => c.name === id);
      if (i >= 0) {
        if (down) press(i);
        else pressed = -1;
        return;
      }
      if (!down) return;
      turn.stiff = 8;
      turn.damp = 0.5;
      want = id === "left" ? -1.2 : id === "right" ? 1.2 : 0;
      hint = 0.7;
    },
    nudge: () => {
      turn.stiff = 8;
      turn.damp = 0.45;
      want = 0.3;
      hint = 0.3;
    },
  };
};
