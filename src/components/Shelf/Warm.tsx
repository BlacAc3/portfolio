import { useEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Gets an object ready for its first showing while nobody is looking: shaders
 * compiled, shapes and textures on the graphics card. Without this the page
 * stalls for a moment when the object first slides into view.
 */
const Warm = ({ children, onReady }: { children: ReactNode; onReady?: () => void }) => {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, scene } = useThree();
  const done = useRef(onReady);
  useEffect(() => {
    done.current = onReady;
  });
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    let live = true;
    const upload = () => {
      if (!live) return;
      // One tiny drawing nobody sees, with everything in it switched on.
      const hidden: THREE.Object3D[] = [];
      const culled: THREE.Object3D[] = [];
      g.traverse((o) => {
        if (!o.visible) hidden.push(o);
        if (o.frustumCulled) culled.push(o);
        o.visible = true;
        o.frustumCulled = false;
      });
      for (let p = g.parent; p; p = p.parent)
        if (!p.visible) {
          hidden.push(p);
          p.visible = true;
        }
      const target = new THREE.WebGLRenderTarget(4, 4);
      const before = gl.getRenderTarget();
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(before);
      target.dispose();
      hidden.forEach((o) => (o.visible = false));
      culled.forEach((o) => (o.frustumCulled = true));
      done.current?.();
    };
    gl.compileAsync(g, camera, scene).then(upload, upload);
    return () => {
      live = false;
    };
  }, [gl, camera, scene]);
  return <group ref={group}>{children}</group>;
};

export default Warm;
