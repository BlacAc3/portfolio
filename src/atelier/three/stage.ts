import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { onFrame, reducedMotion, wake } from "../loop";
import { air, breathe as blow, softEdge } from "./matter";
import { PROPS, type PropInfo, type PropName } from "./props";
import { clamp, Spring } from "./springs";
import { finishOf } from "./surfaces";

/**
 * Shows the touchable objects. One hidden WebGL canvas draws them all, and
 * each result is copied into that object's own see-through 2D canvas, so the
 * page never holds more than one 3D context for them. Nothing is drawn unless
 * something moved.
 */

/** What an object is given to work with. */
export interface Rig {
  info: PropInfo;
  /** The model's moving groups, by name. */
  part: (name: string) => THREE.Object3D;
  /** The material of one name, shared by all parts that use it. */
  finish: (name: string) => THREE.MeshPhysicalMaterial;
  /** Where a point on a part appears, in the object's unit from the middle of the picture, y down. */
  screen: (on: THREE.Object3D, x: number, y: number, z: number) => [number, number];
  calm: boolean;
  /** Tells the page which control is now in effect. */
  tell: (id: string) => void;
  /** Something other than a part changed: draw again. */
  redraw: () => void;
  /** Everything that turns with the object on its plate. */
  turntable: THREE.Group;
  /** Draw the shade under one part separately, so it can move. */
  shade: THREE.Mesh;
  /** The other baked floors, by name. */
  shades: Record<string, THREE.Texture>;
}

export interface Act {
  /** Moves the parts; returns true while anything still moves. `awake` is false once it may rest. */
  update: (dt: number, now: number, awake: boolean) => boolean;
  /** What lies under a point: a cursor to show, or null for nothing. */
  over: (x: number, y: number) => "grab" | "pointer" | null;
  /** A finger or mouse goes down on the object. Return true to follow it. */
  down: (x: number, y: number, touch: boolean) => boolean;
  move?: (x: number, y: number, dx: number, dy: number, dt: number) => void;
  up?: (tapped: boolean) => void;
  /** A control was used from the keyboard or a screen reader. */
  control: (id: string, held: boolean) => void;
  /** One small movement that shows what the object does. */
  nudge?: () => void;
  dispose?: () => void;
}

/** Each object's own code, fetched only when that object is. */
const ACTS: Record<PropName, () => Promise<(rig: Rig) => Act>> = {
  steering: () => import("./steering").then((m) => m.steering),
  gate: () => import("./gate").then((m) => m.gate),
  starter: () => import("./starter").then((m) => m.starter),
  tyres: () => import("./tyres").then((m) => m.tyres),
  dial: () => import("./dial").then((m) => m.dial),
  screen: () => import("./screen").then((m) => m.screen),
  chest: () => import("./chest").then((m) => m.chest),
  tipper: () => import("./tipper").then((m) => m.tipper),
  joint: () => import("./joint").then((m) => m.joint),
  bell: () => import("./bell").then((m) => m.bell),
};

interface View {
  info: PropInfo;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  act: Act;
  lamp: THREE.PointLight;
  sun: THREE.DirectionalLight;
  seen: boolean;
  dirty: boolean;
  /** Which step of the breeze was drawn last. */
  beat: number;
  w: number;
  h: number;
  px: number;
  lean: [Spring, Spring];
  since: number;
  dispose: () => void;
}

const EXPOSURE = 1.25;
/** Leaf shadows move over the garden's objects this many times a second. */
const RATE = 24;
const FAR = 15;
/** Seconds an object keeps its small signs of life before it rests. */
const LIVELY = 6;

let renderer: THREE.WebGLRenderer | null = null;
let glass: HTMLCanvasElement;
const rooms = new Map<string, THREE.Texture>();
const views = new Set<View>();
const mouse = { x: 0.68, y: 0.3 };

// The plates' own film curve, so an object and its plate read as one picture.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { vec3 c = color * toneMappingExposure; return clamp( ( c * ( 2.51 * c + .03 ) ) / ( c * ( 2.43 * c + .59 ) + .14 ), 0., 1. ); }",
);

const setup = () => {
  if (renderer) return renderer;
  glass = document.createElement("canvas");
  renderer = new THREE.WebGLRenderer({ canvas: glass, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(8, 8, false);
  renderer.setClearColor(0, 0);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  glass.addEventListener("webglcontextrestored", () => {
    rooms.clear();
    studio = null;
    views.forEach((v) => {
      v.scene.environment = room(v.info);
      v.dirty = true;
    });
    wake();
  });
  return renderer;
};

/** The studio's film curve, or the garden's true colours: the same choice as the plate under the object. */
const develop = (info: PropInfo) => {
  renderer!.toneMapping = info.light === "garden" ? THREE.NeutralToneMapping : THREE.CustomToneMapping;
  renderer!.toneMappingExposure = info.light === "garden" ? 1.03 : EXPOSURE;
};

let studio: { scene: THREE.Scene; walls: THREE.ShaderMaterial; maker: THREE.PMREMGenerator } | null = null;

/** What an object reflects. In the studio, two long soft lights and a dim surround, as each object's camera sees it; in the garden, open sky and moss. */
const room = ({ slant, light }: PropInfo) => {
  const key = `${light} ${slant}`;
  const old = rooms.get(key);
  if (old) return old;
  const c = Math.cos(slant);
  const s = Math.sin(slant);
  if (!studio) {
    const walls = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      toneMapped: false,
      uniforms: { up: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() }, day: { value: 0 } },
      vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 d;uniform vec3 up,eye;uniform float day;
float sb(vec2 r,vec2 c,vec2 b,float a,float w){float s=sin(a),k=cos(a);vec2 q=r-c;q=vec2(q.x*k+q.y*s,-q.x*s+q.y*k);vec2 e=smoothstep(b+w,max(b-w,vec2(0.)),abs(q));return e.x*e.y;}
vec3 morning(vec3 n){vec2 q=vec2(n.x,-n.y);float hi=smoothstep(-.25,.75,n.y);
 vec3 sky=mix(vec3(.50,.55,.50),vec3(.92,.98,1.),hi)*.72;vec3 moss=vec3(.255,.265,.185);
 vec3 c=mix(moss,sky,smoothstep(-.12,.10,n.y));
 // Trees at the edge of the garden break up the horizon.
 float t=.5+.5*sin(atan(n.x,n.z)*7.+sin(atan(n.x,n.z)*17.));c*=mix(1.,.58+.25*t,smoothstep(.02,.06,n.y)*smoothstep(.42+.16*t,.12,n.y));
 float s=dot(n,normalize(vec3(-.52,.72,.42)));return c+vec3(1.,.94,.82)*(smoothstep(.80,.98,s)*1.3+smoothstep(.2,1.,s)*.25);}
void main(){vec3 n=normalize(d);vec3 r=vec3(n.x,-dot(n,up),dot(n,eye));vec2 q=r.xy/(.35+max(r.z,0.));if(day>.5){gl_FragColor=vec4(morning(n),1.);return;}
 vec3 sky=vec3(.034,.033,.032)*(.75-.55*clamp(q.y,-2.,1.3));
 vec3 key=vec3(1.,.965,.91)*sb(q,vec2(.10,-.02),vec2(1.3,.12),-.34,.12)*1.7;
 vec3 rim=vec3(.93,.92,.90)*sb(q,vec2(.30,.30),vec2(.70,.05),-.34,.08);
 float o=smoothstep(.55,1.5,length(q));vec3 far=vec3(.66,.645,.62)*o*(.25+.75*smoothstep(.6,-1.2,q.y));
 // A strip light overhead, where faces that lie flat will find it.
 vec3 flatway=vec3(0.,eye.y,-eye.z);float lie=dot(n,flatway);vec3 strip=vec3(1.,.97,.92)*smoothstep(.13,.02,abs(n.x+.10))*smoothstep(.80,.93,lie)*1.5;
 far*=mix(1.,.62,smoothstep(.7,.95,lie))*.8;
 gl_FragColor=vec4(sky+far+key+rim+strip,1.);}`,
    });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), walls));
    studio = { scene, walls, maker: new THREE.PMREMGenerator(renderer!) };
  }
  studio.walls.uniforms.up.value.set(0, c, -s);
  studio.walls.uniforms.eye.value.set(0, s, c);
  studio.walls.uniforms.day.value = light === "garden" ? 1 : 0;
  const t = studio.maker.fromScene(studio.scene, 0, 0.1, 20).texture;
  rooms.set(key, t);
  return t;
};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const files = `${import.meta.env.BASE_URL}models/atelier/`;

const picture = async (url: string) => {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false;
  return t;
};

/** Soft shade where an object meets its plate, fading out before the edge of the picture. */
export const shadeOf = (map: THREE.Texture, half: number) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: map }, k: { value: 1 } },
      vertexShader: "varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 u;uniform sampler2D map;uniform float k;void main(){float e=smoothstep(1.,.62,length(u*2.-1.));gl_FragColor=vec4(0.,0.,0.,(1.-texture2D(map,u).r)*.92*e*k);}",
    }),
  );
  m.position.y = 0.001;
  m.renderOrder = -2;
  return m;
};

export interface Mounted {
  resize: () => void;
  see: (seen: boolean) => void;
  control: (id: string, held: boolean) => void;
  nudge: () => void;
  remove: () => void;
}

export interface Callbacks {
  tell: (id: string) => void;
  /** The visitor has worked the object at least once. */
  used: () => void;
}

/** Parts too fine or too clear to carry baked shade; the same list as in design/models/kit.py. */
const UNSHADED = /^(Thread|Leaf|Bell|Water|Stream|Cord|Slip)/;

/** Lets the page draw and scroll between two heavy steps. */
const breathe = () => new Promise<void>((go) => requestAnimationFrame(() => setTimeout(go)));
let queue: Promise<unknown> = Promise.resolve();

/** Objects are prepared one after another, so the page never has to wait for several at once. */
export const mount = (canvas: HTMLCanvasElement, name: PropName, on: Callbacks): Promise<Mounted> => {
  const mine = queue.then(() => prepare(canvas, name, on));
  queue = mine.catch(() => {}).then(breathe).then(breathe);
  return mine;
};

/** Undoes the packing of a model's coordinates, so a finish can be worked out from where a point really is. */
const unpack = (o: THREE.Mesh) => {
  const from = o.geometry.attributes.position;
  const to = new THREE.Float32BufferAttribute(from.count * 3, 3);
  for (let i = 0; i < from.count; i++) to.setXYZ(i, from.getX(i), from.getY(i), from.getZ(i));
  o.geometry.setAttribute("position", to);
  o.updateMatrix();
  o.geometry.applyMatrix4(o.matrix);
  o.position.set(0, 0, 0);
  o.quaternion.identity();
  o.scale.set(1, 1, 1);
};

const prepare = async (canvas: HTMLCanvasElement, name: PropName, on: Callbacks): Promise<Mounted> => {
  const r = setup();
  const info = PROPS[name];
  const [act, gltf, ao, floor, ...extra] = await Promise.all([ACTS[name](), loader.loadAsync(`${files}${name}.glb`), picture(`${files}${name}-ao.webp`), picture(`${files}${name}-floor.webp`), ...(info.shades ?? []).map((n) => picture(`${files}${name}-${n}.webp`))]);
  ao.channel = 1;
  const calm = reducedMotion();
  const finishes = new Map<string, THREE.MeshPhysicalMaterial>();
  const finish = (n: string) => {
    let m = finishes.get(n);
    if (!m) {
      m = finishOf(n, info);
      if (!UNSHADED.test(n)) m.aoMap = ao;
      finishes.set(n, m);
    }
    return m;
  };
  const scene = new THREE.Scene();
  await breathe();
  scene.environment = room(info);
  const garden = info.light === "garden";
  await breathe();
  const turntable = new THREE.Group();
  turntable.rotation.y = info.yaw;
  scene.add(turntable);
  turntable.add(gltf.scene);
  const parts: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => o instanceof THREE.Mesh && parts.push(o));
  if (garden) parts.forEach(unpack);
  // Some finishes take a while to draw, so no two in the same frame.
  for (const n of new Set(parts.map((o) => (o.material as THREE.Material).name))) {
    const t = performance.now();
    finish(n);
    if (performance.now() - t > 5) await breathe();
  }
  parts.forEach((o) => {
    o.material = finish((o.material as THREE.Material).name);
    o.castShadow = o.receiveShadow = true;
    if (info.hangs || /^(Bell|Water|Stream)/.test((o.material as THREE.Material).name)) o.castShadow = false;
  });

  const up = new THREE.Vector3(0, Math.cos(info.slant), -Math.sin(info.slant));
  const eye = new THREE.Vector3(0, Math.sin(info.slant), Math.cos(info.slant));
  const middle = up.clone().multiplyScalar(info.drop);
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(info.reach[1] / FAR) * 180) / Math.PI, info.reach[0] / info.reach[1], FAR - 6, FAR + 7);

  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, 0, 0).addScaledVector(up, y).addScaledVector(eye, z);
  const sun = new THREE.DirectionalLight(garden ? new THREE.Color().setRGB(1, 0.945, 0.845) : new THREE.Color().setRGB(1, 0.965, 0.91), garden ? 2.7 : 2.5);
  sun.position.copy(at(-0.52, 0.66, 0.62).normalize().multiplyScalar(8)).add(middle);
  sun.target.position.copy(middle);
  sun.castShadow = true;
  const small = innerWidth < 720;
  sun.shadow.mapSize.setScalar(small ? 512 : garden ? 2048 : 1024);
  sun.shadow.radius = small ? 2 : 3.5;
  sun.shadow.normalBias = 0.022;
  const half = info.reach[0] * 0.95;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 2, far: 14 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.autoUpdate = false;
  const lamp = new THREE.PointLight(new THREE.Color().setRGB(1, 0.9, 0.77), garden ? 0.7 : 8, 0, 2);
  scene.add(sun, sun.target, lamp);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.ShadowMaterial(garden ? { opacity: 0.44, color: 0x14180c } : { opacity: 0.5 }));
  ground.receiveShadow = true;
  if (garden) softEdge(ground.material);
  ground.renderOrder = -1;
  const shade = shadeOf(floor, info.floor);
  if (info.slant < 1.5 && !info.hangs) turntable.add(shade);
  // Seen from straight above, the shadow would be cut square by the picture; the page draws that one.
  if (info.slant < 1.5 && !info.hangs) scene.add(ground);

  const spot = new THREE.Vector3();
  const rig: Rig = {
    info,
    turntable,
    shade,
    shades: Object.fromEntries((info.shades ?? []).map((n, i) => [n, extra[i]])),
    calm,
    finish,
    part: (n) => {
      const o = gltf.scene.getObjectByName(n);
      if (!o) throw new Error(`${name} has no part called ${n}`);
      return o;
    },
    screen: (o, x, y, z) => {
      o.updateWorldMatrix(true, false);
      spot.set(x, y, z).applyMatrix4(o.matrixWorld).project(camera);
      return [spot.x * info.reach[0], -spot.y * info.reach[1]];
    },
    tell: on.tell,
    redraw: () => {
      v.dirty = true;
      wake();
    },
  };

  const v: View = {
    info,
    canvas,
    ctx: canvas.getContext("2d")!,
    scene,
    camera,
    act: null as unknown as Act,
    lamp,
    sun,
    seen: false,
    dirty: true,
    beat: 0,
    w: 0,
    h: 0,
    px: 1,
    lean: [new Spring(0, 7), new Spring(0, 7)],
    since: 0,
    dispose: () => {},
  };
  const look = () => {
    // The camera leans, not the object, so the shade under it stays true.
    const a = v.lean[0].x;
    const b = clamp(info.slant + v.lean[1].x, 0.1, 1.5);
    camera.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(FAR).add(middle);
    camera.up.set(0, 1, 0);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
  };
  look();
  v.act = act(rig);
  v.act.update(0, 0, false);

  const size = () => {
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    if (!w || !h) return;
    const px = Math.min(devicePixelRatio || 1, 2, Math.sqrt((garden && !small ? 2_200_000 : 1_100_000) / (w * h)));
    v.w = w;
    v.h = h;
    v.px = px;
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(h * px);
    if (glass.width < canvas.width || glass.height < canvas.height) r.setSize(Math.max(glass.width, canvas.width), Math.max(glass.height, canvas.height), false);
    views.forEach((o) => (o.dirty = true));
    wake();
  };

  // Following a finger or the mouse, in the object's own unit from the middle.
  const point = (e: PointerEvent): [number, number] => {
    const b = canvas.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width - 0.5) * 2 * info.reach[0], ((e.clientY - b.top) / b.height - 0.5) * 2 * info.reach[1]];
  };
  let held = -1;
  let last: [number, number] = [0, 0];
  let then = 0;
  let far = 0;
  const down = (e: PointerEvent) => {
    if (held >= 0 || e.button) return;
    const p = point(e);
    if (!v.act.down(p[0], p[1], e.pointerType !== "mouse")) return;
    held = e.pointerId;
    last = p;
    then = e.timeStamp;
    far = 0;
    canvas.setPointerCapture(held);
    canvas.style.cursor = "grabbing";
    v.since = 0;
    on.used();
    wake();
  };
  const move = (e: PointerEvent) => {
    const p = point(e);
    if (e.pointerId !== held) {
      if (held < 0 && e.pointerType === "mouse") canvas.style.cursor = v.act.over(p[0], p[1]) ?? "";
      return;
    }
    const dx = p[0] - last[0];
    const dy = p[1] - last[1];
    far += Math.hypot(dx, dy) * (v.w / info.reach[0] / 2);
    v.act.move?.(p[0], p[1], dx, dy, Math.max((e.timeStamp - then) / 1000, 0.004));
    last = p;
    then = e.timeStamp;
    v.since = 0;
    wake();
  };
  const up_ = (e: PointerEvent) => {
    if (e.pointerId !== held) return;
    held = -1;
    canvas.style.cursor = "";
    v.act.up?.(e.type === "pointerup" && far < 6);
    v.since = 0;
    wake();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up_);
  canvas.addEventListener("pointercancel", up_);

  size();
  if (garden) blow(performance.now());
  develop(info);
  await r.compileAsync(scene, camera);
  views.add(v);
  wake();
  v.dispose = () => {
    views.delete(v);
    v.act.dispose?.();
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up_);
    canvas.removeEventListener("pointercancel", up_);
    scene.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    finishes.forEach((m) => m.dispose());
    [ao, floor, ...extra].forEach((t) => t.dispose());
    sun.dispose();
  };
  return {
    resize: size,
    see: (seen) => {
      if (seen && !v.seen) v.since = 0;
      v.seen = seen;
      wake();
    },
    control: (id, h) => {
      v.since = 0;
      v.act.control(id, h);
      wake();
    },
    nudge: () => {
      v.act.nudge?.();
      wake();
    },
    remove: () => v.dispose(),
  };

};

window.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX / innerWidth;
    mouse.y = e.clientY / innerHeight;
  },
  { passive: true },
);

const lampAt = new THREE.Vector3();

onFrame((now, dt) => {
  let busy = false;
  const calm = reducedMotion();
  const beat = calm ? 0 : Math.floor((now / 1000) * RATE);
  for (const v of views) {
    if (!v.seen || !v.w) continue;
    const garden = v.info.light === "garden";
    v.since += dt;
    let moved = v.act.update(dt, now, !calm && v.since < LIVELY);
    const acted = moved;
    const b = v.canvas.getBoundingClientRect();
    const unit = b.width / v.info.reach[0] / 2;
    // Where the mouse is, seen from the object; the lamp hangs above it, as over the plates.
    const mx = (mouse.x * innerWidth - b.left - b.width / 2) / unit;
    const my = (mouse.y * innerHeight - b.top - b.height / 2) / unit;
    const s = Math.sin(v.info.slant);
    const c = Math.cos(v.info.slant);
    lampAt.set(clamp(mx, -5, 5), c * (v.info.drop - clamp(my, -4, 4)) + s * 2.6, -s * (v.info.drop - clamp(my, -4, 4)) + c * 2.6);
    if (lampAt.distanceToSquared(v.lamp.position) > 0.002) {
      v.lamp.position.lerp(lampAt, v.dirty ? 1 : 1 - Math.exp(-dt * 7));
      moved = true;
    }
    const reach = calm ? 0 : 1;
    const lx = v.lean[0].step(reach * clamp(mx / 9, -1, 1) * 0.13, dt);
    const ly = v.lean[1].step(reach * clamp(-my / 7, -1, 1) * 0.08, dt);
    moved = lx || ly || moved;
    // The leaves move even when nothing else does.
    const stir = garden && !calm && beat !== v.beat;
    v.beat = beat;
    if (moved || v.dirty || stir) {
      const { camera, info } = v;
      const a = v.lean[0].x;
      const e = clamp(info.slant + v.lean[1].x, 0.1, 1.5);
      camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(FAR);
      camera.position.y += c * info.drop;
      camera.position.z -= s * info.drop;
      camera.lookAt(0, c * info.drop, -s * info.drop);
      // The sun does not move, so its shadows are only redrawn when a part has.
      v.sun.shadow.needsUpdate = acted || v.dirty;
      const { width, height } = v.canvas;
      renderer!.setViewport(0, 0, width, height);
      renderer!.setScissor(0, 0, width, height);
      renderer!.setScissorTest(true);
      if (garden) {
        blow(now);
        air.uPage.value.set(b.left, b.top + scrollY, 1 / v.px, height);
        air.uWide.value = Math.round(b.width * v.px);
      }
      develop(v.info);
      renderer!.render(v.scene, camera);
      v.ctx.clearRect(0, 0, width, height);
      v.ctx.drawImage(glass, 0, glass.height - height, width, height, 0, 0, width, height);
      v.canvas.dataset.ready = "";
      v.dirty = false;
    }
    busy = moved || (garden && !calm) || busy;
  }
  return busy;
});
