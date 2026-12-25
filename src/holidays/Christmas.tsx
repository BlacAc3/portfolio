import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { random } from "../lib/random";
import { lerp, usePress } from "../components/Shelf/motion";
import { BOX, BOX_TOP, LEDGE, lidEase } from "../components/Bento3D/BentoBoxScene";
import { Drape } from "./drape";
import { useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * Christmas: the box is a present. The red linen ribbon loosens and draws
 * back as the lid opens, and the snow on top can be brushed off by hand.
 */

const RIBBON = 0.36;

/** One loop of the bow, as a strip. `slack` 1 lies flat, 0 is tied. */
const LOOP = 40;
const setLoop = (g: THREE.PlaneGeometry, slack: number) => {
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = uv.getX(i);
    const s = Math.sin(a * Math.PI);
    const pinch = lerp(0.45 + 0.55 * s, 1, slack * 0.5);
    p.setXYZ(
      i,
      lerp(0.68 * Math.pow(s, 0.85), a * 0.85, slack),
      lerp(0.03 + 0.2 * s + 0.2 * Math.sin(a * Math.PI * 2) * s, 0.02, slack),
      (uv.getY(i) - 0.5) * RIBBON * pinch,
    );
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
};

const Wrapping = ({ lid }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const bow = useRef<THREE.Group>(null);
  const cross = useRef<THREE.Group>(null);
  const drawn = useRef(-1);
  const drape = useMemo(() => new Drape({ width: RIBBON, hang: 0.5, folds: 9, lift: 0.085 }), []);
  useEffect(() => () => drape.geometry.dispose(), [drape]);
  const kit = useKit(() => {
    const red = new THREE.MeshStandardMaterial({ color: "#b02a20", roughness: 0.72, side: THREE.DoubleSide });
    return {
      red,
      loop: new THREE.PlaneGeometry(1, 1, LOOP, 4),
      tail: new THREE.PlaneGeometry(0.62, RIBBON * 0.8, 12, 1).rotateX(-Math.PI / 2).translate(0.31, 0, 0),
      band: new THREE.PlaneGeometry((BOX.HX + BOX.WALL) * 2 + 0.04, RIBBON).rotateX(-Math.PI / 2),
      end: new THREE.PlaneGeometry(BOX_TOP - 0.02, RIBBON).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2),
      knot: new THREE.SphereGeometry(0.12, 24, 16),
    };
  });
  useEffect(() => invalidate(), [invalidate]);

  useFrame(() => {
    const t = lid.current.t;
    drape.update(t);
    if (drawn.current === t) return;
    drawn.current = t;
    const e = lidEase(t);
    const z = lerp(0.1, LEDGE.z, e);
    // Loose while it is being pulled along, plump again once it lands.
    setLoop(kit.loop, Math.sin(Math.min(1, t * 1.02) * Math.PI) * 0.75);
    bow.current?.position.set(0, BOX_TOP + 0.1 + e * 0.14, z);
    cross.current?.position.setZ(z);
  });

  const x = BOX.HX + BOX.WALL + 0.018;
  return (
    <>
      <mesh geometry={drape.geometry} material={kit.red} castShadow receiveShadow />
      <group ref={cross}>
        <mesh geometry={kit.band} material={kit.red} position-y={BOX_TOP + 0.08} castShadow receiveShadow />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={kit.end} material={kit.red} position={[s * x, BOX_TOP / 2 + 0.07, 0]} castShadow />
        ))}
      </group>
      <group ref={bow}>
        {[0, Math.PI].map((r) => (
          <group key={r} rotation-y={r}>
            <mesh geometry={kit.loop} material={kit.red} castShadow receiveShadow />
          </group>
        ))}
        {[-0.62, Math.PI + 0.62].map((r) => (
          <group key={r} rotation={[0, r, -0.12]} position-y={0.03}>
            <mesh geometry={kit.tail} material={kit.red} castShadow receiveShadow />
          </group>
        ))}
        <mesh geometry={kit.knot} material={kit.red} position-y={0.07} scale={[1, 0.8, 1.15]} castShadow />
      </group>
    </>
  );
};

const FLAKES = 760;
const HAND = 0.3;

const Snow = ({ still, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const moving = useRef(true);
  const kit = useKit(() => ({
    snow: new THREE.MeshStandardMaterial({ color: "#f8f8f6", roughness: 0.95, envMapIntensity: 0.9 }),
    puff: new THREE.IcosahedronGeometry(1, 2),
  }));
  const flakes = useMemo(() => {
    const rnd = random(12);
    const reach = BOX.HX + BOX.WALL - 0.07;
    return Array.from({ length: FLAKES }, (_, i) => {
      // Heaped toward the ends, leaving the bow clear.
      const side = i % 2 ? 1 : -1;
      const u = Math.pow(rnd(), 0.8);
      const x = side * lerp(0.62, reach, u);
      const deep = (rnd() + rnd()) / 2 - 0.5;
      const r = 0.03 + rnd() * rnd() * 0.075;
      return {
        p: new THREE.Vector3(x, LEDGE.y + (0.25 - deep * deep) * 0.5 * Math.sqrt(rnd()) * (0.8 + 0.2 * Math.sin(x * 7)), LEDGE.z + deep * BOX.HOUSING * 0.92),
        v: new THREE.Vector3(),
        r,
        flat: 0.6 + rnd() * 0.3,
        gone: false,
        turn: rnd() * 6,
        kick: rnd(),
      };
    });
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);

  const brush = (at: THREE.Vector3 | null, reach: number) => {
    let any = false;
    for (const f of flakes) {
      if (f.gone || (at && Math.hypot(f.p.x - at.x, f.p.z - at.z) > reach)) continue;
      f.gone = any = true;
      const away = at ? Math.sign(f.p.x - at.x || 1) : Math.sign(f.p.x);
      f.v.set(away * (0.3 + f.kick * 0.7), 0.5 + f.kick * 0.8, -0.7 - f.kick * 0.9);
      if (still) f.r = 0;
    }
    if (any) {
      moving.current = true;
      invalidate();
    }
  };
  usePress(presses, () => brush(null, Infinity));
  const sweep = (e: ThreeEvent<PointerEvent>) => brush(mesh.current!.parent!.worldToLocal(e.point.clone()), HAND);

  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m || !moving.current) return;
    const dt = Math.min(delta, 1 / 30);
    let busy = false;
    flakes.forEach((f, i) => {
      if (f.gone && f.r > 0.001) {
        f.v.y -= 3.6 * dt;
        f.p.addScaledVector(f.v, dt);
        if (f.p.y < 0.1) f.r *= 1 - 6 * dt;
        if (f.p.y < -0.4) f.r = 0;
        busy = true;
      }
      o.position.copy(f.p);
      o.rotation.y = f.turn;
      o.scale.set(f.r, f.r * f.flat, f.r);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    moving.current = busy;
    if (busy) invalidate();
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[kit.puff, kit.snow, FLAKES]} castShadow receiveShadow frustumCulled={false} raycast={() => null} />
      {/* What the hand actually touches */}
      <mesh position={[0, LEDGE.y + 0.09, LEDGE.z]} onPointerMove={sweep} onPointerDown={sweep} visible={false}>
        <boxGeometry args={[(BOX.HX + BOX.WALL) * 2, 0.2, BOX.HOUSING]} />
      </mesh>
    </group>
  );
};

const Christmas = (props: HolidaySceneProps) => (
  <>
    <Wrapping {...props} />
    <Snow {...props} />
  </>
);

export default Christmas;
