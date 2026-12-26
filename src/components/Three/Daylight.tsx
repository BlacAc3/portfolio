import { useMemo, type Ref } from "react";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { Theme } from "../../contexts/ThemeContext";

/**
 * The one light on the site: daylight from a window on the left, with a soft
 * room around it. `reach` is how far from the middle shadows still fall.
 * `sun` can be moved along to follow a camera.
 */
const Daylight = ({
  theme,
  reach = 4,
  front = 0,
  level = 1,
  from = [-4.5, 8, 3.5],
  sun,
}: {
  theme: Theme;
  reach?: number;
  front?: number;
  /** Turned down when a scene brings its own light. */
  level?: number;
  /** Where the window is. Lower throws longer shadows. */
  from?: [number, number, number];
  sun?: Ref<THREE.Group>;
}) => {
  const light = theme === "light";
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <ambientLight intensity={(light ? 0.55 : 0.35) * level} />
      <group ref={sun}>
        <primitive object={target} />
        <directionalLight
          target={target}
          position={from}
          intensity={(light ? 2.3 : 1.9) * level}
          color={light ? "#fffaf2" : "#fff0dc"}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={5}
        >
          <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.5, 24]} />
        </directionalLight>
        {/* Bounce off the room, for things that stand up and face you */}
        {front > 0 && <directionalLight target={target} position={[1.5, 2.5, 9]} intensity={front} color="#fff3e2" />}
      </group>
      <Environment resolution={64} frames={1} environmentIntensity={level}>
        <color attach="background" args={["#35312c"]} />
        <Lightformer form="rect" intensity={2.4} color="#fffaf2" position={[-6, 4, 2]} rotation-y={Math.PI / 2} scale={[7, 5, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#fff6ea" position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} />
      </Environment>
    </>
  );
};

export default Daylight;
