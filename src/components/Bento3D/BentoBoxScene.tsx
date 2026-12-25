import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { useTheme, type Theme } from "../../contexts/ThemeContext";
import type { Holiday } from "../../holidays/registry";
import Daylight from "../Three/Daylight";
import Quiet from "../Three/Quiet";
import {
  block,
  brassMaterial,
  ceramicMaterial,
  disposeMaterial,
  linenMaterial,
  woodMaterial,
} from "../Three/materials";
import { bentoCells, GRID_COLS, GRID_ROWS, type BentoCell } from "./bentoData";
import { drawFace, fontsReady } from "./covers";

/**
 * A wooden box with a linen floor and six ceramic pieces. The lid is a
 * roll-top: slats slide back, turn down behind the pieces and tuck away under
 * the floor, so an open box takes no more room than a closed one.
 *
 * Nothing here loops. Frames are drawn only while something is moving.
 */

/* Dimensions, in world units. One grid cell = 1. */
const GAP = 0.08;
const INNER_W = GRID_COLS + (GRID_COLS - 1) * GAP;
const INNER_D = GRID_ROWS + (GRID_ROWS - 1) * GAP;
const ROOM = 0.05; // clearance between the pieces and the walls
const WALL = 0.17;
const HOUSING = 0.36; // the thick back wall the lid rolls into
const HX = INNER_W / 2 + ROOM;
const ZF = INNER_D / 2 + ROOM;
const ZB = -ZF;
export const BOX_TOP = 0.74;
/** The parts of the box that holidays drape things over. */
export const BOX = { HX, WALL, ZF, ZB, HOUSING };
/** Middle of the ledge behind the pieces: where holidays set things down. */
export const LEDGE = { y: BOX_TOP + 0.05, z: ZB - HOUSING / 2 };
const FLOOR = 0.16;
const PIECE_H = 0.5;
const REST_Y = FLOOR + PIECE_H / 2;

const SLATS = 26;
const SLAT_D = (ZF - ZB) / SLATS;
const LID_Y = BOX_TOP - 0.035;
const TRAVEL = ZF - ZB - SLAT_D * 0.8;

const OPEN_SECONDS = 1.7;
const FOV = 26;
const ELEVATION = (54 * Math.PI) / 180;

export const lidEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const place = (cell: BentoCell) => {
  const w = cell.colSpan + (cell.colSpan - 1) * GAP;
  const d = cell.rowSpan + (cell.rowSpan - 1) * GAP;
  return {
    w: w - 0.02,
    d: d - 0.02,
    x: -INNER_W / 2 + cell.col * (1 + GAP) + w / 2,
    z: -INNER_D / 2 + cell.row * (1 + GAP) + d / 2,
  };
};
const PLACES = bentoCells.map(place);

/** Where a slat is after sliding `s` past the front of the box. */
const TURN_R = 0.1;
const TURN_Z = ZB - 0.12;
const DROP = LID_Y - TURN_R - (0.08 + TURN_R);
const QUARTER = (TURN_R * Math.PI) / 2;
const slatPose = (z: number): { y: number; z: number; a: number } => {
  if (z >= TURN_Z) return { y: LID_Y, z, a: 0 };
  let s = TURN_Z - z;
  if (s < QUARTER) {
    const a = s / TURN_R;
    return { y: LID_Y - TURN_R + Math.cos(a) * TURN_R, z: TURN_Z - Math.sin(a) * TURN_R, a: -a };
  }
  s -= QUARTER;
  if (s < DROP) return { y: LID_Y - TURN_R - s, z: TURN_Z - TURN_R, a: -Math.PI / 2 };
  s -= DROP;
  if (s < QUARTER) {
    const a = s / TURN_R;
    return {
      y: 0.08 + TURN_R - Math.sin(a) * TURN_R,
      z: TURN_Z - Math.cos(a) * TURN_R,
      a: -Math.PI / 2 - a,
    };
  }
  return { y: 0.08, z: TURN_Z + (s - QUARTER), a: -Math.PI };
};

/** Same walnut in both themes, oiled a touch lighter for the dark page. */
const FINISH: Record<Theme, { wood: string; slat: string; linen: string }> = {
  dark: { wood: "#9a7350", slat: "#846142", linen: "#d5cdbf" },
  light: { wood: "#8f6846", slat: "#7b5638", linen: "#e4dccf" },
};

export interface PieceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BentoBoxSceneProps {
  open: boolean;
  /** Reduced motion: things are simply where they end up. */
  still: boolean;
  /** The piece under the pointer or keyboard focus, the one held down, and the one whose panel is open. */
  lifted: number | null;
  pressed: number | null;
  active: number | null;
  holiday: Holiday | null;
  /** Presses of the holiday's own button. */
  holidayPresses: number;
  /** Where each piece is on screen, so real buttons can sit over them. */
  onLayout: (rects: PieceRect[]) => void;
  onReady: () => void;
}

/* ------------------------------------------------------------------ */
/* A ceramic piece                                                     */
/* ------------------------------------------------------------------ */
const Piece = ({ index, portrait, fonts }: { index: number; portrait: boolean; fonts: number }) => {
  const cell = bentoCells[index];
  const { w, d } = PLACES[index];
  const { body, geometry } = useMemo(
    () => ({ body: ceramicMaterial(cell.glaze), geometry: block(w, PIECE_H, d, 0.075) }),
    [cell, w, d],
  );
  useEffect(() => () => (body.dispose(), geometry.dispose()), [body, geometry]);

  // On phones the box is turned, so its faces are drawn for the turned shape.
  const fw = (portrait ? d : w) - 0.15;
  const fd = (portrait ? w : d) - 0.15;
  const face = useMemo(() => {
    if (!fonts) return null; // reads `fonts` so a late font redraws the face
    const { colour, height } = drawFace(cell, fw, fd);
    const m = ceramicMaterial("#ffffff");
    m.map = new THREE.CanvasTexture(colour);
    m.map.colorSpace = THREE.SRGBColorSpace;
    m.map.anisotropy = 8;
    m.bumpMap = new THREE.CanvasTexture(height);
    m.bumpScale = 0.9;
    return m;
  }, [cell, fw, fd, fonts]);
  useEffect(() => () => void (face && disposeMaterial(face)), [face]);

  return (
    <>
      <mesh geometry={geometry} material={body} castShadow receiveShadow />
      {face && (
        <group rotation-y={portrait ? Math.PI / 2 : 0}>
          <mesh rotation-x={-Math.PI / 2} position-y={PIECE_H / 2 + 0.002} material={face} receiveShadow>
            <planeGeometry args={[fw, fd]} />
          </mesh>
        </group>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* The box                                                             */
/* ------------------------------------------------------------------ */
const Box = ({
  open,
  still,
  lifted,
  pressed,
  active,
  holiday,
  holidayPresses,
  onLayout,
  onReady,
}: BentoBoxSceneProps) => {
  const { theme } = useTheme();
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const portrait = size.width < 560;
  // 0: waiting for the display font, 1: gave up waiting, 2: it is here.
  const [fonts, setFonts] = useState(0);
  const [opened, setOpened] = useState(open && still);

  const rig = useRef<THREE.Group>(null);
  const slats = useRef<THREE.InstancedMesh>(null);
  const handle = useRef<THREE.Group>(null);
  const pieces = useRef<(THREE.Group | null)[]>([]);
  const motion = useRef({ t: open ? 1 : 0, drawn: -1, y: PLACES.map(() => REST_Y), v: PLACES.map(() => 0) });

  useEffect(() => {
    let live = true;
    const show = (stage: number) => {
      if (!live) return;
      setFonts((was) => Math.max(was, stage));
      onReady();
    };
    fontsReady().then(() => show(2));
    // On a slow connection, letter the pieces in a fallback and redraw later.
    const timer = window.setTimeout(show, 1500, 1);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [onReady]);

  const mat = useMemo(
    () => ({
      wood: woodMaterial("#fff"),
      slat: woodMaterial("#fff"),
      linen: linenMaterial("#fff"),
      brass: brassMaterial(),
    }),
    [],
  );
  const geo = useMemo(() => {
    const outerW = (HX + WALL) * 2;
    const depth = ZF - ZB;
    return {
      front: block(outerW, BOX_TOP, WALL, 0.045, "x", 0.32, 0.1),
      side: block(WALL, BOX_TOP - 0.004, depth + 0.1, 0.045, "z", 0.32, 0.37),
      back: block(outerW, BOX_TOP, 0.09, 0.04, "x", 0.32, 0.62),
      end: block(WALL, BOX_TOP - 0.004, HOUSING, 0.04, "z", 0.32, 0.2),
      cap: block(outerW, 0.09, HOUSING + 0.02, 0.04, "x", 0.32, 0.8),
      divider: block(HX * 2, FLOOR + PIECE_H - 0.06, 0.04, 0.01),
      base: block(outerW - 0.05, 0.03, depth + WALL + HOUSING - 0.05, 0.01),
      floor: block(HX * 2, 0.03, depth, 0.01, "x", 1.5),
      slat: block(HX * 2 - 0.02, 0.05, SLAT_D - 0.008, 0.018, "x", 0.32, 0.45),
    };
  }, []);
  useEffect(
    () => () => {
      Object.values(mat).forEach(disposeMaterial);
      Object.values(geo).forEach((g) => g.dispose());
    },
    [mat, geo],
  );

  useLayoutEffect(() => {
    const f = FINISH[theme];
    mat.wood.color.set(f.wood);
    mat.slat.color.set(f.slat);
    mat.linen.color.set(f.linen);
    // Neighbouring slats come from different parts of the board.
    const c = new THREE.Color();
    for (let i = 0; i < SLATS; i++) {
      slats.current?.setColorAt(i, c.setScalar(0.86 + ((i * 7) % 5) * 0.045));
    }
    if (slats.current?.instanceColor) slats.current.instanceColor.needsUpdate = true;
    invalidate();
  }, [theme, mat, invalidate]);

  useEffect(() => invalidate(), [open, lifted, pressed, active, invalidate]);

  /* Frame the box: aim and back off until it fills the canvas. */
  const headroom = holiday?.headroom ?? 0;
  useLayoutEffect(() => {
    if (!rig.current) return;
    rig.current.rotation.y = portrait ? -Math.PI / 2 : 0;
    rig.current.updateMatrixWorld(true);
    camera.fov = FOV;
    camera.aspect = size.width / Math.max(1, size.height);
    camera.updateProjectionMatrix();

    const x = HX + WALL;
    const zb = ZB - HOUSING;
    const zf = ZF + WALL;
    const top = BOX_TOP + 0.16;
    const corners = [
      [x, 0, zf], [-x, 0, zf], [x, 0, zb], [-x, 0, zb],
      [x, top, zf], [-x, top, zf], [x, top, zb], [-x, top, zb],
      // Room for the shadow to fade out before the canvas ends
      [0, 0, zf + 0.32],
      ...(headroom
        ? [
            [1.5, top + headroom, zb - 0.15],
            [-1.5, top + headroom, zb - 0.15],
          ]
        : []),
    ].map(([a, b, c]) => new THREE.Vector3(a, b, c).applyMatrix4(rig.current!.matrixWorld));

    const dir = new THREE.Vector3(0, Math.sin(ELEVATION), Math.cos(ELEVATION));
    const target = new THREE.Vector3(0, 0.3, 0);
    const p = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    let dist = 12;
    const half = Math.tan((FOV * Math.PI) / 360);
    for (let k = 0; k < 10; k++) {
      camera.position.copy(target).addScaledVector(dir, dist);
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const c of corners) {
        p.copy(c).project(camera);
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        y0 = Math.min(y0, p.y);
        y1 = Math.max(y1, p.y);
      }
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      target.addScaledVector(right, ((x0 + x1) / 2) * dist * half * camera.aspect);
      target.addScaledVector(up, ((y0 + y1) / 2) * dist * half);
      dist *= Math.max((x1 - x0) / 2 / 0.95, (y1 - y0) / 2 / 0.93);
    }
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);

    onLayout(
      PLACES.map((g) => {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            p.set(g.x + (sx * g.w) / 2, FLOOR + PIECE_H + 0.12, g.z + (sz * g.d) / 2);
            p.applyMatrix4(rig.current!.matrixWorld).project(camera);
            const px = ((p.x + 1) / 2) * size.width;
            const py = ((1 - p.y) / 2) * size.height;
            x0 = Math.min(x0, px);
            x1 = Math.max(x1, px);
            y0 = Math.min(y0, py);
            y1 = Math.max(y1, py);
          }
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      }),
    );
    invalidate();
  }, [camera, size, portrait, headroom, onLayout, invalidate]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    const m = motion.current;
    // The first frame after a rest reports the whole rest as its delta.
    const dt = Math.min(delta, 1 / 30);
    let moving = false;

    /* Lid */
    if (open && m.t < 1) {
      m.t = still ? 1 : Math.min(1, m.t + dt / OPEN_SECONDS);
      moving = true;
    }
    if (m.t >= 1 && !opened) setOpened(true);
    const slid = lidEase(m.t) * TRAVEL;
    if (m.drawn !== m.t && slats.current) {
      m.drawn = m.t;
      for (let i = 0; i < SLATS; i++) {
        const p = slatPose(ZF - (i + 0.5) * SLAT_D - slid);
        dummy.position.set(0, p.y, p.z);
        dummy.rotation.x = p.a;
        dummy.updateMatrix();
        slats.current.setMatrixAt(i, dummy.matrix);
      }
      slats.current.instanceMatrix.needsUpdate = true;
      slats.current.computeBoundingSphere();
      handle.current?.position.set(0, LID_Y + 0.055, ZF - SLAT_D / 2 - slid);
    }

    /* Pieces: up once the lid has cleared them, higher when pointed at, down
       when pressed. A lightly damped spring gives them weight. */
    const edge = ZF - slid;
    PLACES.forEach((g, i) => {
      const clear = m.t >= 1 || edge < g.z - g.d / 2;
      let to = REST_Y;
      if (clear && open) {
        to += 0.1;
        if (pressed === i) to -= 0.075;
        else if (active === i) to += 0.16;
        else if (lifted === i) to += 0.09;
      }
      if (still) {
        m.y[i] = to;
        m.v[i] = 0;
      } else {
        for (let k = 0; k < 4; k++) {
          const h = dt / 4;
          m.v[i] += (320 * (to - m.y[i]) - 24 * m.v[i]) * h;
          m.y[i] += m.v[i] * h;
        }
        if (Math.abs(to - m.y[i]) > 0.0004 || Math.abs(m.v[i]) > 0.002) moving = true;
        else {
          m.y[i] = to;
          m.v[i] = 0;
        }
      }
      pieces.current[i]?.position.setY(m.y[i]);
    });

    if (moving) invalidate();
  });

  const side = HX + WALL / 2;
  return (
    <group ref={rig}>
      <mesh geometry={geo.front} material={mat.wood} position={[0, BOX_TOP / 2, ZF + WALL / 2]} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geo.side} material={mat.wood} position={[s * side, BOX_TOP / 2, 0]} castShadow receiveShadow />
          <mesh geometry={geo.end} material={mat.wood} position={[s * side, BOX_TOP / 2, LEDGE.z]} castShadow receiveShadow />
        </group>
      ))}
      <mesh geometry={geo.back} material={mat.wood} position={[0, BOX_TOP / 2, ZB - HOUSING + 0.045]} castShadow receiveShadow />
      <mesh geometry={geo.cap} material={mat.wood} position={[0, BOX_TOP + 0.005, LEDGE.z]} castShadow receiveShadow />
      <mesh geometry={geo.divider} material={mat.wood} position={[0, (FLOOR + PIECE_H) / 2, ZB - 0.005]} receiveShadow />
      <mesh geometry={geo.base} material={mat.wood} position={[0, 0.015, (WALL - HOUSING) / 2]} />
      <mesh geometry={geo.floor} material={mat.linen} position={[0, FLOOR - 0.015, 0]} receiveShadow />

      <instancedMesh ref={slats} args={[geo.slat, mat.slat, SLATS]} castShadow receiveShadow />
      {/* Brass pull, on the front slat */}
      <group ref={handle} position={[0, LID_Y + 0.055, ZF - SLAT_D / 2]}>
        <mesh material={mat.brass} rotation-z={Math.PI / 2} castShadow>
          <capsuleGeometry args={[0.024, 0.62, 6, 16]} />
        </mesh>
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} material={mat.brass} position={[x, -0.025, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.05, 12]} />
          </mesh>
        ))}
      </group>

      {PLACES.map((g, i) => (
        <group
          key={bentoCells[i].id}
          ref={(el) => {
            pieces.current[i] = el;
          }}
          position={[g.x, REST_Y, g.z]}
        >
          <Piece index={i} portrait={portrait} fonts={fonts} />
        </group>
      ))}

      {holiday && (
        <Quiet>
          <Suspense fallback={null}>
            <holiday.Scene open={opened} lid={motion} still={still} portrait={portrait} presses={holidayPresses} />
          </Suspense>
        </Quiet>
      )}
    </group>
  );
};

const BentoBoxScene = (props: BentoBoxSceneProps) => {
  const { theme } = useTheme();
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 1, far: 60, position: [0, 9, 7] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      aria-hidden="true"
    >
      <Daylight theme={theme} level={props.holiday?.daylight} />
      <Box {...props} />
      <ContactShadows
        position={[0, -0.01, 0]}
        opacity={theme === "light" ? 0.5 : 0.8}
        scale={11}
        blur={2.2}
        far={1.6}
        resolution={256}
        color={theme === "light" ? "#4a341c" : "#000000"}
      />
    </Canvas>
  );
};

export default BentoBoxScene;
