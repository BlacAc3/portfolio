import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CAR_MODEL, ROSSO } from "./chapters";
import { clamp01, seg, smooth } from "./motion";

/** What the shelf tells the car, every frame. */
export interface CarControl {
  /** Distance rolled (m): turns the wheels. */
  travel: number;
  /** 0 assembled, 1 fully apart. */
  explode: number;
  /** 0 paint, 1 zebra stripes. */
  zebra: number;
}

/**
 * Zebra analysis: stripes from the reflected view vector, like the
 * class-A surfacing checks in a car design studio. Smooth surfaces give
 * smooth stripes; any kink breaks them.
 */
const zebraMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    uniforms: { uOpacity: { value: 0 }, uDark: { value: new THREE.Color("#120e0b") }, uLight: { value: new THREE.Color("#f4ede3") } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = -mv.xyz;
        
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uDark;
      uniform vec3 uLight;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 r = reflect(-normalize(vV), normalize(vN));
        float f = fract(r.y * 2.6 + r.x * 0.7);
        float w = fwidth(r.y * 2.6) * 1.5;
        float s = smoothstep(0.5 - w, 0.5 + w, f) - smoothstep(1.0 - w, 1.0, f);
        vec3 col = mix(uDark, uLight, s);
        gl_FragColor = vec4(col, uOpacity);
      }`,
  });

const alloy = new THREE.MeshStandardMaterial({ color: "#3a3a3d", metalness: 0.8, roughness: 0.42 });
const steel = new THREE.MeshStandardMaterial({ color: "#a09c96", metalness: 0.8, roughness: 0.42 });
const carbon = new THREE.MeshStandardMaterial({ color: "#1d1d20", metalness: 0.2, roughness: 0.6 });
const camCover = new THREE.MeshStandardMaterial({ color: ROSSO, roughness: 0.55 });

/** 65° V12: two banks of six, red cam covers, plenum on top. */
const Engine = () => (
  <group>
    <mesh material={alloy} position-y={0.1}>
      <boxGeometry args={[0.95, 0.3, 0.42]} />
    </mesh>
    {[-1, 1].map((side) => (
      <group key={side} position={[0, 0.27, side * 0.14]} rotation-x={side * 0.57}>
        {Array.from({ length: 6 }, (_, k) => (
          <mesh key={k} material={steel} position={[-0.4 + k * 0.16, 0.06, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.2, 14]} />
          </mesh>
        ))}
        <mesh material={camCover} position-y={0.19}>
          <boxGeometry args={[0.98, 0.07, 0.15]} />
        </mesh>
      </group>
    ))}
    <mesh material={carbon} position-y={0.42}>
      <boxGeometry args={[0.7, 0.1, 0.14]} />
    </mesh>
  </group>
);

/** A label in the exploded view. Phones have no room for them. */
const PartLabel = ({
  children,
  position,
  labelRef,
}: {
  children: ReactNode;
  position: [number, number, number];
  labelRef: (el: HTMLDivElement | null) => void;
}) => (
  <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
    <div
      ref={labelRef}
      className="hidden whitespace-nowrap lg:block rounded-full border border-ink/15 bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink shadow-[var(--shadow-rest)]"
      style={{ opacity: 0 }}
    >
      {children}
    </div>
  </Html>
);

/*
 * Everything below works in the 812 file's own frame: x across the car
 * (+x = left side), y up, z along it (+z = nose), metres. One wrapper
 * yaws it to the scene's +x.
 */

type V = [number, number, number];
type Stage = 0 | 1 | 2; // body, wheels, drivetrain

/** Where each named part flies to when the car comes apart. */
const EXPLODE: [RegExp, Stage, V][] = [
  [/^812_body(001)?$/, 0, [0, 2.1, 0]],
  [/^812_hood$/, 0, [0, 2.75, 0.6]],
  [/^812_tailgate$/, 0, [0, 2.6, -0.6]],
  [/^812_(door|doorglass|mirror)_L$/, 0, [1.1, 1.6, 0.1]],
  [/^812_(door|doorglass|mirror)_R$/, 0, [-1.1, 1.6, 0.1]],
  [/^812_fender_L$/, 0, [0.8, 2.1, 0.3]],
  [/^812_fender_R$/, 0, [-0.8, 2.1, 0.3]],
  [/^812_fenderflare_R$/, 0, [0, 2.1, -0.3]],
  [/^812_(bumper_F|headlightglass_[LR])$/, 0, [0, 1.8, 1.1]],
  [/^812_(bumper_R|taillightglass_[LR])$/, 0, [0, 1.8, -1.1]],
  [/^812_(interior|screen)$/, 0, [0, 1.2, -0.1]],
  [/^812_seat_FL$/, 0, [0.45, 1.3, -0.2]],
  [/^812_seat_FR$/, 0, [-0.45, 1.3, -0.2]],
  [/^812_brakedisc_.L$/, 1, [0.6, 0.25, 0]],
  [/^812_brakedisc_.R$/, 1, [-0.6, 0.25, 0]],
  [/^812_subframe_F$/, 2, [0, 0.95, 0.4]],
  [/^812_subframe_R$/, 2, [0, 0.95, -0.4]],
  [/^812_.*_F$/, 2, [0, 0.55, 0.25]],
  [/^812_.*_R$/, 2, [0, 0.55, -0.25]],
  [/^812_steeringbox$/, 2, [0, 0.55, 0.25]],
];
/** The body stays low enough to leave its word on the wall readable. */
const LIFT = [new THREE.Vector3(1, 0.8, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)];
/** Nobody can see these through the tinted glass, so a whole car skips drawing them. */
const INSIDE = /interior|screen|seat|steer|subframe|halfshaft|diff|arm|swaybar|tierod/;
const BADGES = /logo|emblem/i;
/** Tyre outer radius: hubs sit this high so all four touch the ground. */
const WHEEL_R = 0.32;
/** The file's rim (no tyre in it) is drawn at this radius inside the rubber. */
const RIM_R = 0.245;
const TYRE_W = 0.235;

/**
 * Low-profile tyre turned on a lathe: bead, bulging sidewall, rounded
 * shoulder and a tread with three circumferential grooves. Axis is x.
 */
function tyreGeometry() {
  const h = TYRE_W / 2;
  const pts: [number, number][] = [
    [RIM_R - 0.012, -h * 0.8],
    [RIM_R + 0.004, -h * 0.97],
    [RIM_R + 0.03, -h],
    [WHEEL_R - 0.03, -h * 0.98],
    [WHEEL_R - 0.012, -h * 0.9],
    [WHEEL_R - 0.003, -h * 0.76],
  ];
  // Tread from shoulder to shoulder, dipping into each groove.
  const grooves = [-0.5, 0, 0.5].map((g) => g * h);
  const tread: [number, number][] = [[WHEEL_R, -h * 0.66]];
  for (const g of grooves) tread.push([WHEEL_R, g - 0.011], [WHEEL_R - 0.007, g - 0.008], [WHEEL_R - 0.007, g + 0.008], [WHEEL_R, g + 0.011]);
  const half = [...pts, ...tread];
  const mirrored = pts.map(([r, y]) => [r, -y] as [number, number]).reverse();
  const profile = [...half, [WHEEL_R, h * 0.66] as [number, number], ...mirrored].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(profile, 72);
  g.rotateZ(Math.PI / 2);
  return g;
}
/** Wheels sit this far out from the centreline. */
const WHEEL_X = 0.78;

const stages = (explode: number): [number, number, number] => {
  const e = smooth(clamp01(explode));
  return [smooth(seg(e, 0, 0.6)), smooth(seg(e, 0.15, 0.75)), smooth(seg(e, 0.3, 1))];
};

interface Part {
  obj: THREE.Object3D;
  base: THREE.Vector3;
  /** The flight vector in the part's parent frame. */
  delta: THREE.Vector3;
  stage: Stage;
}

/** World-space centre of an object's bounds. */
const centre = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());

function rig812(scene: THREE.Object3D) {
  const root = scene.clone(true);
  root.updateMatrixWorld(true);

  // Satin, like a painted wooden toy: no mirror gloss.
  const paint = new THREE.MeshPhysicalMaterial({
    color: ROSSO,
    metalness: 0,
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.45,
    // The file's black inner shell sits a hair under the panels; nudge the
    // paint toward the camera in depth so the two never fight (flicker).
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  });
  const zebra = zebraMat();
  const tail = new THREE.MeshStandardMaterial({ color: "#5a0808", emissive: "#ff1a1a", emissiveIntensity: 0.6 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fff6e6", emissive: "#fff1d6", emissiveIntensity: 0.9 });
  // The file's chrome and bare-metal parts read as chalk under the studio lights.
  const rim = new THREE.MeshStandardMaterial({ color: "#b4b4b9", metalness: 0.7, roughness: 0.42 });
  const chassis = new THREE.MeshStandardMaterial({ color: "#6d6a66", metalness: 0.6, roughness: 0.5 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#1b1b1c", metalness: 0, roughness: 0.88, side: THREE.DoubleSide });
  const tyre = tyreGeometry();

  const parts: Part[] = [];
  const zebras: THREE.Mesh[] = [];
  const inside: THREE.Object3D[] = [];
  let wheel: THREE.Object3D | null = null;
  const discs: Record<string, THREE.Object3D> = {};

  const visit = (o: THREE.Object3D) => {
    const name = o.name;
    if (name === "812_wheel") {
      wheel = o;
      return;
    }
    if (INSIDE.test(name)) inside.push(o);
    if (name.startsWith("812_brakedisc_")) discs[name.slice(-2)] = o;
    const rule = EXPLODE.find(([re]) => re.test(name));
    if (rule && o.parent) {
      const c = centre(o);
      const a = o.parent.worldToLocal(c.clone());
      const b = o.parent.worldToLocal(c.clone().add(new THREE.Vector3(...rule[2]).multiply(LIFT[rule[1]])));
      parts.push({ obj: o, base: o.position.clone(), delta: b.sub(a), stage: rule[1] });
    }
    // Children move with their parent, so only the outermost match counts.
    if (!rule) o.children.forEach(visit);
    else o.traverse((m) => style(m));
  };
  const style = (o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    const n = mat.name ?? "";
    if (BADGES.test(n)) mesh.visible = false;
    else if (n === "body_812") {
      mesh.material = paint;
      const z = new THREE.Mesh(mesh.geometry, zebra);
      z.renderOrder = 2;
      z.visible = false;
      mesh.add(z);
      zebras.push(z);
    } else if (n === "812_taillight") mesh.material = tail;
    else if (n === "chromeplast_812") mesh.material = rim;
    else if (n === "material") mesh.material = chassis;
    else if (/lowbeam|runninglight$/.test(n) && !/rear/.test(n)) mesh.material = lamp;
  };
  root.children.forEach(visit);
  root.traverse(style);

  // The file carries one wheel at the origin: lift it out to copy ×4.
  let wheelTmpl: THREE.Group | null = null;
  if (wheel) {
    const w = wheel as THREE.Object3D;
    const size = new THREE.Box3().setFromObject(w).getSize(new THREE.Vector3());
    wheelTmpl = new THREE.Group();
    wheelTmpl.matrixAutoUpdate = false;
    wheelTmpl.matrix.copy(w.parent!.matrixWorld);
    w.removeFromParent();
    wheelTmpl.add(w);
    wheelTmpl.userData.scale = RIM_R / (size.y / 2);
  }

  const hubs = (["FL", "FR", "RL", "RR"] as const).map((k) => {
    const d = discs[k];
    const c = d ? centre(d) : new THREE.Vector3(0, WHEEL_R, k[0] === "F" ? 1.25 : -1.25);
    // The file's discs sit at uneven heights; bring each onto the common axle line.
    if (d?.parent) {
      const p = d.parent;
      const shift = p.worldToLocal(c.clone().setY(WHEEL_R)).sub(p.worldToLocal(c.clone()));
      d.position.add(shift);
      parts.find((x) => x.obj === d)?.base.add(shift);
    }
    return { key: k, side: k[1] === "L" ? 1 : -1, y: WHEEL_R, z: c.z, disc: d };
  });

  return { root, parts, inside, zebras, mats: [zebra, paint, tail, lamp, rim, chassis, rubber], geos: [tyre], zebra, wheelTmpl, hubs, tyre, rubber };
}

/** The red 812. Everything about its pose comes from `ctl`. */
export const Car = ({ ctl, onReady }: { ctl: CarControl; onReady: () => void }) => {
  useEffect(onReady, [onReady]);
  const { scene } = useGLTF(CAR_MODEL.url, false);
  const brake = useGLTF(CAR_MODEL.brake, false).scene;
  const rig = useMemo(() => rig812(scene), [scene]);
  useEffect(
    () => () => {
      rig.mats.forEach((m) => m.dispose());
      rig.geos.forEach((g) => g.dispose());
    },
    [rig],
  );

  // Four wheels from the one template; right-hand ones mirrored.
  const wheels = useMemo(
    () =>
      rig.hubs.map((h) => {
        const spin = new THREE.Group();
        if (rig.wheelTmpl) {
          const rimGroup = new THREE.Group();
          rimGroup.add(rig.wheelTmpl.clone(true));
          rimGroup.scale.setScalar(rig.wheelTmpl.userData.scale as number);
          spin.add(rimGroup);
        }
        const t = new THREE.Mesh(rig.tyre, rig.rubber);
        t.castShadow = true;
        spin.add(t);
        return { ...h, spin, obj: spin };
      }),
    [rig],
  );

  const brakeObj = useMemo(() => {
    const b = brake.clone(true);
    const size = new THREE.Box3().setFromObject(b).getSize(new THREE.Vector3());
    const g = new THREE.Group();
    g.add(b);
    g.scale.setScalar(0.4 / size.y);
    return g;
  }, [brake]);

  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const engineRef = useRef<THREE.Group>(null);
  const boxRef = useRef<THREE.Group>(null);
  const shaftRef = useRef<THREE.Mesh>(null);
  const brakeRef = useRef<THREE.Group>(null);
  const bodyLabelRef = useRef<THREE.Group>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fl = rig.hubs[0];
  const ENGINE_AT: V = [0, 0.3, 0.72];
  const BOX_AT: V = [0, 0.36, -1.25];

  useFrame(() => {
    const st = stages(ctl.explode);
    const [eb, ew, ed] = st;
    for (const p of rig.parts) p.obj.position.copy(p.base).addScaledVector(p.delta, st[p.stage]);

    wheels.forEach((w, i) => {
      const g = wheelRefs.current[i];
      if (g) g.position.set(w.side * (WHEEL_X + ew * 1.05), w.y + ew * 0.25, w.z);
      w.spin.rotation.x = ctl.travel / WHEEL_R;
    });

    const apart = ctl.explode > 0.001;
    for (const o of rig.inside) o.visible = apart;
    if (engineRef.current) {
      engineRef.current.visible = apart;
      engineRef.current.position.set(ENGINE_AT[0], ENGINE_AT[1] + ed * 1.05, ENGINE_AT[2] + ed * 0.45);
      engineRef.current.rotation.y = ed * 0.35;
    }
    if (boxRef.current) {
      boxRef.current.visible = apart;
      boxRef.current.position.set(BOX_AT[0], BOX_AT[1] + ed * 0.7, BOX_AT[2] - ed * 0.85);
    }
    if (shaftRef.current) {
      shaftRef.current.visible = apart;
      shaftRef.current.position.y = 0.33 + ed * 0.45;
    }
    if (brakeRef.current) {
      brakeRef.current.visible = apart;
      brakeRef.current.position.set(fl.side * (0.77 + ew * 0.6), fl.y + ew * 0.25, fl.z);
    }
    if (fl.disc) fl.disc.visible = !apart;
    if (bodyLabelRef.current) bodyLabelRef.current.position.set(0, 1.25 + eb * 1.68, -0.5);

    for (const z of rig.zebras) z.visible = ctl.zebra > 0.01;
    rig.zebra.uniforms.uOpacity.value = ctl.zebra;

    const l = seg(ctl.explode, 0.6, 1);
    labelRefs.current.forEach((el, i) => {
      if (!el) return;
      const o = smooth(seg(l, i * 0.12, i * 0.12 + 0.4));
      el.style.opacity = String(o);
      el.style.transform = `translateY(${(1 - o) * 8}px)`;
    });
  });

  const label = (i: number) => (el: HTMLDivElement | null) => (labelRefs.current[i] = el);
  return (
    <group rotation-y={CAR_MODEL.yaw}>
      <primitive object={rig.root} />
      {wheels.map((w, i) => (
        <group key={w.key} ref={(g) => (wheelRefs.current[i] = g)}>
          <group scale-x={w.side < 0 ? -1 : 1}>
            <primitive object={w.obj} />
          </group>
        </group>
      ))}
      <group ref={engineRef} visible={false}>
        <group rotation-y={-Math.PI / 2}>
          <Engine />
        </group>
        <PartLabel position={[0, 0.45, 1.75]} labelRef={label(0)}>
          6.5 L V12, 800 cv
        </PartLabel>
      </group>
      <mesh ref={shaftRef} material={steel} position={[0, 0.33, -0.2]} rotation-x={Math.PI / 2} visible={false}>
        <cylinderGeometry args={[0.05, 0.05, 1.9, 12]} />
      </mesh>
      <group ref={boxRef} visible={false}>
        <mesh material={alloy}>
          <boxGeometry args={[0.5, 0.32, 0.6]} />
        </mesh>
        <mesh material={steel} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.07, 1.4, 12]} />
        </mesh>
        <PartLabel position={[0, 0.15, -1.35]} labelRef={label(1)}>
          7-speed dual-clutch transaxle
        </PartLabel>
      </group>
      <group ref={brakeRef} visible={false}>
        <primitive object={brakeObj} />
        <PartLabel position={[0.1, -0.05, 1.5]} labelRef={label(2)}>
          Carbon-ceramic brakes
        </PartLabel>
      </group>
      <group ref={bodyLabelRef}>
        <PartLabel position={[0, 0.1, -2.1]} labelRef={label(3)}>
          Bodywork: active aero flaps
        </PartLabel>
      </group>
    </group>
  );
};

useGLTF.preload(CAR_MODEL.url, false);
useGLTF.preload(CAR_MODEL.brake, false);
