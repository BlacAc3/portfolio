import * as THREE from "three";
import { random } from "../../lib/random";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * The workshop's materials: oiled wood, unglazed ceramic, linen and brass.
 * Every texture is drawn here in code, so there is nothing to download.
 */

type Ctx = CanvasRenderingContext2D;

const draw = (w: number, h: number, paint: (c: Ctx, rnd: () => number) => void, seed: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!, random(seed));
  return canvas;
};

const tiled = (canvas: HTMLCanvasElement, colour: boolean) => {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Grain runs along x. Drawn light, so the material's colour tints it. */
const grain = () =>
  draw(1024, 512, (c, rnd) => {
    c.fillStyle = "#e9e1d8";
    c.fillRect(0, 0, 1024, 512);
    // Broad, soft bands of early and late wood.
    for (let i = 0; i < 16; i++) {
      const y = rnd() * 512;
      const h = 16 + rnd() * 46;
      const g = c.createLinearGradient(0, y - h, 0, y + h);
      const a = 0.08 + rnd() * 0.16;
      g.addColorStop(0, "rgba(88,58,34,0)");
      g.addColorStop(0.5, `rgba(88,58,34,${a})`);
      g.addColorStop(1, "rgba(88,58,34,0)");
      c.fillStyle = g;
      c.fillRect(0, y - h, 1024, h * 2);
    }
    // Fibres. Whole waves across the width, so the texture tiles.
    for (let i = 0; i < 240; i++) {
      const y = rnd() * 512;
      const amp = 1 + rnd() * 6;
      const waves = 1 + Math.floor(rnd() * 2);
      const phase = rnd() * Math.PI * 2;
      c.strokeStyle = `rgba(62,38,20,${0.05 + rnd() * 0.24})`;
      c.lineWidth = 0.5 + rnd() * 1.7;
      c.beginPath();
      for (let x = 0; x <= 1024; x += 32) {
        const yy = y + Math.sin((x / 1024) * Math.PI * 2 * waves + phase) * amp;
        if (x) c.lineTo(x, yy);
        else c.moveTo(x, yy);
      }
      c.stroke();
    }
    // Pores: short dark ticks.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(48,28,14,${0.14 + rnd() * 0.26})`;
      c.fillRect(rnd() * 1024, rnd() * 512, 5 + rnd() * 22, 1);
    }
  }, 7);

/** A plain weave: threads pass over and under each other. */
const weave = () =>
  draw(256, 256, (c, rnd) => {
    c.fillStyle = "#8f867a";
    c.fillRect(0, 0, 256, 256);
    const n = 32;
    const s = 256 / n;
    const warp = Array.from({ length: n }, () => rnd() * 22);
    const weft = Array.from({ length: n }, () => rnd() * 22);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const over = (x + y) % 2 === 0;
        const v = 214 + (over ? warp[x] : weft[y]) + rnd() * 10;
        c.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        if (over) c.fillRect(x * s + 1.2, y * s - 1, s - 2.4, s + 2);
        else c.fillRect(x * s - 1, y * s + 1.2, s + 2, s - 2.4);
      }
  }, 11);

let grainCanvas: HTMLCanvasElement | null = null;
let weaveCanvas: HTMLCanvasElement | null = null;

/** Oiled wood. `scale` is how many times the grain repeats per world unit. */
export const woodMaterial = (color: string) => {
  grainCanvas ??= grain();
  return new THREE.MeshStandardMaterial({
    color,
    map: tiled(grainCanvas, true),
    bumpMap: tiled(grainCanvas, false),
    bumpScale: 0.6,
    roughness: 0.58,
    metalness: 0,
    envMapIntensity: 0.7,
  });
};

export const linenMaterial = (color: string) => {
  weaveCanvas ??= weave();
  return new THREE.MeshStandardMaterial({
    color,
    map: tiled(weaveCanvas, true),
    bumpMap: tiled(weaveCanvas, false),
    bumpScale: 1.2,
    roughness: 1,
    envMapIntensity: 0.4,
  });
};

export const ceramicMaterial = (color: string) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, envMapIntensity: 0.65 });

export const brassMaterial = () =>
  new THREE.MeshStandardMaterial({ color: "#c79a55", roughness: 0.38, metalness: 0.9 });

/** Satin paint: the red of the car and the gloves, without the mirror gloss. */
export const paintMaterial = (color: string) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, envMapIntensity: 0.8 });

export const disposeMaterial = (m: THREE.MeshStandardMaterial) => {
  m.map?.dispose();
  m.bumpMap?.dispose();
  m.dispose();
};

/**
 * A rounded block with UVs in world units, grain running along `along`.
 * Mapped per face, so textures keep one scale on every part of a model.
 */
export function block(
  w: number,
  h: number,
  d: number,
  radius = 0.03,
  along: "x" | "z" = "x",
  repeat = 0.32,
  offset = 0,
) {
  const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(radius, w / 2, h / 2, d / 2));
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    const nx = Math.abs(n.x);
    const ny = Math.abs(n.y);
    const nz = Math.abs(n.z);
    [a, b, c].forEach((p, k) => {
      // The two axes lying in this face, the grain's axis first.
      let u: number;
      let v: number;
      if (ny >= nx && ny >= nz) [u, v] = along === "x" ? [p.x, p.z] : [p.z, p.x];
      else if (nz >= nx) [u, v] = [p.x, p.y];
      else [u, v] = [p.z, p.y];
      uv.setXY(i + k, u * repeat + offset, v * repeat * 2 + offset * 1.7);
    });
  }
  uv.needsUpdate = true;
  return g;
}
