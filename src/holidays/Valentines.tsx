import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { lerp, seg, smooth, usePress, useSprings } from "../components/Shelf/motion";
import { block, ceramicMaterial } from "../components/Three/materials";
import { Stand, hand, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * Valentine's Day. Design and engineering, "like rice and stew": the two
 * circles from the Philosophy piece roll together over a square, and two
 * circles and a square make a heart.
 */

const S = 0.5; // side of the square
const R = S / 2;
const LOW = (S * Math.SQRT2) / 2; // centre of the square, standing on its corner
const OFF = (S / 2) * Math.SQRT1_2;
const RED = new THREE.Color("#a3271b");

const Valentines = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const discs = useRef<(THREE.Group | null)[]>([]);
  const square = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Group>(null);
  useHandReset();
  const kit = useKit(() => ({
    rice: ceramicMaterial("#eadfcd"),
    stew: ceramicMaterial("#c8763a"),
    red: ceramicMaterial("#a3271b"),
    dot: ceramicMaterial("#4d3b2e"),
    square: block(S, S, 0.16, 0.012),
    disc: new THREE.CylinderGeometry(R, R, 0.16, 72).rotateX(Math.PI / 2),
  }));
  const start = portrait ? 0.62 : 1.5;

  const springs = useSprings(2, { k: 16, c: 7, still }, ([p, beat]) => {
    const roll = smooth(seg(p.x, 0, 0.7));
    const up = smooth(seg(p.x, 0.62, 0.98));
    [-1, 1].forEach((side, i) => {
      const g = discs.current[i];
      if (!g) return;
      const x = side * lerp(start, R + 0.02, roll);
      g.position.set(lerp(x, side * OFF, up), lerp(R, LOW + OFF, up), 0);
      // Rolls exactly as far as it travels.
      g.rotation.z = side * ((start - Math.abs(x)) / R);
    });
    if (square.current) {
      square.current.scale.setScalar(Math.max(0.001, smooth(seg(p.x, 0.58, 0.9))));
      square.current.position.y = LOW;
    }
    const blush = smooth(seg(p.x, 0.8, 1));
    kit.rice.color.set("#eadfcd").lerp(RED, blush);
    kit.stew.color.set("#c8763a").lerp(RED, blush);
    kit.dot.color.set("#4d3b2e").lerp(RED, blush);
    heart.current?.scale.setScalar(1 + beat.x);
  });
  // Two beats, and it rests.
  const beat = () => {
    if (springs.current[0].x < 0.9) return;
    springs.current[1].v += 1.1;
    window.setTimeout(() => {
      springs.current[1].v += 0.8;
      invalidate();
    }, 260);
    invalidate();
  };
  usePress(presses, beat);
  useEffect(() => {
    if (open) springs.current[0].to = 1;
    invalidate();
  }, [open, springs, invalidate]);

  return (
    <Stand portrait={portrait}>
      <group ref={heart} rotation-x={-0.24} onClick={beat} {...hand}>
        <group ref={square} scale={0.001}>
          <mesh geometry={kit.square} material={kit.red} rotation-z={Math.PI / 4} castShadow receiveShadow />
        </group>
        {[kit.rice, kit.stew].map((m, i) => (
          <group
            key={i}
            ref={(g) => {
              discs.current[i] = g;
            }}
            position={[(i ? 1 : -1) * start, R, 0]}
          >
            <mesh geometry={kit.disc} material={m} castShadow receiveShadow />
            {/* A thumbprint, so you can see it roll */}
            <mesh material={kit.dot} position={[0, R * 0.62, 0.078]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.03, 0.03, 0.012, 24]} />
            </mesh>
          </group>
        ))}
      </group>
    </Stand>
  );
};

export default Valentines;
