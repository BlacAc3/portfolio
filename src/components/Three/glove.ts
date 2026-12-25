import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { GLOVE_MODEL, ROSSO } from "../Shelf/chapters";
import { paintMaterial } from "./materials";

/**
 * A red boxing glove in matte leather, `length` long. The cuff sits at the
 * origin and the knuckles point along +x, back of the hand up.
 */
export const useGlove = (length: number) => {
  const { scene } = useGLTF(GLOVE_MODEL, false);
  return useMemo(() => {
    const root = scene.clone(true);
    const paint = paintMaterial(ROSSO);
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const from = o.material as THREE.MeshStandardMaterial;
      // Keep the painted-on details, lose the gloss.
      const m = from.map ? from.clone() : paint;
      m.roughness = 0.68;
      m.metalness = 0;
      if (from.map) m.color.multiplyScalar(0.8);
      o.material = m;
      o.castShadow = true;
    });
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    root.position.set(-box.min.x, -c.y, -c.z);
    return { root, scale: length / size.x };
  }, [scene, length]);
};
