import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "../../contexts/ThemeContext";
import Quiet from "../Three/Quiet";
import { useGlove } from "../Three/glove";
import {
  block,
  brassMaterial,
  ceramicMaterial,
  disposeMaterial,
  linenMaterial,
  paintMaterial,
  woodMaterial,
} from "../Three/materials";
import { Car, type CarControl } from "./Car";
import { BIKE_MODEL } from "./chapters";
import { TILES, desktopTexture, tileTexture, type TileKey } from "./desktop";
import Warm from "./Warm";
import { nearness, seg, shelf, smooth, usePress, useSprings } from "./motion";

/** Distance between stops, in metres. */
export const STEP = 12;
export const SHELF_DEPTH = 4.6;

export interface StopProps {
  stop: number;
  presses: number;
  still: boolean;
  onPress: (stop: number) => void;
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

/** Anything that can be pressed, with a pointer cursor to say so. */
const Pressable = ({ onPress, children }: { onPress: () => void; children: ReactNode }) => {
  const cursor = (c: string) => () => void (document.body.style.cursor = c);
  useEffect(() => cursor(""), []);
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPress();
      }}
      onPointerOver={cursor("pointer")}
      onPointerOut={cursor("")}
    >
      {children}
    </group>
  );
};

/** The workshop's materials for one object, disposed with it. */
const useKit = () => {
  const { theme } = useTheme();
  const kit = useMemo(
    () => ({
      wood: woodMaterial("#8b6243"),
      pale: woodMaterial("#c9a47c"),
      linen: linenMaterial("#ddd3c2"),
      brass: brassMaterial(),
      cream: ceramicMaterial("#e9dfce"),
      ochre: ceramicMaterial("#d0a05c"),
      dark: ceramicMaterial("#33271f"),
    }),
    [],
  );
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => () => Object.values(kit).forEach(disposeMaterial), [kit]);
  useEffect(() => invalidate(), [theme, invalidate]);
  return kit;
};

const useBlock = (...args: Parameters<typeof block>) => {
  const key = args.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(() => block(...args), [key]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
};

const DISPLAY = '"Bricolage Grotesque", sans-serif';

/** Lettering for the front of a ceramic tile or a paper tag. */
const useLettering = (text: string, ink: string, w = 256, h = 256, px = 170, font = DISPLAY) => {
  const invalidate = useThree((s) => s.invalidate);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  useEffect(() => {
    let live = true;
    const paint = () => {
      if (!live) return;
      const c = (tex.image as HTMLCanvasElement).getContext("2d")!;
      c.clearRect(0, 0, w, h);
      c.fillStyle = ink;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.font = `800 ${px}px ${font}`;
      const m = c.measureText(text);
      c.fillText(text, w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      tex.needsUpdate = true;
      invalidate();
    };
    paint();
    document.fonts.load(`800 60px ${font}`).then(paint, () => undefined);
    return () => {
      live = false;
    };
  }, [tex, text, ink, w, h, px, font, invalidate]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
};

const Lettering = ({
  text,
  ink,
  size,
  px,
  pixels = [256, 256],
}: {
  text: string;
  ink: string;
  size: [number, number];
  px?: number;
  pixels?: [number, number];
}) => {
  const map = useLettering(text, ink, pixels[0], pixels[1], px);
  return (
    <mesh>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} transparent roughness={0.8} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  );
};

/* ------------------------------------------------------------------ */
/* 1–3: the red car rolls through Fast things, Workshop and Design      */
/* ------------------------------------------------------------------ */

/** The Ducati, on a wooden plinth behind the car. */
const Bike = () => {
  const { scene } = useGLTF(BIKE_MODEL, false);
  const root = useMemo(() => {
    const r = scene.clone(true);
    r.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true;
      const m = (o.material as THREE.MeshStandardMaterial).clone();
      m.roughness = Math.max(0.5, m.roughness);
      m.metalness = Math.min(0.3, m.metalness);
      o.material = m;
    });
    const box = new THREE.Box3().setFromObject(r);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    r.position.set(-c.x, -box.min.y, -c.z);
    holder.add(r);
    holder.scale.setScalar(2.35 / size.x);
    return holder;
  }, [scene]);
  return <primitive object={root} rotation-y={0.3} />;
};

const TURNTABLE_R = 2.2;
/** How the car stands at the opening and at each of its stops: turned a little toward you. */
const YAW = [-0.34, -0.42, -0.3, -0.5];

const RoofTree = lazy(() => import("../../holidays/RoofTree"));

export const CarStops = ({
  tree,
  presses,
  still,
  onPress,
  onReady,
}: {
  /** At Christmas the car carries a tree. */
  tree: boolean;
  presses: number[];
  still: boolean;
  onPress: (stop: number) => void;
  onReady: () => void;
}) => {
  const kit = useKit();
  const plinth = useBlock(3, 0.95, 1.3, 0.05, "x", 0.2, 0.3);
  const car = useRef<THREE.Group>(null);
  const table = useRef<THREE.Group>(null);
  const roof = useRef<THREE.Group>(null);
  const ctl = useRef<CarControl>({ travel: 0, explode: 0, zebra: 0 });
  const [showBike, setShowBike] = useState(false);
  const invalidate = useThree((s) => s.invalidate);
  const carReady = useCallback(() => {
    onReady();
    setShowBike(true);
  }, [onReady]);

  // 0: the push. 1: put back together. 2: the turntable.
  const springs = useSprings(3, { k: 34, c: 11, still, order: -0.5 }, (s) => {
    const u = shelf.u;
    const on = Math.min(2, u);
    const g = car.current;
    if (!g) return;
    const yaw = YAW.reduce((sum, y, i) => sum + y * nearness(i - 1, 0.45), 0);
    const design = nearness(2, 0.4);
    const turn = s[2].x * design;
    // The wheels turn by exactly as far as the car has moved.
    const x = on * STEP + s[0].x;
    g.position.set(x, 0.09 * smooth(seg(on, 1.72, 1.8)), 0.55);
    g.rotation.y = yaw + turn;
    if (table.current) table.current.rotation.y = turn;
    ctl.current.travel = x;
    // Off the roof before the car comes apart.
    roof.current?.scale.setScalar(shelf.u < 0 ? 1 : Math.max(0.001, nearness(0, 0.45)));
    // Arrives whole, comes apart as you read on, and is whole again to leave.
    const p = shelf.p;
    const apart = smooth(seg(p, 0.74, 1)) * (1 - smooth(seg(p, 1.05, 1.27))) * (1 - s[1].x);
    // The labels read their places a frame later.
    if (apart !== ctl.current.explode) invalidate();
    ctl.current.explode = apart;
    ctl.current.zebra = design;
  });

  usePress(presses[0], () => (springs.current[0].v += 6.5));
  usePress(presses[2], () => (springs.current[2].to += (Math.PI * 2) / 3));
  useLayoutEffect(() => {
    springs.current[1].to = presses[1] % 2;
  }, [presses, springs]);

  return (
    <>
      <Pressable onPress={() => onPress(Math.min(2, Math.max(0, Math.round(shelf.u))))}>
        <group ref={car}>
          <Warm>
            <Car ctl={ctl.current} onReady={carReady} />
          </Warm>
          {tree && (
            <group ref={roof} position={[-0.62, 1.12, 0]}>
              <Suspense fallback={null}>
                <group position-y={0.27}>
                  <RoofTree />
                </group>
              </Suspense>
            </group>
          )}
        </group>
      </Pressable>

      <group position={[0.35, 0, -1.4]}>
        <mesh geometry={plinth} material={kit.wood} position-y={0.475} castShadow receiveShadow />
        {showBike && (
          <Quiet>
            <Suspense fallback={null}>
              <group position-y={0.95}>
                <Warm>
                  <Bike />
                </Warm>
              </group>
            </Suspense>
          </Quiet>
        )}
      </group>

      <group ref={table} position={[STEP * 2, 0, 0.0]}>
        <mesh material={kit.pale} position-y={0.05} receiveShadow castShadow>
          <cylinderGeometry args={[TURNTABLE_R, TURNTABLE_R, 0.07, 96]} />
        </mesh>
        <mesh material={kit.brass} position-y={0.045} rotation-x={Math.PI / 2}>
          <torusGeometry args={[TURNTABLE_R, 0.018, 8, 128]} />
        </mesh>
      </group>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 4: a keyboard and a screen                                          */
/* ------------------------------------------------------------------ */

const KEYS = ["Py", "Go", "TS", "JS", "SQL", "</>", "$_", "{ }", "λ", "git", "?", "↵"];
const OCHRE = new Set([5, 11]);
const COLS = 4;
const PITCH = 0.72;

const useDesktop = () => {
  const invalidate = useThree((s) => s.invalidate);
  const desk = useMemo(() => desktopTexture(), []);
  const tiles = useMemo(
    () => Object.fromEntries((Object.keys(TILES) as TileKey[]).map((k) => [k, tileTexture(desk, k)])),
    [desk],
  ) as Record<TileKey, THREE.Texture>;
  useEffect(() => {
    // The canvas repaints once the monospace font is in; so must the crops.
    document.fonts?.ready.then(() => {
      Object.values(tiles).forEach((t) => (t.needsUpdate = true));
      invalidate();
    });
    return () => {
      Object.values(tiles).forEach((t) => t.dispose());
      desk.dispose();
    };
  }, [desk, tiles, invalidate]);
  return tiles;
};

const Key = ({ i, kit, geometry }: { i: number; kit: ReturnType<typeof useKit>; geometry: THREE.BufferGeometry }) => (
  <>
    <mesh geometry={geometry} material={OCHRE.has(i) ? kit.ochre : kit.cream} castShadow receiveShadow />
    <group position-y={0.151} rotation-x={-Math.PI / 2}>
      <Lettering text={KEYS[i]} ink="#2b2219" size={[0.5, 0.5]} px={KEYS[i].length > 2 ? 104 : 124} />
    </group>
  </>
);

export const Bench = ({ stop, presses, still, onPress }: StopProps) => {
  const kit = useKit();
  const tiles = useDesktop();
  const cap = useBlock(0.62, 0.3, 0.62, 0.07);
  const tray = useBlock(COLS * PITCH + 0.3, 0.26, 3 * PITCH + 0.3, 0.08, "x", 0.25);
  const bezel = useBlock(3.3, 2.75, 0.16, 0.07, "x", 0.2, 0.4);
  const foot = useBlock(1.5, 0.1, 0.9, 0.04, "x", 0.25);
  const neck = useBlock(0.42, 0.7, 0.14, 0.03, "x", 0.25);
  const keys = useRef<(THREE.Group | null)[]>([]);
  const springs = useSprings(KEYS.length, { k: 420, c: 24, still }, (s) =>
    s.forEach((p, i) => keys.current[i]?.position.setY(0.33 - Math.max(-0.02, p.x) * 0.15)),
  );
  const hit = (i: number) => (springs.current[i].v += 22);
  usePress(presses, () => hit((presses * 5) % KEYS.length));
  const invalidate = useThree((s) => s.invalidate);

  return (
    <group>
      <group position={[0, 0, -1.25]}>
        <mesh geometry={foot} material={kit.wood} position-y={0.05} castShadow receiveShadow />
        <mesh geometry={neck} material={kit.wood} position={[0, 0.4, -0.08]} castShadow />
        <mesh geometry={bezel} material={kit.wood} position-y={1.75} castShadow receiveShadow />
        <mesh position={[0, 1.75, 0.082]}>
          <planeGeometry args={[3.08, 2.53]} />
          <meshBasicMaterial map={tiles.term} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0, 0.16, 0.85]} rotation-x={0.16}>
        <mesh geometry={tray} material={kit.wood} position-y={0.08} castShadow receiveShadow />
        {KEYS.map((_, i) => (
          <group
            key={i}
            position={[((i % COLS) - 1.5) * PITCH, 0.33, (Math.floor(i / COLS) - 1) * PITCH]}
            ref={(g) => {
              keys.current[i] = g;
            }}
          >
            <Pressable
              onPress={() => {
                hit(i);
                invalidate();
                if (still) onPress(stop);
              }}
            >
              <Key i={i} kit={kit} geometry={cap} />
            </Pressable>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 5: the tiled desktop                                                */
/* ------------------------------------------------------------------ */

const DESK = { w: 5.6, h: 3.15 };
const WINDOWS: TileKey[] = ["bar", "term", "edit", "mon"];
/** Top-left corners for each arrangement. Sizes never change, so nothing stretches. */
const LAYOUTS: Record<TileKey, [number, number]>[] = [
  { bar: [0.008, 0.008], term: [0.008, 0.06], edit: [0.572, 0.06], mon: [0.572, 0.532] },
  { bar: [0.008, 0.008], term: [0.44, 0.06], edit: [0.008, 0.06], mon: [0.008, 0.532] },
  { bar: [0.008, 0.008], term: [0.44, 0.06], edit: [0.008, 0.532], mon: [0.008, 0.06] },
  { bar: [0.008, 0.008], term: [0.008, 0.06], edit: [0.572, 0.532], mon: [0.572, 0.06] },
];

const Slab = ({ k, map, kit }: { k: TileKey; map: THREE.Texture; kit: ReturnType<typeof useKit> }) => {
  const w = TILES[k].w * DESK.w;
  const h = TILES[k].h * DESK.h;
  const g = useBlock(w, h, 0.14, 0.035);
  return (
    <>
      <mesh geometry={g} material={kit.dark} castShadow receiveShadow />
      <mesh position-z={0.0715}>
        <planeGeometry args={[w - 0.03, h - 0.03]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </>
  );
};

export const Computers = ({ stop, presses, still, onPress }: StopProps) => {
  const kit = useKit();
  const tiles = useDesktop();
  const board = useBlock(DESK.w + 0.24, DESK.h + 0.24, 0.12, 0.05, "x", 0.18, 0.2);
  const lip = useBlock(DESK.w + 0.5, 0.2, 0.62, 0.04, "x", 0.2, 0.5);
  const slabs = useRef<(THREE.Group | null)[]>([]);
  const at = (k: TileKey, n: number): [number, number] => {
    const [x, y] = LAYOUTS[n % LAYOUTS.length][k];
    const t = TILES[k];
    return [(x + t.w / 2 - 0.5) * DESK.w, (0.5 - y - t.h / 2) * DESK.h];
  };
  // Two springs per window: x and y. Quick, with a small overshoot: a snap.
  const springs = useSprings(WINDOWS.length * 2, { k: 190, c: 20, still }, (s) =>
    WINDOWS.forEach((_, i) => {
      const a = s[i * 2];
      const b = s[i * 2 + 1];
      // Lifted off the board while it moves, so it passes over its neighbours.
      const away = Math.min(1, Math.hypot(a.to - a.x, b.to - b.x));
      slabs.current[i]?.position.set(a.x, b.x, 0.14 + away * (0.12 + i * 0.13));
    }),
  );
  const first = useRef(true);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    WINDOWS.forEach((k, i) => {
      const [x, y] = at(k, presses);
      const [a, b] = [springs.current[i * 2], springs.current[i * 2 + 1]];
      a.to = x;
      b.to = y;
      if (first.current) [a.x, b.x] = [x, y];
    });
    first.current = false;
    invalidate();
  }, [presses, springs, invalidate]);

  return (
    <group position-z={-0.3}>
      <mesh geometry={lip} material={kit.wood} position={[0, 0.1, 0.1]} castShadow receiveShadow />
      <group position={[0, 0.16, 0]} rotation-x={-0.1}>
        <Pressable onPress={() => onPress(stop)}>
          <group position-y={DESK.h / 2 + 0.12}>
            <mesh geometry={board} material={kit.wood} castShadow receiveShadow />
            {WINDOWS.map((k, i) => (
              <group
                key={k}
                ref={(g) => {
                  slabs.current[i] = g;
                }}
              >
                <Slab k={k} map={tiles[k]} kit={kit} />
              </group>
            ))}
          </group>
        </Pressable>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 6: pins and thread                                                  */
/* ------------------------------------------------------------------ */

/** Name, pin position, and where its tag hangs so no thread crosses it. */
const PINS: [string, number, number, number, number][] = [
  ["Python", -1.75, 0.8, 0, 0.32],
  ["React", -1.5, -0.3, -0.5, -0.02],
  ["Redis", -0.75, 0.2, -0.12, -0.32],
  ["Go", 0.1, 0.85, 0, 0.32],
  ["Linux", 0.15, -0.72, 0, -0.3],
  ["libp2p", 1.15, 0.3, 0.55, 0.12],
  ["French", -0.95, -0.9, 0, -0.3],
  ["What’s next", 1.6, -0.75, 0, -0.3],
];
const LAST = PINS.length - 1;
const THREADS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [2, 4],
  [3, 5],
  [4, 5],
  [1, 6],
  [6, 4],
  [5, LAST],
];

/** Thread hangs a little between its pins. */
const thread = ([a, b]: [number, number]) => {
  const [, ax, ay] = PINS[a];
  const [, bx, by] = PINS[b];
  const p = new THREE.Vector3(ax, ay, 0.17);
  const q = new THREE.Vector3(bx, by, 0.17);
  const mid = p.clone().lerp(q, 0.5);
  mid.y -= p.distanceTo(q) * 0.05;
  return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, q), 24, 0.014, 6);
};

const Pin = ({ i, kit, head }: { i: number; kit: ReturnType<typeof useKit>; head: THREE.Material }) => {
  const [text, , , tx, ty] = PINS[i];
  const w = 0.34 + text.length * 0.115;
  return (
    <group>
      <mesh material={kit.brass} position-z={0.12} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.016, 0.016, 0.24, 8]} />
      </mesh>
      <mesh material={head} position-z={0.26} castShadow>
        <sphereGeometry args={[0.085, 20, 16]} />
      </mesh>
      {/* Its paper tag */}
      <group position={[tx, ty, 0.045]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[w, 0.32, 0.012]} />
          <meshStandardMaterial color="#f6efe2" roughness={0.95} />
        </mesh>
        <group position-z={0.008}>
          <Lettering text={text} ink="#2b2219" size={[w, 0.32]} pixels={[Math.round(w * 340), 109]} px={62} />
        </group>
      </group>
    </group>
  );
};

export const Learning = ({ stop, presses, still, onPress }: StopProps) => {
  const kit = useKit();
  const red = useMemo(() => paintMaterial("#a32a22"), []);
  const cloth = useBlock(5, 3, 0.08, 0.02, "x", 1.1);
  const rail = useBlock(5.3, 0.17, 0.22, 0.04, "x", 0.2);
  const post = useBlock(0.17, 3.34, 0.22, 0.04, "x", 0.2, 0.3);
  const threads = useMemo(() => THREADS.map(thread), []);
  useEffect(() => () => (threads.forEach((t) => t.dispose()), red.dispose()), [threads, red]);
  const next = useRef<THREE.Group>(null);
  const line = useRef<THREE.Mesh>(null);
  const springs = useSprings(1, { k: 120, c: 17, still }, ([p]) => {
    // The pin comes in from the front, then its thread is drawn across.
    next.current?.position.setZ((1 - seg(p.x, 0, 0.7)) * 1.6 + Math.max(0, p.x - 1) * -0.4);
    if (next.current) next.current.visible = p.x > 0.02;
    const g = threads[threads.length - 1];
    g.setDrawRange(0, Math.floor((seg(p.x, 0.55, 1) * (g.index?.count ?? 0)) / 36) * 36);
  });
  useLayoutEffect(() => {
    springs.current[0].to = presses % 2;
  }, [presses, springs]);

  return (
    <group position={[0, 0, -0.5]} rotation-x={-0.09}>
      <Pressable onPress={() => onPress(stop)}>
        <group position-y={1.7}>
          <mesh geometry={cloth} material={kit.linen} receiveShadow castShadow />
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh geometry={rail} material={kit.wood} position={[0, s * 1.58, 0]} castShadow receiveShadow />
              <mesh geometry={post} material={kit.wood} position={[s * 2.58, 0, 0]} castShadow receiveShadow />
            </group>
          ))}
          <group position-z={0.04}>
            {PINS.map(([name, x, y], i) => (
              <group key={name} position={[x, y, 0]}>
                <group ref={i === LAST ? next : undefined}>
                  <Pin i={i} kit={kit} head={i === LAST || i === 5 ? red : kit.brass} />
                </group>
              </group>
            ))}
            {threads.map((g, i) => (
              <mesh key={i} ref={i === LAST ? line : undefined} geometry={g} material={red} castShadow />
            ))}
          </group>
        </group>
      </Pressable>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 7: HELLO / BONJOUR                                                  */
/* ------------------------------------------------------------------ */

const HELLO = [..." HELLO "];
const BONJOUR = [..."BONJOUR"];

export const Languages = ({ stop, presses, still, onPress }: StopProps) => {
  const kit = useKit();
  const tile = useBlock(0.78, 1.12, 0.17, 0.06);
  const rack = useBlock(6.1, 0.24, 0.85, 0.06, "x", 0.2);
  const lip = useBlock(6.1, 0.13, 0.09, 0.03, "x", 0.2, 0.4);
  const refs = useRef<(THREE.Group | null)[]>([]);
  // One spring leads; each letter follows a beat behind the one before it.
  const springs = useSprings(1, { k: 26, c: 9.5, still }, ([p]) =>
    refs.current.forEach((g, i) => {
      if (!g) return;
      const t = smooth(seg(p.x, i * 0.085, i * 0.085 + 0.42));
      g.rotation.y = t * Math.PI;
      g.position.y = 0.84 + Math.sin(t * Math.PI) * 0.18;
    }),
  );
  useLayoutEffect(() => {
    springs.current[0].to = presses % 2;
  }, [presses, springs]);

  return (
    <group position-z={0.3}>
      <mesh geometry={rack} material={kit.wood} position-y={0.12} castShadow receiveShadow />
      <mesh geometry={lip} material={kit.wood} position={[0, 0.29, 0.34]} castShadow receiveShadow />
      <Pressable onPress={() => onPress(stop)}>
        <group rotation-x={-0.08}>
          {BONJOUR.map((b, i) => (
            <group
              key={i}
              position={[(i - 3) * 0.84, 0.84, 0]}
              ref={(g) => {
                refs.current[i] = g;
              }}
            >
              <mesh geometry={tile} material={i % 3 === 1 ? kit.ochre : kit.cream} castShadow receiveShadow />
              <group position-z={0.088}>
                <Lettering text={HELLO[i]} ink="#2b2219" size={[0.78, 0.78]} px={190} />
              </group>
              <group position-z={-0.088} rotation-y={Math.PI}>
                <Lettering text={b} ink="#8e2f22" size={[0.78, 0.78]} px={190} />
              </group>
            </group>
          ))}
        </group>
      </Pressable>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* 8: bag and gloves                                                   */
/* ------------------------------------------------------------------ */

const BAG = { r: 0.46, top: 2.75, length: 1.75, x: -0.55 };

const Glove = () => {
  const { root, scale } = useGlove(1.02);
  // Back of the hand toward you.
  return (
    <group rotation-x={Math.PI / 2} scale={scale}>
      <primitive object={root} />
    </group>
  );
};

export const Gym = ({ stop, presses, still, onPress }: StopProps) => {
  const kit = useKit();
  const leather = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a3024", roughness: 0.75 }), []);
  useEffect(() => () => leather.dispose(), [leather]);
  const base = useBlock(2.9, 0.16, 1.3, 0.05, "x", 0.2);
  const post = useBlock(0.2, 3.3, 0.2, 0.04, "x", 0.2, 0.3);
  const arm = useBlock(1.75, 0.18, 0.2, 0.04, "x", 0.2, 0.6);
  const bag = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);

  // 0: the bag swinging on its chain, slow to settle.
  const sway = useSprings(1, { k: 26, c: 1.7, still }, ([p]) => {
    if (bag.current) bag.current.rotation.z = p.x;
  });
  // The punch is a fixed there-and-back; the bag answers when it lands.
  const punch = useRef({ t: 1, landed: true });
  useFrame((_, delta) => {
    const p = punch.current;
    if (p.t < 1) {
      p.t = Math.min(1, p.t + Math.min(delta, 1 / 30) / 0.62);
      if (!p.landed && p.t > 0.3) {
        p.landed = true;
        sway.current[0].v -= 1.15;
      }
      invalidate();
    }
    const e = p.t < 0.3 ? Math.pow(p.t / 0.3, 2) : 1 - smooth(seg(p.t, 0.36, 1));
    const g = right.current;
    if (!g) return;
    // Up off the shelf, turning over, knuckles to the bag.
    g.position.set(1.95 - e * 0.92, e * 1.55, 0.75 - e * 0.55);
    g.rotation.z = Math.PI / 2 + e * (Math.PI / 2);
  });
  usePress(presses, () => {
    if (!still) punch.current = { t: 0, landed: false };
  });

  return (
    <Pressable onPress={() => onPress(stop)}>
      <group position={[-0.3, 0, -0.55]}>
        <mesh geometry={base} material={kit.wood} position={[-0.35, 0.08, 0]} castShadow receiveShadow />
        <mesh geometry={post} material={kit.wood} position={[-1.5, 1.75, 0]} castShadow receiveShadow />
        <mesh geometry={arm} material={kit.wood} position={[-0.85, 3.3, 0]} castShadow receiveShadow />
        <group ref={bag} position={[BAG.x + 0.3, 3.22, 0]}>
          <mesh material={kit.brass} position-y={-0.24}>
            <cylinderGeometry args={[0.018, 0.018, 0.48, 8]} />
          </mesh>
          <group position-y={-0.46 - BAG.length / 2}>
            <mesh material={leather} castShadow receiveShadow>
              <capsuleGeometry args={[BAG.r, BAG.length - BAG.r, 10, 40]} />
            </mesh>
            {[-0.5, 0.5].map((y) => (
              <mesh key={y} material={kit.ochre} position-y={y}>
                <cylinderGeometry args={[BAG.r + 0.01, BAG.r + 0.01, 0.09, 40]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
      <Quiet>
        <Suspense fallback={null}>
          <group position={[1.05, 0, 0.95]} scale-x={-1} rotation-z={0}>
            <group rotation-z={Math.PI / 2}>
              <Glove />
            </group>
          </group>
          <group ref={right}>
            <Glove />
          </group>
        </Suspense>
      </Quiet>
    </Pressable>
  );
};
