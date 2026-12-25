import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { random } from "../lib/random";
import { seg, smooth, usePress, useSprings } from "../components/Shelf/motion";
import { brassMaterial, ceramicMaterial } from "../components/Three/materials";
import { Stand, canvasTexture, hand, printed, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/** Easter: a speckled ceramic egg. Open it, and something has been growing. */

const TALL = 0.92;
const WIDE = 0.33;
const CRACK = 0.52; // how far up the shell it breaks
const TEETH = 9;

/** Egg outline: blunt at the bottom, narrower at the top. */
const outline = (t: number) => {
  const a = t * Math.PI;
  return new THREE.Vector2(Math.sin(a) * WIDE * (1 + 0.13 * Math.cos(a)), ((1 - Math.cos(a)) / 2) * TALL);
};
const shell = (from: number, to: number, crackAt: "start" | "end") => {
  const rows = 28;
  const cols = TEETH * 8;
  const g = new THREE.LatheGeometry(
    Array.from({ length: rows + 1 }, (_, i) => outline(from + ((to - from) * i) / rows)),
    cols,
  );
  // Both halves break along the same zigzag, so they close without a gap.
  const pos = g.attributes.position;
  for (let c = 0; c <= cols; c++) {
    const k = (c / cols) * TEETH;
    const tooth = (Math.abs((k % 1) - 0.5) - 0.25) * 0.2;
    for (let r = 0; r <= rows; r++) {
      const near = crackAt === "end" ? r / rows : 1 - r / rows;
      const i = c * (rows + 1) + r;
      pos.setY(i, pos.getY(i) + tooth * Math.pow(near, 6));
    }
  }
  g.computeVertexNormals();
  return g;
};

const speckled = () => {
  const m = printed(
    canvasTexture(512, 512, (c) => {
      const rnd = random(4);
      c.fillStyle = "#cfdcd3";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(74,52,36,${0.25 + rnd() * 0.55})`;
        c.beginPath();
        c.ellipse(rnd() * 512, rnd() * 512, 1 + rnd() * rnd() * 7, 1 + rnd() * 3.5, rnd() * 3, 0, 7);
        c.fill();
      }
    }),
  );
  m.map!.wrapS = THREE.RepeatWrapping;
  m.side = THREE.DoubleSide;
  return m;
};

const leaf = () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.08, 0.13, 0.28, 0.13, 0.36, 0);
  s.bezierCurveTo(0.28, -0.13, 0.08, -0.13, 0, 0);
  const g = new THREE.ShapeGeometry(s, 16).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  // Cupped along the middle and drooping at the tip.
  for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(p.getZ(i)) * 0.5 - p.getX(i) ** 2 * 0.7);
  g.computeVertexNormals();
  return g;
};

const Easter = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const egg = useRef<THREE.Group>(null);
  const cap = useRef<THREE.Group>(null);
  const plant = useRef<THREE.Group>(null);
  const leaves = useRef<(THREE.Group | null)[]>([]);
  useHandReset();
  const kit = useKit(() => {
    const green = ceramicMaterial("#5f8a3f");
    green.side = THREE.DoubleSide;
    return {
      shell: speckled(),
      soil: ceramicMaterial("#3a281b"),
      green,
      brass: brassMaterial(),
      low: shell(0, CRACK, "end"),
      high: shell(CRACK, 1, "start"),
      stem: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.03, 0.18, 0),
          new THREE.Vector3(-0.02, 0.38, 0.02),
          new THREE.Vector3(0.02, 0.56, 0.03),
        ]),
        24,
        0.018,
        10,
      ),
      leaf: leaf(),
    };
  });

  // 0: the shell, 1: the seedling a beat behind it, 2: a wobble.
  const springs = useSprings(3, { k: 30, c: 7.5, still }, ([o, grow, wob]) => {
    if (egg.current) egg.current.rotation.z = wob.x;
    if (cap.current) {
      cap.current.rotation.z = -o.x * 1.9;
      cap.current.position.set(WIDE + o.x * 0.05, outline(CRACK).y - o.x * 0.12, 0);
    }
    if (o.to === 1 && o.x > 0.35 && grow.to === 0) grow.to = 1;
    const g = Math.max(0, grow.x);
    if (plant.current) {
      plant.current.visible = g > 0.01;
      plant.current.scale.set(0.5 + g * 0.5, Math.max(0.01, g), 0.5 + g * 0.5);
    }
    leaves.current.forEach((l, i) => l?.scale.setScalar(Math.max(0.01, smooth(seg(g, 0.35 + i * 0.12, 0.95)))));
  });
  const toggle = () => {
    const [o, grow] = springs.current;
    if (o.to === 1) grow.to = 0;
    o.to = o.to === 1 ? 0 : 1;
    invalidate();
  };
  usePress(presses, toggle);
  // Something inside gives it a nudge, as a hint.
  useEffect(() => {
    if (!open || still) return;
    springs.current[2].v += 1.6;
    invalidate();
  }, [open, still, springs, invalidate]);

  return (
    <Stand portrait={portrait}>
      <mesh material={kit.brass} position-y={0.05} rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[0.2, 0.035, 16, 64]} />
      </mesh>
      <group ref={egg} position-y={0.02} onClick={toggle} {...hand}>
        <mesh geometry={kit.low} material={kit.shell} castShadow receiveShadow />
        <mesh material={kit.soil} position-y={outline(CRACK).y - 0.07}>
          <cylinderGeometry args={[WIDE - 0.02, WIDE - 0.04, 0.05, 48]} />
        </mesh>
        {/* The top hinges at its right-hand edge */}
        <group ref={cap} position={[WIDE, outline(CRACK).y, 0]}>
          <mesh geometry={kit.high} material={kit.shell} position={[-WIDE, -outline(CRACK).y, 0]} castShadow />
        </group>
        <group ref={plant} position-y={outline(CRACK).y - 0.05} visible={false}>
          <mesh geometry={kit.stem} material={kit.green} castShadow />
          {[
            [0.02, 0.55, 0.03, 0.5, 0.45],
            [0.02, 0.55, 0.03, Math.PI + 0.4, 0.4],
            [-0.015, 0.33, 0.015, -0.9, 0.35],
          ].map(([x, y, z, yaw, lift], i) => (
            <group key={i} position={[x, y, z]} rotation={[0, yaw, lift]}>
              <group
                ref={(g) => {
                  leaves.current[i] = g;
                }}
              >
                <mesh geometry={kit.leaf} material={kit.green} castShadow />
              </group>
            </group>
          ))}
        </group>
      </group>
    </Stand>
  );
};

export default Easter;
