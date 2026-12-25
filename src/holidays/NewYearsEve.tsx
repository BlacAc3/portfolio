import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { usePress, useSprings } from "../components/Shelf/motion";
import { block, brassMaterial, ceramicMaterial, woodMaterial } from "../components/Three/materials";
import { Stand, canvasTexture, hand, printed, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/**
 * New Year's Eve: a rev counter that reads the day instead of an engine. It
 * climbs from midnight to midnight and meets the redline as the year ends.
 */

const R = 0.56;
const MAX = 8;
/** Needle angle for a reading: a three-quarter sweep, clockwise. */
const angle = (v: number) => (225 - (v / MAX) * 270) * (Math.PI / 180);
const reading = () => {
  const d = new Date();
  return ((d.getHours() * 60 + d.getMinutes()) / 1440) * MAX;
};

const face = () =>
  canvasTexture(640, 640, (c) => {
    c.fillStyle = "#efe5d4";
    c.fillRect(0, 0, 640, 640);
    c.translate(320, 320);
    c.lineCap = "butt";
    c.strokeStyle = "#b3271c";
    c.lineWidth = 34;
    c.beginPath();
    c.arc(0, 0, 268, -angle(7), -angle(8));
    c.stroke();
    for (let i = 0; i <= MAX * 5; i++) {
      const a = angle(i / 5);
      const major = i % 5 === 0;
      c.strokeStyle = "#2b2219";
      c.lineWidth = major ? 9 : 4;
      c.beginPath();
      c.moveTo(Math.cos(a) * 286, -Math.sin(a) * 286);
      c.lineTo(Math.cos(a) * (major ? 242 : 262), -Math.sin(a) * (major ? 242 : 262));
      c.stroke();
      if (!major) continue;
      c.fillStyle = i / 5 >= 7 ? "#b3271c" : "#2b2219";
      c.font = '800 66px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(i / 5), Math.cos(a) * 190, -Math.sin(a) * 190);
    }
    c.fillStyle = "#5c4a38";
    c.font = '600 34px "Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif';
    c.fillText("x3 hours", 0, 150);
  });

const NewYearsEve = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const needle = useRef<THREE.Group>(null);
  useHandReset();
  const kit = useKit(() => ({
    face: printed(face()),
    brass: brassMaterial(),
    red: ceramicMaterial("#b3271c"),
    wood: woodMaterial("#8b6243"),
    foot: block(0.86, 0.12, 0.34, 0.04),
  }));

  const springs = useSprings(1, { k: 60, c: 7.5, still }, ([s]) => {
    // A little past the redline, then it meets the stop.
    needle.current?.rotation.set(0, 0, angle(Math.min(MAX + 0.12, Math.max(0, s.x))));
  });
  const rev = () => {
    springs.current[0].v += 62;
    invalidate();
  };
  usePress(presses, rev);

  // Swings up to the hour once the lid is back, then keeps time.
  useEffect(() => {
    if (!open) return;
    const set = () => {
      springs.current[0].to = reading();
      invalidate();
    };
    set();
    const timer = window.setInterval(set, 30_000);
    return () => window.clearInterval(timer);
  }, [open, springs, invalidate]);

  return (
    <Stand portrait={portrait}>
      <mesh geometry={kit.foot} material={kit.wood} position={[0, 0.06, 0]} castShadow receiveShadow />
      <group position={[0, R + 0.07, 0]} rotation-x={-0.32} onClick={rev} {...hand}>
        <mesh material={kit.brass} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[R, R, 0.15, 72]} />
        </mesh>
        <mesh material={kit.brass} position-z={0.08} castShadow>
          <torusGeometry args={[R - 0.02, 0.035, 16, 96]} />
        </mesh>
        <mesh material={kit.face} position-z={0.079} receiveShadow>
          <circleGeometry args={[R - 0.03, 72]} />
        </mesh>
        <group ref={needle} position-z={0.115}>
          <mesh material={kit.red} position-x={0.16} castShadow>
            <boxGeometry args={[0.52, 0.028, 0.014]} />
          </mesh>
        </group>
        <mesh material={kit.brass} position-z={0.12} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.06, 0.066, 0.05, 32]} />
        </mesh>
      </group>
    </Stand>
  );
};

export default NewYearsEve;
