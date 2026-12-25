import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { seg, smooth, usePress } from "../components/Shelf/motion";
import { block, ceramicMaterial, woodMaterial } from "../components/Three/materials";
import { Stand, hand, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/** Linux's birthday: a small wooden penguin has taken over the keyboard. */

const WALK = 1.9;
const PECKS = 5;
const PECK = 0.34;
const KEYS = [-0.24, -0.12, 0, 0.12, 0.24];
/** Which key each peck lands on. */
const TYPED = [1, 3, 0, 4, 2];

const profile = (pts: [number, number][]) =>
  new THREE.LatheGeometry(
    new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)))
      .getPoints(40)
      .map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
    48,
  );

const LinuxBirthday = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const bird = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const keys = useRef<(THREE.Mesh | null)[]>([]);
  // t runs through the walk, then the typing. Rest is the end of both.
  const END = WALK + PECKS * PECK + 0.3;
  const t = useRef(0);
  useHandReset();
  const kit = useKit(() => ({
    dark: woodMaterial("#66503f"),
    pale: ceramicMaterial("#eadfcb"),
    beak: ceramicMaterial("#d99a3a"),
    eye: ceramicMaterial("#17120e"),
    board: woodMaterial("#8b6243"),
    key: ceramicMaterial("#eadfcd"),
    body: profile([[0, 0.03], [0.15, 0.05], [0.215, 0.18], [0.205, 0.34], [0.14, 0.5], [0.09, 0.56]]),
    head: new THREE.SphereGeometry(0.145, 40, 32),
    plank: block(0.68, 0.05, 0.19, 0.02),
    cap: block(0.1, 0.05, 0.12, 0.018),
  }));

  const type = () => {
    if (still || t.current < END) return;
    t.current = WALK;
    invalidate();
  };
  usePress(presses, type);
  useEffect(() => invalidate(), [open, invalidate]);

  useFrame((_, delta) => {
    if (open && t.current < END) {
      t.current = still ? END : t.current + Math.min(delta, 1 / 30);
      invalidate();
    }
    const now = t.current;
    const walk = smooth(seg(now, 0, WALK));
    const step = Math.sin(now * 13) * (now < WALK ? 1 : 0);
    if (bird.current) {
      bird.current.visible = now > 0;
      bird.current.position.set((portrait ? -0.3 : -1.5) * (1 - walk), Math.abs(step) * 0.035, -0.09);
      bird.current.rotation.set(0, (1 - smooth(seg(now, WALK - 0.4, WALK))) * 0.9, step * 0.13);
      bird.current.scale.setScalar(Math.max(0.001, smooth(seg(now, 0, 0.25))));
    }
    const k = (now - WALK) / PECK;
    const n = Math.floor(k);
    const down = k >= 0 && n < PECKS ? Math.sin((k - n) * Math.PI) : 0;
    const x = n >= 0 && n < PECKS ? KEYS[TYPED[n]] : 0;
    lean.current?.rotation.set(down * 0.42, x * down * 1.2, -x * down * 0.7);
    wings.current.forEach((w, i) => w?.rotation.set(-down * 0.5, 0, (i ? 1 : -1) * (0.16 + down * 0.35 + Math.abs(step) * 0.25)));
    keys.current.forEach((m, i) => m?.position.setY(0.075 - (n >= 0 && n < PECKS && TYPED[n] === i ? down * 0.022 : 0)));
  });

  return (
    <Stand portrait={portrait}>
      <group scale={1.4}>
      <group position-z={0.13}>
        <mesh geometry={kit.plank} material={kit.board} position-y={0.026} castShadow receiveShadow />
        {KEYS.map((x, i) => (
          <mesh
            key={x}
            ref={(m) => {
              keys.current[i] = m;
            }}
            geometry={kit.cap}
            material={i === 4 ? kit.beak : kit.key}
            position={[x, 0.075, 0]}
            castShadow
          />
        ))}
      </group>
      <group ref={bird} visible={false} onClick={type} {...hand}>
        {[-1, 1].map((s) => (
          <mesh key={s} material={kit.beak} position={[s * 0.085, 0.02, 0.09]} scale={[1, 0.34, 1.5]} castShadow>
            <sphereGeometry args={[0.065, 20, 12]} />
          </mesh>
        ))}
        <group ref={lean}>
          <mesh geometry={kit.body} material={kit.dark} castShadow />
          {/* The white front */}
          <mesh material={kit.pale} position={[0, 0.27, 0.075]} scale={[0.92, 1.25, 0.86]}>
            <sphereGeometry args={[0.185, 40, 32]} />
          </mesh>
          {[-1, 1].map((s, i) => (
            <group
              key={s}
              ref={(g) => {
                wings.current[i] = g;
              }}
              position={[s * 0.165, 0.45, 0]}
            >
              <mesh material={kit.dark} position={[s * 0.02, -0.14, 0]} scale={[0.3, 1.25, 0.72]} castShadow>
                <sphereGeometry args={[0.13, 24, 20]} />
              </mesh>
            </group>
          ))}
          <group position-y={0.63}>
            <mesh geometry={kit.head} material={kit.dark} castShadow />
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.052, 0.035, 0.104]}>
                <mesh material={kit.pale} scale={[0.85, 1.1, 0.6]}>
                  <sphereGeometry args={[0.052, 24, 20]} />
                </mesh>
                <mesh material={kit.eye} position={[-s * 0.01, -0.002, 0.026]}>
                  <sphereGeometry args={[0.02, 16, 12]} />
                </mesh>
              </group>
            ))}
            <mesh material={kit.beak} position={[0, -0.03, 0.155]} scale={[1.15, 0.6, 1.4]} castShadow>
              <sphereGeometry args={[0.052, 20, 16]} />
            </mesh>
          </group>
        </group>
      </group>
      </group>
    </Stand>
  );
};

export default LinuxBirthday;
