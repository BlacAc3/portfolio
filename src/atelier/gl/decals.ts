import { LOOP } from "../line";
import type { SurfaceOptions } from "./engine";

type Decal = NonNullable<SurfaceOptions["decal"]>;

const DISPLAY = '"Archivo", system-ui, sans-serif';
const MONO = '"JetBrains Mono", monospace';

const CREAM = "#ece5d8";
const COPPER = "#c98d5b";

/** Text at a size far below a pixel, as when one unit is a whole object: browsers squash it, so draw it large and shrink. */
const small = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, font: string) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.font = font.replace("$", "100");
  ctx.fillText(text, 0, 0);
  ctx.restore();
};

const arcText = (ctx: CanvasRenderingContext2D, text: string, r: number, mid: number, gap: number) => {
  const widths = [...text].map((c) => ctx.measureText(c).width + gap);
  let a = mid - widths.reduce((x, y) => x + y, 0) / r / 2;
  [...text].forEach((c, i) => {
    a += widths[i] / r / 2;
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(c, 0, -r);
    ctx.restore();
    a += widths[i] / r / 2;
  });
};

/** Sidewall paint: our own lettering, and white bands: the hard, longest-lasting compound. */
export const tyre: Decal = (ctx, _w, _h, [x, y, r]) => {
  ctx.translate(x, y);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = r * 0.03;
  ctx.strokeStyle = CREAM;
  for (const m of [0, Math.PI]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.845, m - 0.72, m + 0.72);
    ctx.stroke();
  }
  ctx.fillStyle = "#e9e4da";
  ctx.font = `800 ${r * 0.105}px ${DISPLAY}`;
  ctx.fontStretch = "expanded";
  arcText(ctx, "PIT LANE", r * 0.835, -Math.PI / 2, r * 0.012);
  arcText(ctx, "HARD", r * 0.835, Math.PI / 2, r * 0.03);
};

/** Shift pattern cut beside each slot of the gate. */
export const gate: Decal = (ctx, _w, _h, [x, y, r]) => {
  ctx.translate(x, y);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${r * 0.085}px ${MONO}`;
  [-0.52, 0, 0.52].forEach((cx, i) => {
    ctx.fillText(String(i * 2 + 1), (cx - 0.14) * r, -0.36 * r);
    ctx.fillText(String(i * 2 + 2), (cx - 0.14) * r, 0.38 * r);
  });
};

/** Printing on the wheel's controls. The words are this site's own trade, not a car's. */
const controls = (ctx: CanvasRenderingContext2D) => {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const dark = "#1a1714";
  const label = (t: string, cx: number, cy: number, ink: string, size = 0.034) => {
    ctx.fillStyle = ink;
    small(ctx, t, cx, -cy + 0.002, size, `800 $px ${DISPLAY}`);
  };
  // Caps, from the top down: left column, then right.
  [["UX", dark], ["DEV", CREAM], ["API", dark], ["LOG", CREAM]].forEach(([t, c], i) => label(t, -0.645, 0.5 - i * 0.2, c));
  [["TEST", CREAM, 0.028], ["RUN", dark], ["DB", dark], ["CI", CREAM]].forEach(([t, c, z], i) => label(t as string, 0.645, 0.5 - i * 0.2, c as string, z as number));
  label("GO", -0.835, 0.65, dark, 0.038);
  label("OK", 0.835, 0.65, dark, 0.038);
  // Printed scales round the rotary switches.
  for (const [cx, cy, big, n] of [
    [0, -0.3, 1.12, 12],
    [-0.45, -0.31, 1, 10],
    [0.45, -0.31, 1, 10],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (-215 + (250 * i) / (n - 1)) * (Math.PI / 180);
      const [c, sn] = [Math.cos(a), Math.sin(a)];
      ctx.strokeStyle = i > n * 0.7 ? COPPER : CREAM;
      ctx.lineWidth = 0.006;
      ctx.beginPath();
      ctx.moveTo(cx + c * 0.1 * big, -cy + sn * 0.1 * big);
      ctx.lineTo(cx + c * 0.114 * big, -cy + sn * 0.114 * big);
      ctx.stroke();
      ctx.fillStyle = i > n * 0.7 ? COPPER : CREAM;
      small(ctx, String(i + 1), cx + c * 0.136 * big, -cy + sn * 0.136 * big, 0.026, `600 $px ${MONO}`);
    }
  }
  ctx.restore();
};

/** The steering wheel's screen: the hero circuit and a small dashboard. No invented figures. */
export const screen: Decal = (ctx, _w, _h, [x, y, r]) => {
  ctx.translate(x, y);
  ctx.scale(r, r);
  controls(ctx);
  ctx.translate(0, -0.33);
  ctx.fillStyle = "#0b0b0a";
  ctx.fillRect(-0.49, -0.245, 0.98, 0.49);
  ctx.save();
  ctx.translate(-0.445, -0.175);
  ctx.scale(0.00072, 0.00072);
  const road = new Path2D(LOOP);
  ctx.lineJoin = "round";
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 15;
  ctx.stroke(road);
  ctx.strokeStyle = COPPER;
  ctx.setLineDash([520, 2000]);
  ctx.lineWidth = 19;
  ctx.stroke(road);
  ctx.restore();
  // Traffic as bars, and three healthy services.
  [0.35, 0.5, 0.42, 0.66, 0.58, 0.8, 0.72, 0.95].forEach((v, i) => {
    ctx.fillStyle = i === 7 ? COPPER : "#8d877c";
    ctx.fillRect(0.075 + i * 0.047, 0.045 - v * 0.2, 0.03, v * 0.2);
  });
  ctx.textBaseline = "middle";
  const mono = `600 $px ${MONO}`;
  ctx.fillStyle = CREAM;
  small(ctx, "LIVE", 0.075, -0.195, 0.047, mono);
  ["APP", "API", "DATA"].forEach((t, i) => {
    const cx = -0.43 + i * 0.31;
    ctx.fillStyle = COPPER;
    ctx.beginPath();
    ctx.arc(cx + 0.015, 0.175, 0.014, 0, 7);
    ctx.fill();
    ctx.fillStyle = CREAM;
    small(ctx, t, cx + 0.048, 0.178, 0.047, mono);
  });
  ctx.fillStyle = "#4b4740";
  ctx.fillRect(-0.45, 0.112, 0.9, 0.004);
};

export const start: Decal = (ctx, _w, _h, [x, y, r]) => {
  ctx.translate(x, y);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = CREAM;
  ctx.font = `800 ${r * 0.235}px ${DISPLAY}`;
  ctx.fillText("START", 0, r * 0.07);
  ctx.font = `600 ${r * 0.085}px ${MONO}`;
  ctx.fillStyle = COPPER;
  ctx.fillText("ENGINE", 0, -r * 0.17);
};

export const DIAL_FROM = 135;
export const DIAL_SWEEP = 270;

/** Printed parts of the rev counter. The markers are solid, see dial.ts. */
export const gauge: Decal = (ctx, _w, _h, [x, y, r]) => {
  ctx.translate(x, y);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const at = (v: number) => ((DIAL_FROM + v * DIAL_SWEEP) * Math.PI) / 180;
  ctx.strokeStyle = "#8e2015";
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.812, at(0.85), at(1));
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = `600 ${r * 0.105}px ${DISPLAY}`;
  for (let i = 0; i <= 10; i++) ctx.fillText(String(i), Math.cos(at(i / 10)) * r * 0.575, Math.sin(at(i / 10)) * r * 0.575);
  ctx.fillStyle = COPPER;
  ctx.font = `600 ${r * 0.05}px ${MONO}`;
  ctx.fillText("x1000 RPM", 0, -r * 0.27);
};

/** A short word pressed into a card's panel. */
export const engraved =
  (text: string, font: string): Decal =>
  (ctx, w, h) => {
    ctx.fillStyle = "#000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fontStretch = "expanded";
    let size = h * 0.42;
    ctx.font = `${font.replace("$", String(size))}`;
    const wide = ctx.measureText(text).width;
    if (wide > w * 0.76) {
      size *= (w * 0.76) / wide;
      ctx.font = font.replace("$", String(size));
    }
    ctx.fillText(text, w / 2, h / 2 + size * 0.04);
  };
