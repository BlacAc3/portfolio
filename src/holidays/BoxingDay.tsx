import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { LEDGE } from "../components/Bento3D/BentoBoxScene";
import { usePress } from "../components/Shelf/motion";
import { useGlove } from "../components/Three/glove";
import { brassMaterial } from "../components/Three/materials";
import type { HolidaySceneProps } from "./registry";

/**
 * Boxing Day: when the lid rolls back, two boxing gloves spring out of the
 * box like a jack-in-the-box, bob, and settle. Press one and it throws a jab.
 */

const GLOVE_HEIGHT = 0.88;
const COIL = 0.32; // spring length at rest
const TURNS = 5;

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super();
  }
  getPoint(t: number, out = new THREE.Vector3()) {
    const a = t * TURNS * Math.PI * 2;
    const r = 0.1 - t * 0.02;
    return out.set(Math.cos(a) * r, t * COIL, Math.sin(a) * r);
  }
}

const Glove = ({ side, open, still, portrait, presses }: HolidaySceneProps & { side: -1 | 1 }) => {
  const { root, scale } = useGlove(GLOVE_HEIGHT);
  const invalidate = useThree((s) => s.invalidate);
  const base = useRef<THREE.Group>(null);
  const coil = useRef<THREE.Mesh>(null);
  const fist = useRef<THREE.Group>(null);
  // h: how far out (0 in the box, 1 at rest). lean: thrown forward.
  const s = useRef({ wait: side < 0 ? 0 : 0.14, h: 0, vh: 0, lean: 0, vl: 0 });
  const { tube, brass } = useMemo(
    () => ({ tube: new THREE.TubeGeometry(new Helix(), 110, 0.013, 8), brass: brassMaterial() }),
    [],
  );
  useEffect(() => () => (tube.dispose(), brass.dispose()), [tube, brass]);
  useEffect(() => invalidate(), [open, invalidate]);

  const jab = (e?: ThreeEvent<MouseEvent>) => {
    e?.stopPropagation();
    if (still) return;
    s.current.vl += 9;
    s.current.vh += 5;
    invalidate();
  };
  // One, two: the button throws the left, then the right.
  usePress(presses, () => {
    if ((presses % 2 === 0) === (side > 0)) jab();
  });
  const cursor = (value: string) => () => {
    document.body.style.cursor = value;
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  useFrame((_, delta) => {
    const m = s.current;
    const dt = Math.min(delta, 1 / 30);
    if (open && still) m.h = 1;
    else if (open) {
      m.wait -= dt;
      if (m.wait <= 0) {
        for (let k = 0; k < 4; k++) {
          const t = dt / 4;
          m.vh += (170 * (1 - m.h) - 7.5 * m.vh) * t;
          m.h += m.vh * t;
          m.vl += (-150 * m.lean - 9 * m.vl) * t;
          m.lean += m.vl * t;
        }
      }
      const settled =
        Math.abs(1 - m.h) + Math.abs(m.lean) < 0.002 && Math.abs(m.vh) + Math.abs(m.vl) < 0.01;
      if (!settled) invalidate();
    }
    const h = Math.max(0.001, m.h);
    if (base.current) {
      base.current.visible = m.h > 0.02;
      base.current.scale.setScalar(Math.min(1, 0.35 + h * 0.65));
      base.current.rotation.x = m.lean;
      base.current.rotation.z = -side * 0.1;
    }
    coil.current?.scale.set(1, h, 1);
    fist.current?.position.setY(h * COIL - 0.02);
  });

  return (
    <group position={[side * 1.05, LEDGE.y, LEDGE.z]} rotation-y={portrait ? Math.PI / 2 : 0}>
      {/* The brass collar the spring sits in */}
      <mesh material={brass} position-y={0.008} receiveShadow>
        <cylinderGeometry args={[0.145, 0.155, 0.03, 40]} />
      </mesh>
      <group ref={base} visible={false}>
        <mesh ref={coil} geometry={tube} material={brass} castShadow />
        <group
          ref={fist}
          scale-x={side}
          onClick={jab}
          onPointerOver={cursor("pointer")}
          onPointerOut={cursor("")}
        >
          <group scale={scale} rotation={[0, -Math.PI * 0.5, Math.PI / 2, "YXZ"]}>
            <primitive object={root} />
          </group>
        </group>
      </group>
    </group>
  );
};

const BoxingDay = (props: HolidaySceneProps) => (
  <>
    <Glove side={-1} {...props} />
    <Glove side={1} {...props} />
  </>
);

export default BoxingDay;
