import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "../../contexts/ThemeContext";
import Daylight from "../Three/Daylight";
import Quiet from "../Three/Quiet";
import { block, brassMaterial, disposeMaterial, woodMaterial } from "../Three/materials";
import { CHAPTERS } from "./chapters";
import { lerp, shelf } from "./motion";
import Wall from "./Wall";
import Warm from "./Warm";
import { shelfLoad } from "./loading";
import {
  Bench,
  CarStops,
  Computers,
  Gym,
  Languages,
  Learning,
  STEP,
  SHELF_DEPTH,
  type StopProps,
} from "./stops";

/**
 * One long shelf, eight stops. The camera only ever slides along it: it never
 * tilts or turns, and it keeps the shelf's front edge at one height on the
 * screen, so the shelf reads as a line of the page's own layout. Objects do
 * the turning. Frames are drawn on scroll and while something moves.
 */

const FOV = 24;
const PITCH = (11 * Math.PI) / 180;
const PLANK = 0.42;

/** Room the opening and each stop need: width and height above the shelf, in metres. */
const ROOM: [w: number, h: number][] = [
  [4.7, 1.6],
  [5.7, 2.6],
  [6.5, 3.6],
  [5.6, 1.9],
  [5, 3.1],
  [6, 3.5],
  [5.6, 3.6],
  [6.2, 1.9],
  [4.6, 3.6],
];

export interface ShelfSceneProps {
  /** How often each stop has been pressed. */
  presses: number[];
  onPress: (stop: number) => void;
  /** Stops close enough to need their objects. */
  near: number;
  still: boolean;
  tree: boolean;
  /** How high the opening and each stop may reach, in pixels from the top. */
  roofs: number[];
  /** Pixels to keep clear at the bottom of the canvas. */
  bottom: number;
  onReady: () => void;
}

const Rig = ({ roofs, bottom }: Pick<ShelfSceneProps, "roofs" | "bottom">) => {
  const { theme } = useTheme();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const sun = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Group>(null);

  /** For each stop, how far back the camera stands so everything fits. */
  const fit = useMemo(() => {
    const tan = Math.tan((FOV * Math.PI) / 360);
    const aspect = size.width / Math.max(1, size.height);
    const edge = -1 + (2 * bottom) / size.height;
    const cos = Math.cos(PITCH);
    const sin = Math.sin(PITCH);
    // Depth and height of a point, seen from a camera whose shelf edge is
    // `d` away and sits at `edge` on the screen.
    const see = (d: number, y: number, z: number) => {
      const dy = y + PLANK;
      const dz = z - SHELF_DEPTH / 2;
      const depth = d - dz * cos - dy * sin;
      const v = edge * d * tan + dy * cos - dz * sin;
      return [depth, v / (depth * tan)];
    };
    const dist = ROOM.map(([w, h], i) => {
      const roof = 1 - (2 * roofs[i]) / size.height;
      let lo = 4;
      let hi = 80;
      for (let k = 0; k < 24; k++) {
        const d = (lo + hi) / 2;
        const fits = [-1.2, 1.2].every((z) => {
          const [depth, y] = see(d, h, z);
          const [low] = see(d, 0, z);
          return depth > 1 && low > 1 && y <= roof && w / 2 / (Math.min(depth, low) * tan * aspect) <= 0.94;
        });
        if (fits) hi = d;
        else lo = d;
      }
      return hi;
    });
    return { tan, edge, cos, sin, dist };
  }, [size, roofs, bottom]);

  useEffect(() => {
    camera.fov = FOV;
    camera.near = 1;
    camera.far = 120;
    camera.rotation.set(-PITCH, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, fit, theme, invalidate]);

  useFrame(() => {
    const at = shelf.u + 1;
    const i = Math.min(ROOM.length - 1, Math.floor(at));
    const d = lerp(fit.dist[i], fit.dist[Math.min(ROOM.length - 1, i + 1)], at - i) * (1 + 0.05 * Math.sin((at - i) * Math.PI));
    const x = shelf.u * STEP;
    // From the shelf edge, back along the view and down to put it at `edge`.
    const drop = fit.edge * d * fit.tan;
    camera.position.set(
      x,
      -PLANK + d * fit.sin - drop * fit.cos,
      SHELF_DEPTH / 2 + d * fit.cos + drop * fit.sin,
    );
    sun.current?.position.setX(x);
    shadow.current?.position.setX(x);
  }, -1);

  return (
    <>
      <Daylight theme={theme} reach={7.5} front={1.1} from={[-5.2, 5, 6]} sun={sun} />
      <group ref={shadow}>
        <ContactShadows
          position={[0, 0.006, 0]}
          scale={[9, SHELF_DEPTH - 0.1]}
          opacity={0.55}
          blur={1.8}
          far={1.4}
          resolution={256}
          color="#1c0f05"
        />
      </group>
    </>
  );
};

const Plank = () => {
  const { theme } = useTheme();
  const { wood, brass } = useMemo(() => ({ wood: woodMaterial("#fff"), brass: brassMaterial() }), []);
  const length = STEP * (CHAPTERS.length - 1) + 70;
  const board = useMemo(() => block(length, PLANK, SHELF_DEPTH, 0.05, "x", 0.13), [length]);
  useEffect(() => void wood.color.set(theme === "light" ? "#a47c58" : "#9a7350"), [wood, theme]);
  useEffect(
    () => () => {
      disposeMaterial(wood);
      brass.dispose();
      board.dispose();
    },
    [wood, brass, board],
  );
  return (
    <group position={[(STEP * (CHAPTERS.length - 1)) / 2, -PLANK / 2, 0]}>
      <mesh geometry={board} material={wood} receiveShadow />
      {/* A brass line let into the front edge */}
      <mesh material={brass} position={[0, 0.03, SHELF_DEPTH / 2]}>
        <boxGeometry args={[length, 0.025, 0.012]} />
      </mesh>
    </group>
  );
};

/** Redraws when the page scrolls the shelf along. */
const Follow = () => {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const on = () => invalidate();
    window.addEventListener("shelf:move", on);
    return () => window.removeEventListener("shelf:move", on);
  }, [invalidate]);
  return null;
};

const STOPS = [null, null, null, Bench, Computers, Learning, Languages, Gym];

const ShelfScene = ({ presses, onPress, near, still, tree, roofs, bottom, onReady }: ShelfSceneProps) => {
  /** Stops prepared so far. They are made one after the other, once the car is in. */
  const [warm, setWarm] = useState(2);
  const next = useCallback(() => window.setTimeout(() => setWarm((n) => n + 1), 120), []);
  const ready = useCallback(() => {
    next();
    shelfLoad.ready = true;
    onReady();
  }, [onReady, next]);

  const props = (i: number): StopProps => ({ stop: i, presses: presses[i], still, onPress });
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      // A thumb on the shelf still scrolls the page.
      style={{ touchAction: "pan-y" }}
      aria-hidden="true"
    >
      <Follow />
      <Rig roofs={roofs} bottom={bottom} />
      <Wall />
      <Plank />
      <group visible={near <= 3}>
        <Quiet onFail={ready}>
          <Suspense fallback={null}>
            <CarStops tree={tree} presses={presses} still={still} onPress={onPress} onReady={ready} />
          </Suspense>
        </Quiet>
      </group>
      {STOPS.map(
        (Stop, i) =>
          Stop &&
          (i <= warm || Math.abs(near - i) <= 1) && (
            <group key={CHAPTERS[i].id} position-x={i * STEP} visible={Math.abs(near - i) <= 1}>
              <Quiet>
                <Suspense fallback={null}>
                  <Warm onReady={next}>
                    <Stop {...props(i)} />
                  </Warm>
                </Suspense>
              </Quiet>
            </group>
          ),
      )}
    </Canvas>
  );
};

shelfLoad.chunk = true;
const manager = THREE.DefaultLoadingManager;
const before = manager.onProgress;
manager.onProgress = (url, loaded, total) => {
  before?.(url, loaded, total);
  shelfLoad.done = Math.max(shelfLoad.done, loaded / total);
};

export default ShelfScene;
