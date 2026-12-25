import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { usePress } from "../components/Shelf/motion";
import { LEDGE } from "../components/Bento3D/BentoBoxScene";
import { brassMaterial } from "../components/Three/materials";
import { Stand, canvasTexture, hand, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * Eid: a pierced brass lantern under a thin crescent. The same eight-pointed
 * stars that are cut through the brass fall as light across the box.
 */

/** Two squares, one turned an eighth: the khatam star. */
const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  for (const turn of [0, Math.PI / 4]) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.fillRect(-r * 0.71, -r * 0.71, r * 1.42, r * 1.42);
    c.restore();
  }
};
const lattice = (size: number, n: number, r: number, ground: string, cut: string, links = true) =>
  canvasTexture(size, size, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, size, size);
    c.fillStyle = cut;
    const s = size / n;
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= n; x++) {
        star(c, x * s, y * s, s * r);
        if (!links) continue;
        c.save();
        c.translate((x + 0.5) * s, (y + 0.5) * s);
        c.rotate(Math.PI / 4);
        c.fillRect(-s * 0.13, -s * 0.13, s * 0.26, s * 0.26);
        c.restore();
      }
  });

const crescent = () => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.17, 0.75, Math.PI * 2 - 0.75, false);
  s.absarc(0.07, 0, 0.134, Math.PI * 2 - 1.02, 1.02, true);
  return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false, curveSegments: 48 }).rotateZ(0.5);
};

const TURN = 14; // seconds of slow turning before it comes to rest

const Eid = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const lamp = useRef<THREE.Group>(null);
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const run = useRef({ left: 0, a: 0.35, glow: 0 });
  useHandReset();
  const kit = useKit(() => {
    const pierced = brassMaterial();
    pierced.alphaMap = lattice(512, 4, 0.3, "#fff", "#000");
    pierced.alphaMap.wrapS = pierced.alphaMap.wrapT = THREE.RepeatWrapping;
    pierced.alphaMap.repeat.set(4, 1);
    pierced.alphaTest = 0.5;
    pierced.side = THREE.DoubleSide;
    return {
      pierced,
      brass: brassMaterial(),
      flame: new THREE.MeshBasicMaterial({ color: "#ffd890", toneMapped: false }),
      cast: lattice(2048, 13, 0.27, "#a48d68", "#ffedc6", false),
      body: new THREE.CylinderGeometry(0.23, 0.27, 0.46, 8, 1, true),
      roof: new THREE.LatheGeometry(
        [[0.29, 0], [0.28, 0.03], [0.21, 0.1], [0.15, 0.2], [0.06, 0.27], [0.025, 0.31], [0, 0.31]].map(
          ([x, y]) => new THREE.Vector2(x, y),
        ),
        8,
      ),
      moon: crescent(),
    };
  });

  const turn = () => {
    if (still) return;
    run.current.left = TURN;
    invalidate();
  };
  usePress(presses, turn);
  useEffect(() => {
    if (open) turn();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useFrame((_, delta) => {
    const r = run.current;
    const dt = Math.min(delta, 1 / 30);
    if (r.left > 0) {
      r.left -= dt;
      // Starts and stops gently.
      r.a += dt * 0.16 * Math.min(1, r.left / 3, (TURN - r.left) / 1.5 + 0.05);
    }
    r.glow = still ? 1 : Math.min(1, r.glow + dt / 1.4);
    if (r.left > 0 || r.glow < 1) invalidate();
    lamp.current?.rotation.set(0, r.a, 0);
    const l = light.current;
    if (l) {
      l.intensity = 2.9 * r.glow;
      // The pattern turns with the lantern.
      l.shadow.camera.up.set(Math.cos(r.a), 0, -Math.sin(r.a));
    }
  });

  return (
    <>
      <primitive object={target} position={[0, 0.2, 0.25]} />
      <spotLight
        ref={light}
        target={target}
        map={kit.cast}
        position={[0, LEDGE.y + 3.4, LEDGE.z + 0.2]}
        angle={0.78}
        penumbra={0.5}
        decay={0}
        color="#ffcf86"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.001}
        shadow-camera-near={2.1}
      />
      <Stand portrait={portrait}>
        <group ref={lamp} scale={1.45} onClick={turn} {...hand}>
          <mesh material={kit.brass} position-y={0.03} castShadow>
            <cylinderGeometry args={[0.3, 0.31, 0.06, 8]} />
          </mesh>
          <mesh geometry={kit.body} material={kit.pierced} position-y={0.29} />
          <mesh material={kit.flame} position-y={0.27} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[0.1, 24, 24]} />
          </mesh>
          <mesh geometry={kit.roof} material={kit.brass} position-y={0.52} castShadow />
        </group>
        <pointLight position={[0, 0.5, 0.5]} intensity={0.9} distance={2} color="#ffc070" />
        <mesh geometry={kit.moon} material={kit.brass} position={[0, 1.4, 0]} scale={1.25} castShadow />
      </Stand>
    </>
  );
};

export default Eid;
