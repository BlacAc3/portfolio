import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "../../contexts/ThemeContext";
import { shelf } from "./motion";
import { SHELF_DEPTH, STEP } from "./stops";

const W = 26;
const H = 14;

/**
 * The wall behind the shelf. Only the daylight on it is drawn: two panes of a
 * window, with the shadows of the objects cut out. Everything else is the
 * page itself, so the big words can be real text on the wall. By night the
 * light is painted; by day the shade around it is, so dark letters never
 * fade. The light
 * leans and drifts from the first stop to the last, like a day going by.
 */
const Wall = () => {
  const { theme } = useTheme();
  const invalidate = useThree((s) => s.invalidate);
  const wall = useRef<THREE.Mesh>(null);
  const day = useMemo(() => ({ value: 0 }), []);
  /** 1 paints the shade instead of the light. */
  const shade = useMemo(() => ({ value: 0 }), []);
  const material = useMemo(() => {
    const m = new THREE.ShadowMaterial({ transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDay = day;
      s.uniforms.uShade = shade;
      s.vertexShader = s.vertexShader
        .replace("void main() {", "varying vec2 vWall;\nvoid main() {\nvWall = position.xy;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "void main() {",
          /* glsl */ `
          varying vec2 vWall;
          uniform float uDay;
          uniform float uShade;
          float pane(vec2 p, vec2 c, vec2 half_, float soft) {
            vec2 d = abs(p - c) - half_;
            return (1.0 - smoothstep(-soft, soft, d.x)) * (1.0 - smoothstep(-soft, soft, d.y));
          }
          void main() {`,
        )
        .replace(
          /gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/,
          /* glsl */ `
          vec2 p = vWall + vec2(0.0, 3.9);
          // Light from a window high on the left lands leaning.
          p.x -= mix(-0.6, 1.6, uDay);
          p.y += p.x * mix(0.34, 0.12, uDay) - 0.6;
          float soft = mix(0.05, 0.22, smoothstep(-3.0, 5.0, p.x));
          float light = pane(p, vec2(-0.35, 0.5), vec2(1.75, 3.0), soft) + pane(p, vec2(3.45, 0.5), vec2(1.75, 3.0), soft);
          light *= getShadowMask();
          gl_FragColor = vec4( color, opacity * mix( light, 1.0 - light, uShade ) );`,
        );
    };
    return m;
  }, [day, shade]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    const light = theme === "light";
    material.color.set(light ? "#6b4d2c" : "#ffe3b8");
    material.opacity = light ? 0.14 : 0.13;
    shade.value = light ? 1 : 0;
    invalidate();
  }, [material, shade, theme, invalidate]);

  useFrame(() => {
    wall.current?.position.setX(shelf.u * STEP);
    day.value = (shelf.u + 1) / 8;
  });

  return (
    <mesh ref={wall} material={material} position={[0, H / 2 - 0.1, -SHELF_DEPTH / 2 - 0.25]} receiveShadow renderOrder={-1}>
      <planeGeometry args={[W, H]} />
    </mesh>
  );
};

export default Wall;
