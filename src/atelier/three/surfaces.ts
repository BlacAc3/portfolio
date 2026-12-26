import * as THREE from "three";
import { GARDEN_FINISH, matter } from "./matter";
import type { PropInfo } from "./props";

/** The car's palette in linear light; the plates use the same numbers. */
export const TI = [0.47, 0.45, 0.425] as const;
export const TD = [0.155, 0.148, 0.14] as const;
export const CU = [0.64, 0.285, 0.14] as const;
export const CREAM = [0.8, 0.755, 0.67] as const;
export const COAL = [0.0125, 0.0122, 0.0118] as const;

export const tone = (c: readonly number[], k = 1) => new THREE.Color().setRGB(c[0] * k, c[1] * k, c[2] * k);

type Draw = (ctx: CanvasRenderingContext2D, size: number) => void;

const finish = (t: THREE.CanvasTexture) => {
  t.flipY = false; // models arrive with their first row at the top
  t.anisotropy = 8;
  return t;
};

/** A drawing laid over a flat part: `half` is how far it reaches from the middle, in the object's unit. */
export const print = (draw: Draw, half: number, size = 1024, colour = true) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, size);
  const t = finish(new THREE.CanvasTexture(c));
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  // Flat parts carry a quarter of their own position as texture coordinates.
  t.repeat.setScalar(2 / half);
  t.offset.setScalar(0.5 - 1 / half);
  return t;
};

/** A small tile, computed point by point. */
const tile = (w: number, h: number, at: (x: number, y: number) => [number, number, number], colour = false) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = at(x, y);
      const i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] = v[k];
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = finish(new THREE.CanvasTexture(c));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const once = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};

/** The same dice every visit. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Machining marks: streaks along the grain, each a slightly different finish. */
const grain = once(() => {
  const r = dice(7);
  const rows = Array.from({ length: 256 }, () => [r(), r(), r(), r()]);
  const t = tile(256, 256, (x, y) => {
    const [a, b, c, d] = rows[y];
    const v = a * 0.55 + (0.5 + 0.5 * Math.sin((x / 256 + b) * Math.PI * 2)) * 0.25 * c + d * 0.2;
    const g = 150 + v * 105;
    return [g, g, g];
  });
  t.repeat.set(1, 5);
  return t;
});

/** Walnut, cut so the figure runs along the part. */
const walnut = once(() => {
  const r = dice(23);
  const wave = Array.from({ length: 6 }, () => [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 4), r() * 7, 0.6 + r()]);
  const fine = Array.from({ length: 512 }, () => r());
  const t = tile(
    256,
    256,
    (x, y) => {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      let bend = 0;
      for (const [a, b, p, k] of wave) bend += Math.sin(u * a + v * b + p) * k;
      const ring = 0.5 + 0.5 * Math.sin(v * 9 + bend * 1.3);
      const pore = fine[(y * 2 + Math.round(bend * 6) + 1024) % 512];
      const k = Math.min(1, ring * 0.7 + pore * 0.3) * (pore > 0.93 ? 0.55 : 1);
      // sRGB ends of the plate's own walnut
      return [62 + k * 62, 41 + k * 46, 30 + k * 31];
    },
    true,
  );
  t.repeat.set(2, 6);
  return t;
});

type Finish = THREE.MeshPhysicalMaterialParameters;

const metal = (c: readonly number[], k: number, roughness: number, anisotropy = 0.7): Finish => ({
  color: tone(c, k),
  metalness: 1,
  roughness: roughness * 1.25,
  roughnessMap: grain(),
  bumpMap: grain(),
  bumpScale: 0.12,
  anisotropy,
});

/** 2x2 twill: warp and weft take turns on top, each shining along its own threads. */
const twill = once(() => {
  const N = 8; // threads each way in one tile
  const P = 32; // pixels a thread
  const over = (x: number, y: number) => (Math.floor(x / P) + Math.floor(y / P)) % 4 < 2;
  const make = (at: (x: number, y: number) => [number, number, number], colour = false) => {
    const t = tile(N * P, N * P, at, colour);
    t.repeat.setScalar(4 / (0.0235 * N));
    return t;
  };
  const edge = (v: number) => 1 - Math.pow(Math.abs(((v % P) / P) * 2 - 1), 5);
  return {
    way: make((x, y) => (over(x, y) ? [128, 255, 210] : [255, 128, 210])),
    tone: make((x, y) => {
      const k = 0.55 + 0.45 * (over(x, y) ? edge(x) : edge(y));
      return [70 * k, 68 * k, 66 * k];
    }, true),
    lift: make((x, y) => {
      const u = over(x, y) ? x : y;
      const v = Math.sin(((u % P) / P) * Math.PI) * 255;
      return [v, v, v];
    }),
  };
});

const grit = once(() => {
  const r = dice(91);
  const t = tile(128, 128, () => {
    const g = 150 + r() * 105;
    return [g, g, g];
  });
  t.repeat.setScalar(14);
  return t;
});

const carbon = (coat: number): Finish => {
  const t = twill();
  return { map: t.tone, metalness: 0.85, roughness: 0.42, anisotropy: 0.85, anisotropyMap: t.way, bumpMap: t.lift, bumpScale: 0.25, clearcoat: coat, clearcoatRoughness: 0.06 };
};

/** Dark mouldings and rubber: `r` is how matt they are. */
const moulded = (k: number, r: number, bump = 0): Finish => ({ color: tone(COAL, k), roughness: r, ...(bump ? { bumpMap: grit(), bumpScale: bump, roughnessMap: grit() } : {}) });

/** Lamps and lit rings: dark glass until something turns them on. */
const lamp = (): Finish => ({ color: tone(COAL, 3), roughness: 0.22, emissive: 0x000000 });

/**
 * Brings three.js closer to the plates' own light: shade dims reflections too,
 * the sun is felt more than mirrored, and flat faces are bowed a touch, as if
 * lit from nearby, so brushed metal shows a sheen that travels.
 * Brushing runs along flat faces only; their cut edges are plain.
 */
const settle = (m: THREE.MeshPhysicalMaterial) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvSpot=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>")
      .replace("#include <lights_physical_fragment>", "normal=normalize(normal+(viewMatrix*vec4(vSpot.x,0.,vSpot.z,0.)).xyz*BOW);\n#include <lights_physical_fragment>\n#ifdef USE_ANISOTROPY\nmaterial.anisotropy*=smoothstep(.45,.9,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));material.alphaT=mix(pow2(material.roughness),1.,pow2(material.anisotropy));\n#endif")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nfloat shut=getShadowMask();reflectedLight.indirectSpecular*=mix(.34,1.,shut);reflectedLight.indirectDiffuse*=mix(.6,1.,shut);reflectedLight.directSpecular*=GLINT;")
      .replace("void main() {", "#define BOW .11\n#define GLINT .22\nvoid main() {");
  };
  m.customProgramCacheKey = () => "settle";
  return m;
};

/** Finishes shared by every object, by the names the models use. */
const FINISH: Record<string, () => Finish> = {
  Ti: () => metal(TI, 0.92, 0.22, 0),
  TiPlate: () => metal(TI, 0.98, 0.3, 0.85),
  TiDark: () => metal(TD, 1.15, 0.38),
  Copper: () => metal(CU, 0.86, 0.22, 0),
  Black: () => ({ color: tone(COAL, 0.5), roughness: 0.7 }),
  Knurl: () => metal(TI, 0.85, 0.27, 0),
  Forged: () => metal(TD, 1.45, 0.31, 0.6),
  Rim: () => metal(TI, 0.85, 0.24, 0.7),
  Rubber: () => moulded(1.55, 0.82, 0.5),
  Sidewall: () => ({ color: 0xffffff, roughness: 0.62 }),
  Cap: () => ({ color: 0xffffff, roughness: 0.44, clearcoat: 0.25, clearcoatRoughness: 0.25 }),
  Glow: lamp,
  Carbon: () => carbon(0.85),
  Paddle: () => carbon(0.5),
  Frame: () => moulded(1.4, 0.5),
  Grip: () => moulded(1.55, 0.78, 0.6),
  Guard: () => moulded(1.7, 0.42),
  Knob: () => moulded(2, 0.42),
  Mark: () => ({ color: tone(CREAM), roughness: 0.42 }),
  MarkRed: () => ({ color: tone([0.36, 0.022, 0.014]), roughness: 0.42 }),
  LedSide: lamp,
  Face: () => ({ color: 0xffffff, roughness: 0.5, metalness: 0.35 }),
  Needle: () => ({ color: tone(CREAM, 1.1), roughness: 0.32 }),
  Glass: () => ({ color: 0x000000, roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false, specularIntensity: 1 }),
  Walnut: () => ({ map: walnut(), roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.09 }),
};

export const finishOf = (name: string, info: PropInfo) => {
  if (info.light === "garden") {
    const g = GARDEN_FINISH[name];
    if (!g) throw new Error(`No garden finish called "${name}"`);
    return matter(name, g, info.mm ?? 40);
  }
  const f = name.startsWith("Led") ? lamp : /^(Cap.|Scale|Screen)/.test(name) ? FINISH.Cap : FINISH[name];
  if (!f) throw new Error(`No finish called "${name}"`);
  return settle(new THREE.MeshPhysicalMaterial({ name, ...f() }));
};
