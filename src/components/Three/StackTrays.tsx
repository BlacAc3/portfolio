import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "../../contexts/ThemeContext";
import { useSprings } from "../Shelf/motion";
import Daylight from "./Daylight";
import { block, ceramicMaterial, disposeMaterial, linenMaterial, woodMaterial } from "./materials";

/**
 * Four wooden trays, one per layer of the stack. The view is flat (no
 * perspective) and the trays are spaced to match the list beside them, so
 * each one sits exactly on its own row of the page.
 */

const TILT = (30 * Math.PI) / 180;
const W = 3.1;
const D = 1.75;

const Trays = ({ active, still, row }: { active: number; still: boolean; row: number }) => {
  const { theme } = useTheme();
  const camera = useThree((s) => s.camera) as THREE.OrthographicCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const refs = useRef<(THREE.Group | null)[]>([]);

  // As wide as the canvas allows, but never taller than a row.
  const zoom = Math.min(size.width / (W + 0.55), row / 1.2);
  const step = row / (zoom * Math.cos(TILT));

  useEffect(() => {
    camera.zoom = zoom;
    camera.near = -50;
    camera.far = 50;
    camera.position.set(0, Math.sin(TILT) * 10, Math.cos(TILT) * 10);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, zoom, size, invalidate]);

  const kit = useMemo(
    () => ({
      wood: woodMaterial("#8b6243"),
      linen: linenMaterial("#ddd3c2"),
      cream: ceramicMaterial("#eadfcd"),
      ochre: ceramicMaterial("#d0a05c"),
      red: ceramicMaterial("#8e2f22"),
      floor: block(W, 0.08, D, 0.03, "x", 0.28),
      long: block(W, 0.24, 0.09, 0.03, "x", 0.28, 0.3),
      short: block(0.09, 0.24, D, 0.03, "z", 0.28, 0.6),
      cloth: block(W - 0.16, 0.02, D - 0.16, 0.005, "x", 1.4),
      wide: block(1.45, 0.12, 0.42, 0.04),
      small: block(0.86, 0.12, 0.42, 0.04),
      tall: block(0.86, 0.12, 0.72, 0.04),
      big: block(1.45, 0.12, 0.72, 0.04),
      job: block(0.46, 0.13, 0.32, 0.04),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(kit).forEach((x) => (x instanceof THREE.Material ? disposeMaterial(x as THREE.MeshStandardMaterial) : x.dispose())),
    [kit],
  );
  useEffect(() => invalidate(), [theme, invalidate]);

  const springs = useSprings(4, { k: 210, c: 21, still }, (s) =>
    refs.current.forEach((g, i) => g?.position.set(s[i].x * 0.22, (1.5 - i) * step + s[i].x * 0.1, 0)),
  );
  useEffect(() => {
    springs.current.forEach((s, i) => (s.to = i === active ? 1 : 0));
    invalidate();
  }, [active, springs, invalidate]);

  const inside = [
    // Interface: blocks of a page
    <group key="ui">
      <mesh geometry={kit.wide} material={kit.ochre} position={[-0.5, 0.06, -0.42]} castShadow />
      <mesh geometry={kit.small} material={kit.cream} position={[0.78, 0.06, -0.42]} castShadow />
      <mesh geometry={kit.tall} material={kit.cream} position={[-0.8, 0.06, 0.26]} castShadow />
      <mesh geometry={kit.big} material={kit.cream} position={[0.48, 0.06, 0.26]} castShadow />
    </group>,
    // API: a row of endpoints
    <group key="api">
      {[-1.05, -0.35, 0.35, 1.05].map((x, i) => (
        <mesh key={x} material={i === 1 ? kit.ochre : kit.cream} position={[x, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.18, 48]} />
        </mesh>
      ))}
    </group>,
    // Queue: jobs waiting in lanes, one on its way
    <group key="queue">
      {[-0.48, 0, 0.48].map((z, lane) =>
        Array.from({ length: 5 - lane }, (_, k) => (
          <mesh
            key={`${lane}${k}`}
            geometry={kit.job}
            material={k === 4 - lane ? kit.red : kit.cream}
            position={[-1.16 + k * 0.56, 0.07, z]}
            castShadow
          />
        )),
      )}
    </group>,
    // Data: the classic drum
    <group key="data">
      {[0, 1, 2].map((k) => (
        <mesh key={k} material={k === 2 ? kit.ochre : kit.cream} position={[0, 0.08 + k * 0.17, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.14, 64]} />
        </mesh>
      ))}
    </group>,
  ];

  return (
    <>
      <Daylight theme={theme} reach={Math.max(4, step * 2.4)} />
      {inside.map((things, i) => (
        <group
          key={i}
          ref={(g) => {
            refs.current[i] = g;
          }}
        >
          <group position-y={-0.12}>
            <mesh geometry={kit.floor} material={kit.wood} castShadow receiveShadow />
            <mesh geometry={kit.cloth} material={kit.linen} position-y={0.045} receiveShadow />
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh geometry={kit.long} material={kit.wood} position={[0, 0.08, (s * (D - 0.09)) / 2]} castShadow receiveShadow />
                <mesh geometry={kit.short} material={kit.wood} position={[(s * (W - 0.09)) / 2, 0.08, 0]} castShadow receiveShadow />
              </group>
            ))}
            <group position-y={0.055} scale={0.92}>
              {things}
            </group>
          </group>
        </group>
      ))}
    </>
  );
};

const StackTrays = (props: { active: number; still: boolean; row: number }) => (
  <Canvas
    orthographic
    frameloop="demand"
    shadows="percentage"
    dpr={[1, 2]}
    gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
    style={{ pointerEvents: "none" }}
    aria-hidden="true"
  >
    <Trays {...props} />
  </Canvas>
);

export default StackTrays;
