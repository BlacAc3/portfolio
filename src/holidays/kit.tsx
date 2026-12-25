import { useEffect, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { LEDGE } from "../components/Bento3D/BentoBoxScene";
import { ceramicMaterial, disposeMaterial } from "../components/Three/materials";

/** Things the holiday scenes share: where to stand, and how to clean up. */

/** A spot on the ledge behind the pieces, turned to face the visitor. */
export const Stand = ({ x = 0, z = 0, portrait, children }: { x?: number; z?: number; portrait: boolean; children: ReactNode }) => (
  <group position={[x, LEDGE.y, LEDGE.z + z]} rotation-y={portrait ? Math.PI / 2 : 0}>
    {children}
  </group>
);

type Disposable = THREE.Material | THREE.BufferGeometry | THREE.Texture;

/** Builds geometries and materials once and frees them with the scene. */
export const useKit = <T extends Record<string, Disposable>>(make: () => T): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const kit = useMemo(make, []);
  useEffect(
    () => () =>
      Object.values(kit).forEach((x) =>
        x instanceof THREE.MeshStandardMaterial ? disposeMaterial(x) : x.dispose(),
      ),
    [kit],
  );
  return kit;
};

export const canvasTexture = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Ceramic with a picture fired onto it. */
export const printed = (map: THREE.Texture) => {
  const m = ceramicMaterial("#ffffff");
  m.map = map;
  return m;
};

/** Pointer cursor over things that can be pressed. */
export const hand = {
  onPointerOver: () => void (document.body.style.cursor = "pointer"),
  onPointerOut: () => void (document.body.style.cursor = ""),
};
export const useHandReset = () => useEffect(() => () => void (document.body.style.cursor = ""), []);
