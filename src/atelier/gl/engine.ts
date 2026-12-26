import { onFrame, reducedMotion, wake } from "../loop";
import { breeze, canopy, CANOPY } from "./breeze";
import { VERT } from "./common";
import { bakeSource, LIGHTS, type Kind, type Light } from "./shaders";

/**
 * Draws every material on the page from a single hidden WebGL canvas, then
 * copies the result into each surface's own 2D canvas. Without WebGL 2 the
 * canvases stay clear and the CSS colours behind them show instead.
 */
export interface SurfaceOptions {
  kind: Kind;
  /** Pixels per millimetre: how close up the material is seen. */
  scale: number;
  /** Where its decal sits: centre and size, in CSS pixels. */
  object?: (w: number, h: number) => [number, number, number];
  /** Height of the strip along the bottom: pixels, or a share of the height if below 1. */
  band?: number;
  /** Wood only: the grain runs from side to side. */
  across?: boolean;
  /** 1 presses the decal into the surface instead of painting it. */
  engrave?: number;
  decal?: (ctx: CanvasRenderingContext2D, w: number, h: number, object: [number, number, number]) => void;
  /** Draw it early even though it is hidden: it will slide in from the side. */
  eager?: boolean;
  light: Light;
}

interface Surface extends SurfaceOptions {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  px: number;
  tex: WebGLTexture[];
  fbo: WebGLFramebuffer | null;
  decalTex: WebGLTexture | null;
  /** Rows baked so far; equals the height when finished. */
  row: number;
  near: boolean;
  /** Covered by something else: keep the last picture. */
  idle: boolean;
  last: string;
  angle: number;
}

const surfaces = new Map<HTMLCanvasElement, Surface>();
const programs = new Map<string, WebGLProgram>();
const MAX_PIXELS = 2_400_000;
/** The garden is drawn finer where the machine looks able to. */
const FINE = (navigator.hardwareConcurrency ?? 4) > 4 && innerWidth > 720 ? 4_500_000 : MAX_PIXELS;
/** Rows baked in one frame: more while frames are quick, fewer when they are not. */
let strip = 72;

let gl: WebGL2RenderingContext | null = null;
let view: HTMLCanvasElement | null = null;
let tried = false;
let leaves: WebGLTexture | null = null;

/** Leaf shadows move this often each second; fewer if the machine cannot keep up. */
let rate = 30;
let slow = 0;

const lamp = { x: 0.68, y: 0.3, tx: 0.68, ty: 0.3 };

const setup = () => {
  if (tried) return gl;
  tried = true;
  view = document.createElement("canvas");
  gl = view.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  gl.bindVertexArray(gl.createVertexArray());
  view.addEventListener("webglcontextlost", (e) => e.preventDefault());
  view.addEventListener("webglcontextrestored", () => {
    programs.clear();
    leaves = null;
    gl!.bindVertexArray(gl!.createVertexArray());
    for (const s of surfaces.values()) {
      s.tex = [];
      s.fbo = s.decalTex = null;
      s.row = 0;
      s.last = "";
    }
    wake();
  });
  return gl;
};

const program = (key: string, frag: string) => {
  const g = gl!;
  let p = programs.get(key);
  if (!p) {
    p = g.createProgram()!;
    for (const [type, src] of [
      [g.VERTEX_SHADER, VERT],
      [g.FRAGMENT_SHADER, frag],
    ] as const) {
      const sh = g.createShader(type)!;
      g.shaderSource(sh, src);
      g.compileShader(sh);
      g.attachShader(p, sh);
    }
    g.linkProgram(p);
    programs.set(key, p);
  }
  return p;
};

const parallel = () => gl!.getExtension("KHR_parallel_shader_compile");

/** False while the browser is still compiling in the background. */
const ready = (p: WebGLProgram, key: string) => {
  const g = gl!;
  const ext = parallel();
  if (ext && !g.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) return false;
  if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) {
    const logs = g.getAttachedShaders(p)?.map((s) => g.getShaderInfoLog(s)).join("\n");
    throw new Error(`Material "${key}" did not compile: ${logs}`);
  }
  return true;
};

const u = (p: WebGLProgram, name: string) => gl!.getUniformLocation(p, name);

const free = (s: Surface) => {
  if (!gl) return;
  s.tex.forEach((t) => gl!.deleteTexture(t));
  gl.deleteTexture(s.decalTex);
  gl.deleteFramebuffer(s.fbo);
  s.tex = [];
  s.fbo = s.decalTex = null;
  s.row = 0;
  s.last = "";
};

const texture = (filter: number) => {
  const g = gl!;
  const t = g.createTexture()!;
  g.bindTexture(g.TEXTURE_2D, t);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filter);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  return t;
};

const prepare = (s: Surface) => {
  const g = gl!;
  const { width, height } = s.canvas;
  g.activeTexture(g.TEXTURE0);
  s.tex = [0, 1, 2].map(() => {
    const t = texture(g.NEAREST);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, width, height);
    return t;
  });
  s.fbo = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, s.fbo);
  s.tex.forEach((t, i) =>
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0),
  );
  g.drawBuffers([0, 1, 2].map((i) => g.COLOR_ATTACHMENT0 + i));

  const art = document.createElement("canvas");
  art.width = s.decal ? width : 1;
  art.height = s.decal ? height : 1;
  if (s.decal) {
    const ctx = art.getContext("2d")!;
    ctx.scale(1 / s.px, 1 / s.px);
    s.decal(ctx, s.w, s.h, s.object?.(s.w, s.h) ?? [0, 0, 0]);
  }
  s.decalTex = texture(g.LINEAR);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, art);
};

const baker = (s: Surface) => program(s.kind, bakeSource(s.kind));

/** Bakes one strip. Returns true when it did work. */
const bake = (s: Surface) => {
  const g = gl!;
  const p = baker(s);
  if (!ready(p, s.kind)) return true;
  if (!s.fbo) prepare(s);
  const { width, height } = s.canvas;
  g.bindFramebuffer(g.FRAMEBUFFER, s.fbo);
  g.viewport(0, 0, width, height);
  g.enable(g.SCISSOR_TEST);
  g.scissor(0, s.row, width, strip);
  g.useProgram(p);
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D, s.decalTex);
  g.uniform2f(u(p, "uRes"), s.w, s.h);
  g.uniform1f(u(p, "uPx"), s.px);
  g.uniform1f(u(p, "uS"), s.scale);
  g.uniform1f(u(p, "uBand"), (s.band ?? 0) < 1 ? (s.band ?? 0) * s.h : s.band!);
  g.uniform1f(u(p, "uEngrave"), s.engrave ?? 0);
  g.uniform1f(u(p, "uAcross"), s.across ? 1 : 0);
  g.uniform3fv(u(p, "uObj"), s.object?.(s.w, s.h) ?? [0, 0, 0]);
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.disable(g.SCISSOR_TEST);
  s.row = Math.min(s.row + strip, height);
  return true;
};

const shade = () => {
  if (leaves) return leaves;
  const g = gl!;
  leaves = g.createTexture()!;
  g.bindTexture(g.TEXTURE_2D, leaves);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, CANOPY, CANOPY, 0, g.RGBA, g.UNSIGNED_BYTE, canopy());
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  return leaves;
};

const light = (s: Surface, rect: DOMRect, time: number) => {
  const g = gl!;
  const p = program(s.light, LIGHTS[s.light]);
  if (!ready(p, s.light)) return false;
  const { width, height } = s.canvas;
  if (view!.width < width) view!.width = width;
  if (view!.height < height) view!.height = height;
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.viewport(0, 0, width, height);
  g.useProgram(p);
  s.tex.forEach((t, i) => {
    g.activeTexture(g.TEXTURE0 + i);
    g.bindTexture(g.TEXTURE_2D, t);
    g.uniform1i(u(p, `t${i}`), i);
  });
  if (s.light === "garden") {
    g.activeTexture(g.TEXTURE3);
    g.bindTexture(g.TEXTURE_2D, shade());
    g.uniform1i(u(p, "uLeaves"), 3);
    g.uniform1f(u(p, "uTime"), time);
    g.uniform2f(u(p, "uAt"), rect.left, rect.top + scrollY);
  }
  // The room stays still while sheets move through it.
  const ox = rect.left + rect.width / 2 - s.w / 2;
  const oy = rect.top + rect.height / 2 - s.h / 2;
  g.uniform2f(u(p, "uRes"), s.w, s.h);
  g.uniform1f(u(p, "uPx"), s.px);
  g.uniform1f(u(p, "uAng"), s.angle);
  g.uniform1f(u(p, "uLampK"), 1);
  g.uniform1f(u(p, "uD"), Math.max(innerWidth, 700) * 0.95);
  g.uniform2f(u(p, "uEye"), innerWidth / 2 - ox, innerHeight / 2 - oy);
  g.uniform2f(u(p, "uLamp"), lamp.x * innerWidth - ox, lamp.y * innerHeight - oy);
  g.drawArrays(g.TRIANGLES, 0, 3);
  s.ctx.drawImage(view!, 0, view!.height - height, width, height, 0, 0, width, height);
  s.canvas.dataset.ready = "";
  return true;
};

const near = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      const s = surfaces.get(e.target as HTMLCanvasElement);
      if (s) s.near = s.eager || e.isIntersecting;
    }
    wake();
  },
  { rootMargin: "90% 0px" },
);

const measure = (s: Surface) => {
  const w = s.canvas.offsetWidth;
  const h = s.canvas.offsetHeight;
  if (!w || !h || (w === s.w && h === s.h)) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const px = Math.max(1 / dpr, Math.sqrt((w * h) / (s.light === "garden" ? FINE : MAX_PIXELS)));
  free(s);
  Object.assign(s, { w, h, px });
  s.canvas.width = Math.round(w / px);
  s.canvas.height = Math.round(h / px);
  wake();
};

let resizeTimer = 0;
const sizes = new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => surfaces.forEach(measure), 160);
});

window.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse" || reducedMotion()) return;
    lamp.tx = e.clientX / innerWidth;
    lamp.ty = e.clientY / innerHeight;
  },
  { passive: true },
);

const tick = (now: number, dt: number) => {
  if (!surfaces.size || !setup() || gl!.isContextLost()) return false;
  const k = 1 - Math.exp(-dt * 7);
  lamp.x += (lamp.tx - lamp.x) * k;
  lamp.y += (lamp.ty - lamp.y) * k;
  let busy = Math.hypot(lamp.tx - lamp.x, lamp.ty - lamp.y) > 0.0008;

  const seen = [...surfaces.values()].filter((s) => s.near && s.w);
  const onScreen = (r: DOMRect) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const rects = seen.map((s) => s.canvas.getBoundingClientRect());

  // Start compiling early; bake what is on screen before what is coming.
  const open = seen.filter((s) => s.row < s.canvas.height);
  open.forEach(baker);
  const next = open.find((s) => !s.idle && onScreen(rects[seen.indexOf(s)])) ?? open[0];
  if (next && dt) strip = dt > 0.045 ? Math.max(48, strip >> 1) : Math.min(384, strip + 48);
  if (next) busy = bake(next) || busy;
  else {
    // Nothing to draw yet: let the browser compile what is further down, one at a time.
    const later = [...surfaces.values()].find((o) => o.w && !o.near && !programs.has(o.kind));
    if (later && parallel()) {
      const waiting = [...surfaces.values()].some((o) => programs.has(o.kind) && !gl!.getProgramParameter(baker(o), parallel()!.COMPLETION_STATUS_KHR));
      if (!waiting) baker(later);
      busy = true;
    }
  }

  const calm = reducedMotion();
  const beat = calm ? 0 : Math.floor((now / 1000) * rate);
  let breezy = false;
  seen.forEach((s, i) => {
    const r = rects[i];
    if (s.row < s.canvas.height || !onScreen(r) || (s.idle && s.last)) return;
    if (s.light === "garden" && !calm) breezy = true;
    const sig = [r.left, r.top, s.angle, lamp.x * innerWidth, lamp.y * innerHeight, innerWidth, s.light === "garden" ? beat : 0]
      .map((v, n) => v.toFixed(n === 2 ? 4 : 0))
      .join();
    if (sig === s.last) return;
    if (light(s, r, breeze(now))) s.last = sig;
    else busy = true;
  });
  if (breezy) {
    // A run of long frames: let the leaves move in larger steps rather than make scrolling stutter.
    slow = Math.max(0, slow + (dt > 0.042 ? 1 : -0.5));
    if (slow > 45 && rate > 10) {
      rate = rate === 30 ? 20 : 10;
      slow = 0;
    }
  }
  return busy || breezy;
};
onFrame(tick);

export const addSurface = (canvas: HTMLCanvasElement, options: SurfaceOptions) => {
  const ctx = canvas.getContext("2d")!;
  const s: Surface = {
    ...options,
    canvas,
    ctx,
    w: 0,
    h: 0,
    px: 1,
    tex: [],
    fbo: null,
    decalTex: null,
    row: 0,
    near: false,
    idle: false,
    last: "",
    angle: 0,
  };
  surfaces.set(canvas, s);
  measure(s);
  near.observe(canvas);
  sizes.observe(canvas);
  return () => {
    near.unobserve(canvas);
    sizes.unobserve(canvas);
    free(s);
    delete canvas.dataset.ready;
    surfaces.delete(canvas);
  };
};

export const setIdle = (canvas: Element | null, idle: boolean) => {
  const s = surfaces.get(canvas as HTMLCanvasElement);
  if (s) s.idle = idle;
  wake();
};

/** Tells a surface how far its sheet is turned, so its shine turns with it. */
export const setAngle = (canvas: Element | null, radians: number) => {
  const s = surfaces.get(canvas as HTMLCanvasElement);
  if (s) s.angle = radians;
};

/** What each mode is made of. */
const MATERIALS: Record<Light, Kind[]> = {
  garden: ["washi", "hinoki", "moss", "hide", "sand"],
  studio: ["asphalt", "aluminium", "carbon", "leather", "walnut"],
};

/** Compiles the other mode's materials ahead of time, one after another, so a switch finds them ready. */
export const compile = async (light: Light) => {
  if (!setup() || !parallel()) return;
  for (const kind of [light, ...MATERIALS[light]]) {
    if (gl!.isContextLost()) return;
    const p = program(kind, kind === light ? LIGHTS[light] : bakeSource(kind as Kind));
    while (!gl!.isContextLost() && !gl!.getProgramParameter(p, parallel()!.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 60));
  }
  if (light === "garden" && !gl!.isContextLost()) shade();
};

/**
 * Resolves once everything on screen is drawn, or after `limit` ms. The page
 * is frozen during a view transition, with no animation frames and no
 * observers, so this turns the engine by hand.
 */
export const settled = (limit: number) =>
  new Promise<void>((done) => {
    const end = performance.now() + limit;
    // Nothing is moving meanwhile, so work in the largest pieces.
    strip = 384;
    const step = () => {
      const here = [...surfaces.values()].filter((s) => {
        const r = s.canvas.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      });
      here.forEach((s) => (s.near = true));
      for (let i = 0; i < 10; i++) tick(performance.now(), 0);
      if (!gl || performance.now() > end || here.every((s) => s.canvas.dataset.ready !== undefined)) done();
      else setTimeout(step, 4);
    };
    setTimeout(step, 0);
  });
