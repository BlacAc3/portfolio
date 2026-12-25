import * as THREE from "three";
import { linenMaterial, woodMaterial } from "../components/Three/materials";
import { useKit } from "./kit";

/** Christmas on the About shelf: the red car is bringing home a tree. */

const LAYERS: [x: number, r: number, h: number][] = [
  [-0.42, 0.33, 0.62],
  [-0.05, 0.28, 0.56],
  [0.28, 0.22, 0.5],
  [0.58, 0.15, 0.44],
];

/** A ragged cone of branches, pointing along +x. */
const branches = (r: number, h: number) => {
  const g = new THREE.ConeGeometry(r, h, 26, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.16 * Math.sign(Math.sin(a * 13)) * (0.5 - p.getY(i) / h);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.rotateZ(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
};

const RoofTree = () => {
  const kit = useKit(() => ({
    green: new THREE.MeshStandardMaterial({ color: "#2f5a37", roughness: 0.95, flatShading: true }),
    trunk: woodMaterial("#7b5638"),
    ribbon: linenMaterial("#d8ccb8"),
    a: branches(LAYERS[0][1], LAYERS[0][2]),
    b: branches(LAYERS[1][1], LAYERS[1][2]),
    c: branches(LAYERS[2][1], LAYERS[2][2]),
    d: branches(LAYERS[3][1], LAYERS[3][2]),
  }));
  const cones = [kit.a, kit.b, kit.c, kit.d];
  return (
    <group rotation-y={Math.PI}>
      <mesh material={kit.trunk} position-x={-0.84} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.05, 0.055, 0.34, 16]} />
      </mesh>
      {LAYERS.map(([x], i) => (
        <mesh key={x} geometry={cones[i]} material={kit.green} position-x={x} castShadow receiveShadow />
      ))}
      {[-0.42, 0.22].map((x, i) => (
        <mesh key={x} material={kit.ribbon} position-x={x} rotation-y={Math.PI / 2} castShadow>
          <torusGeometry args={[i ? 0.2 : 0.3, 0.018, 8, 40]} />
        </mesh>
      ))}
    </group>
  );
};

export default RoofTree;
