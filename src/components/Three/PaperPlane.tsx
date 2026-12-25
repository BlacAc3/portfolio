import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "../../contexts/ThemeContext";
import Daylight from "./Daylight";
import { block, brassMaterial, disposeMaterial, linenMaterial, woodMaterial } from "./materials";

/**
 * A folded letter on a linen desk pad, next to the Send button. The canvas
 * covers the whole form, but draws only in `slot`, until a message is sent:
 * then the plane lifts off, crosses the form once and is gone.
 */

const TILT = (42 * Math.PI) / 180;
const FLIGHT = 2.6;

/** A folded paper dart, nose toward +x: two wings and the open fold between them. */
const dart = () => {
  const N = [1.5, 0, 0];
  const L = [-1.1, 0.06, 0.17];
  const R = [-1.1, 0.06, -0.17];
  const K = [-1.1, -0.4, 0];
  const tris = [
    [N, [-1.1, 0.3, 0.98], L],
    [N, R, [-1.1, 0.3, -0.98]],
    [N, L, K],
    [N, K, R],
  ].flat(2);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  return g;
};

export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

const Desk = ({ slot, sent, still }: { slot: Slot; sent: boolean; still: boolean }) => {
  const { theme } = useTheme();
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const plane = useRef<THREE.Group>(null);
  const t = useRef(0);
  const zoom = Math.min(slot.w / 4.9, slot.h / 2.75);

  useEffect(() => {
    camera.zoom = zoom;
    camera.near = -60;
    camera.far = 60;
    // Put the middle of the pad on the middle of its slot.
    const dx = (slot.x + slot.w / 2 - size.width / 2) / zoom;
    const dy = (slot.y + slot.h / 2 - size.height / 2) / zoom;
    camera.position.set(-dx, dy * Math.cos(TILT) + Math.sin(TILT) * 20, -dy * Math.sin(TILT) + Math.cos(TILT) * 20);
    camera.rotation.set(-TILT, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, zoom, slot, size, invalidate]);

  useEffect(() => {
    t.current = 0;
    invalidate();
  }, [sent, invalidate]);

  const kit = useMemo(
    () => ({
      wood: woodMaterial("#8b6243"),
      linen: linenMaterial("#d8ccb8"),
      brass: brassMaterial(),
      paper: new THREE.MeshStandardMaterial({ color: "#fbf6ec", roughness: 0.9, side: THREE.DoubleSide, flatShading: true }),
      ink: new THREE.MeshStandardMaterial({ color: "#2b2219", roughness: 0.5 }),
      board: block(4.5, 0.14, 2.9, 0.06, "x", 0.22),
      cloth: block(4.2, 0.04, 2.6, 0.02, "x", 1.1),
      dart: dart(),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(kit).forEach((x) => (x instanceof THREE.Material ? disposeMaterial(x as THREE.MeshStandardMaterial) : x.dispose())),
    [kit],
  );
  useEffect(() => invalidate(), [theme, invalidate]);

  // Up over the form in one long curve, getting smaller as it goes.
  const path = useMemo(() => {
    const up = size.height / zoom;
    const left = (slot.x + slot.w / 2) / zoom;
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.5, 0.1),
      new THREE.Vector3(1.1, 1.1, 0),
      new THREE.Vector3(1.2, up * 0.3, -1),
      new THREE.Vector3(-left * 0.45, up * 0.55, -1.5),
      new THREE.Vector3(-left * 0.2, up * 1.15, -2),
    ]);
  }, [size.height, slot, zoom]);

  useFrame((_, delta) => {
    const g = plane.current;
    if (!g) return;
    if (sent && t.current < 1) {
      t.current = still ? 1 : Math.min(1, t.current + Math.min(delta, 1 / 30) / FLIGHT);
      invalidate();
    }
    const k = t.current;
    g.visible = k < 1;
    if (k === 0) {
      g.position.set(-0.35, 0.5, 0.1);
      g.rotation.set(0.12, 0.42, 0.02);
      g.scale.setScalar(1);
      return;
    }
    const e = k * k * (1.6 - 0.6 * k);
    path.getPointAt(Math.min(1, e), g.position);
    const dir = path.getTangentAt(Math.min(1, e));
    const facing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    // Eases out of its resting pose into the line of flight.
    const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.42, 0.02));
    g.quaternion.slerpQuaternions(rest, facing, Math.min(1, k * 5));
    g.scale.setScalar(1 - 0.55 * k);
  });

  return (
    <>
      <Daylight theme={theme} reach={4} />
      <mesh geometry={kit.board} material={kit.wood} position-y={-0.09} castShadow receiveShadow />
      <mesh geometry={kit.cloth} material={kit.linen} receiveShadow />
      {/* A pen */}
      <group position={[1.55, 0.1, 0.1]} rotation={[Math.PI / 2, 0, 0.22]}>
        <mesh material={kit.ink} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 1.35, 24]} />
        </mesh>
        <mesh material={kit.brass} position-y={0.8} castShadow>
          <coneGeometry args={[0.065, 0.26, 24]} />
        </mesh>
        <mesh material={kit.brass} position-y={-0.05}>
          <cylinderGeometry args={[0.069, 0.069, 0.06, 24]} />
        </mesh>
      </group>
      <group ref={plane}>
        <mesh geometry={kit.dart} material={kit.paper} castShadow />
      </group>
    </>
  );
};

const PaperPlane = (props: { slot: Slot; sent: boolean; still: boolean }) => (
  <Canvas
    orthographic
    frameloop="demand"
    shadows="percentage"
    dpr={[1, 1.75]}
    gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
    style={{ pointerEvents: "none" }}
    aria-hidden="true"
  >
    <Desk {...props} />
  </Canvas>
);

export default PaperPlane;
