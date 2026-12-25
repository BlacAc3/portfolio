import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { random } from "../lib/random";
import { seg, smooth, usePress, useSprings } from "../components/Shelf/motion";
import { block, ceramicMaterial } from "../components/Three/materials";
import { Stand, canvasTexture, hand, printed, useHandReset, useKit } from "./kit";
import type { HolidaySceneProps } from "./registry";

/** New Year's Day: four ceramic tiles turn over from the old year to the new. */

const W = 0.52;
const H = 0.72;
const PAPER = 90;
const now = new Date();
/** Previewed in December, it still counts down to the year ahead. */
const NEXT = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);

const digit = (n: string, ink: string) =>
  printed(
    canvasTexture(260, 360, (c) => {
      c.fillStyle = "#efe4d1";
      c.fillRect(0, 0, 260, 360);
      c.fillStyle = ink;
      c.font = '800 300px "Bricolage Grotesque Variable", "Bricolage Grotesque", sans-serif';
      c.textAlign = "center";
      const m = c.measureText(n);
      c.fillText(n, 130, 180 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }),
  );

const Tile = ({ i, face, portrait, onPress }: { i: number; face: (g: THREE.Group | null) => void; portrait: boolean; onPress: () => void }) => {
  const kit = useKit(() => ({
    body: ceramicMaterial("#efe4d1"),
    old: digit(String(NEXT - 1)[i], "#4d3b2e"),
    next: digit(String(NEXT)[i], "#a3271b"),
    block: block(W, H, 0.12, 0.045),
  }));
  return (
    <Stand x={(i - 1.5) * (portrait ? 0.68 : 0.62)} portrait={portrait}>
      <group rotation-x={-0.28} onClick={onPress} {...hand}>
        <group ref={face} position-y={H / 2 + 0.06}>
          <mesh geometry={kit.block} material={kit.body} castShadow receiveShadow />
          <mesh material={kit.old} position-z={0.0615}>
            <planeGeometry args={[W - 0.1, H - 0.1]} />
          </mesh>
          {/* Turning end over end brings this one up the right way round */}
          <mesh material={kit.next} position-z={-0.0615} rotation-x={Math.PI}>
            <planeGeometry args={[W - 0.1, H - 0.1]} />
          </mesh>
        </group>
      </group>
    </Stand>
  );
};

/** One small burst of brass, red and cream paper. */
const Burst = ({ go, portrait }: { go: { t: number }; portrait: boolean }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const kit = useKit(() => ({
    paper: new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.6, side: THREE.DoubleSide }),
    shape: new THREE.PlaneGeometry(0.075, 0.045),
  }));
  const bits = useMemo(() => {
    const rnd = random(21);
    return Array.from({ length: PAPER }, () => {
      const a = rnd() * Math.PI * 2;
      const out = 0.4 + rnd() * 1.1;
      return {
        x: (rnd() - 0.5) * 1.6,
        y: 0.1 + rnd() * 0.5,
        v: [Math.cos(a) * out, 2.3 + rnd() * 1.7, Math.sin(a) * out * 0.7 + 0.5],
        spin: [rnd() * 9, rnd() * 9, rnd() * 9],
      };
    });
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const c = new THREE.Color();
    bits.forEach((_, i) => mesh.current?.setColorAt(i, c.set(["#d9a94f", "#a3271b", "#f1e6d2"][i % 3])));
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [bits]);
  useFrame((_, delta) => {
    const m = mesh.current;
    if (!m) return;
    const flying = go.t >= 0 && go.t < 2.6;
    m.visible = flying;
    if (!flying) return;
    go.t += Math.min(delta, 1 / 30);
    const t = go.t;
    bits.forEach((b, i) => {
      // Paper: thrown hard, then held up by the air.
      const drag = (1 - Math.exp(-2.2 * t)) / 2.2;
      o.position.set(b.x + b.v[0] * drag, b.y + b.v[1] * drag * 1.25 - 0.55 * t * t * 0.7, b.v[2] * drag);
      o.rotation.set(b.spin[0] * t, b.spin[1] * t, b.spin[2] * t);
      o.scale.setScalar(smooth(seg(t, 0, 0.15)) * (1 - smooth(seg(t, 1.7, 2.6))));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    invalidate();
  });
  return (
    <Stand portrait={portrait}>
      <instancedMesh ref={mesh} args={[kit.shape, kit.paper, PAPER]} visible={false} frustumCulled={false} />
    </Stand>
  );
};

const NewYear = ({ open, still, portrait, presses }: HolidaySceneProps) => {
  const invalidate = useThree((s) => s.invalidate);
  const tiles = useRef<(THREE.Group | null)[]>([]);
  const go = useRef({ t: -1 });
  useHandReset();
  const springs = useSprings(1, { k: 22, c: 9, still }, ([s]) => {
    tiles.current.forEach((g, i) => {
      if (!g) return;
      const t = smooth(seg(s.x, i * 0.14, i * 0.14 + 0.5));
      g.rotation.x = -t * Math.PI;
      g.position.y = H / 2 + 0.06 + Math.sin(t * Math.PI) * 0.22;
    });
    if (go.current.t === -1 && s.x > 0.93 && !still) go.current.t = 0;
  });
  const replay = () => {
    const s = springs.current[0];
    if (still || s.x < 0.98) return;
    s.x = 0;
    s.v = 0;
    go.current.t = -1;
    invalidate();
  };
  usePress(presses, replay);
  useEffect(() => {
    if (open) springs.current[0].to = 1;
    invalidate();
  }, [open, springs, invalidate]);

  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <Tile
          key={i}
          i={i}
          portrait={portrait}
          onPress={replay}
          face={(g) => {
            tiles.current[i] = g;
          }}
        />
      ))}
      <Burst go={go.current} portrait={portrait} />
    </>
  );
};

export default NewYear;
