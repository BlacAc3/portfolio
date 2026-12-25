import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { usePress, useSprings } from "../components/Shelf/motion";
import { BOX } from "../components/Bento3D/BentoBoxScene";
import { brassMaterial, ceramicMaterial } from "../components/Three/materials";
import { Stand, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * Halloween: the daylight is down and one candle lights the box. Somebody is
 * watching from behind it, and ducks when you come near.
 */

const FLICKER = 6; // seconds, then the flame steadies

const Watcher = ({ x, size, first, open, still, portrait, presses }: HolidaySceneProps & { x: number; size: number; first: number }) => {
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement);
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const at = useMemo(() => new THREE.Vector3(), []);
  const kit = useKit(() => ({
    fur: new THREE.MeshStandardMaterial({ color: "#1a1512", roughness: 1 }),
    white: new THREE.MeshBasicMaterial({ color: "#ffe9b8", toneMapped: false }),
    pupil: new THREE.MeshBasicMaterial({ color: "#120d0a" }),
  }));
  // 0: up or down. 1: eyelids.
  const springs = useSprings(2, { k: 130, c: 15, still }, ([up, lid]) => {
    body.current?.position.setY(-0.62 + up.x * 0.62);
    if (body.current) body.current.visible = up.x > 0.02;
    eyes.current?.scale.setY(Math.max(0.04, 1 - lid.x));
  });

  useEffect(() => {
    if (!open) return;
    const timers: number[] = [];
    const later = (f: () => void, ms: number) =>
      timers.push(
        window.setTimeout(() => {
          f();
          invalidate();
        }, ms),
      );
    later(() => (springs.current[0].to = 1), still ? 0 : first);
    if (!still)
      for (let i = 0; i < 6; i++) {
        const when = first + 1100 + i * 2700 + first * 0.6 * (i % 2);
        later(() => (springs.current[1].to = 1), when);
        later(() => (springs.current[1].to = 0), when + 130);
      }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [open, still, first, springs, invalidate]);

  const duck = (ms: number) => {
    springs.current[0].to = 0;
    invalidate();
    return window.setTimeout(() => {
      springs.current[0].to = 1;
      invalidate();
    }, ms);
  };
  usePress(presses, () => void duck(1500 + first * 0.4));

  // Ducks while the pointer is close, comes back when it leaves.
  useEffect(() => {
    if (!open || still) return;
    let hidden = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !body.current?.parent) return;
      const r = dom.getBoundingClientRect();
      body.current.parent.getWorldPosition(at).project(camera);
      const px = r.left + ((at.x + 1) / 2) * r.width;
      const py = r.top + ((1 - at.y) / 2) * r.height - 20;
      const near = Math.hypot(e.clientX - px, e.clientY - py) < (hidden ? 150 : 110);
      if (near === hidden) return;
      hidden = near;
      springs.current[0].to = near ? 0 : 1;
      invalidate();
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [open, still, at, camera, dom, springs, invalidate]);

  return (
    <Stand x={x} z={-BOX.HOUSING / 2 - 0.2} portrait={portrait}>
      <group ref={body} position-y={-0.62} visible={false} scale={size}>
        <mesh material={kit.fur} scale={[1.05, 1, 0.8]}>
          <sphereGeometry args={[0.24, 32, 24]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} material={kit.fur} position={[s * 0.15, 0.2, 0]} rotation-z={-s * 0.45}>
            <coneGeometry args={[0.07, 0.18, 20]} />
          </mesh>
        ))}
        <group ref={eyes} position={[0, 0.07, 0.17]} rotation-x={-0.5}>
          {[-1, 1].map((s) => (
            <group key={s} position-x={s * 0.092}>
              <mesh material={kit.white} scale={[1, 1.12, 0.4]}>
                <sphereGeometry args={[0.07, 28, 20]} />
              </mesh>
              <mesh material={kit.pupil} position={[0.012, -0.012, 0.024]} scale={[0.75, 1.1, 0.4]}>
                <sphereGeometry args={[0.034, 20, 16]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </Stand>
  );
};

const flameShape = () =>
  new THREE.LatheGeometry(
    [[0, 0], [0.03, 0.015], [0.043, 0.05], [0.035, 0.1], [0.016, 0.155], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)),
    24,
  );

const Candle = ({ open, still, portrait }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const flame = useRef<THREE.Mesh>(null);
  const light = useRef<THREE.PointLight>(null);
  const t = useRef(0);
  const kit = useKit(() => ({
    wax: new THREE.MeshStandardMaterial({ color: "#f0e2c6", roughness: 0.7, emissive: "#ff9a40", emissiveIntensity: 0.28 }),
    brass: brassMaterial(),
    fire: new THREE.MeshBasicMaterial({ color: "#ffcf73", toneMapped: false }),
    wick: ceramicMaterial("#201812"),
    flame: flameShape(),
  }));
  useEffect(() => invalidate(), [open, invalidate]);
  useFrame((_, delta) => {
    if (!still && t.current < FLICKER) {
      t.current += Math.min(delta, 1 / 30);
      invalidate();
    }
    const s = t.current;
    const calm = still ? 0 : Math.max(0, 1 - s / FLICKER);
    const f = (Math.sin(s * 11) * 0.5 + Math.sin(s * 17.3 + 1) * 0.3 + Math.sin(s * 29) * 0.2) * calm;
    flame.current?.scale.set(1 - f * 0.08, 1 + f * 0.2, 1);
    flame.current?.rotation.set(0, 0, f * 0.12);
    if (light.current) light.current.intensity = 15 * (1 + f * 0.16);
  });
  return (
    <Stand x={portrait ? 1.2 : 1.35} portrait={portrait}>
      <mesh material={kit.brass} position-y={0.02} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.035, 48]} />
      </mesh>
      <mesh material={kit.wax} position-y={0.24} receiveShadow>
        <cylinderGeometry args={[0.085, 0.092, 0.42, 40]} />
      </mesh>
      <mesh material={kit.wick} position-y={0.47}>
        <cylinderGeometry args={[0.007, 0.007, 0.05, 8]} />
      </mesh>
      <mesh ref={flame} geometry={kit.flame} material={kit.fire} position-y={0.475} />
      <pointLight
        ref={light}
        position={[0, 0.72, 0.06]}
        color="#ffae54"
        decay={1.5}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.004}
        shadow-radius={4}
        shadow-camera-near={0.25}
      />
    </Stand>
  );
};

const Halloween = (props: HolidaySceneProps) => (
  <>
    <Candle {...props} />
    <Watcher {...props} x={-1.2} size={1.25} first={500} />
    <Watcher {...props} x={-0.35} size={0.9} first={1300} />
  </>
);

export default Halloween;
