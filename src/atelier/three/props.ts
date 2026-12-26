import type { Light } from "../gl/shaders";

/**
 * What the page needs to know about each object before its model arrives.
 * Lengths are in the object's own unit; the camera angles match the lighting
 * of the plates underneath.
 */
export interface Control {
  id: string;
  label: string;
}

export interface PropInfo {
  name: PropName;
  /** How far the camera looks down, in radians. */
  slant: number;
  /** How far the object is turned on its plate. */
  yaw: number;
  /** How far below the middle of the picture the object's foot sits. */
  drop: number;
  /** Half the picture's size. */
  reach: [number, number];
  /** Half the width of the floor that was shaded when the model was baked. */
  floor: number;
  /** Said once, beside the object. */
  hint: string;
  /** Names the group of controls for screen readers. */
  title: string;
  /** `pick`: one is always chosen. `press`: each does something, and may be held. */
  kind: "pick" | "press";
  controls: Control[];
  /** The light it is seen in; the same as its page. */
  light: Light;
  /** Typefaces printed on it. */
  faces: readonly string[];
  /** Millimetres to one unit, so that grain and stitches come out life size. */
  mm?: number;
  /** It hangs in the air, so it shades no floor. */
  hangs?: boolean;
  /** Further shaded floors baked with the model, by name. */
  shades?: string[];
}

export type PropName = "steering" | "gate" | "starter" | "tyres" | "dial" | "screen" | "chest" | "tipper" | "joint" | "bell";

const PIT = { light: "studio", faces: ['800 20px "Archivo"', '600 20px "JetBrains Mono"'] } as const;
const GARDEN = { light: "garden", faces: [] } as const;

export const PROPS: Record<PropName, PropInfo> = {
  steering: {
    ...PIT,
    name: "steering",
    slant: 1.08,
    yaw: -0.17,
    drop: 0.3,
    reach: [2.1, 1.72],
    floor: 2.1,
    hint: "Turn me",
    title: "Steering wheel",
    kind: "press",
    controls: [
      { id: "UX", label: "UX button" },
      { id: "API", label: "API button" },
      { id: "DB", label: "DB button" },
      { id: "RUN", label: "RUN button" },
      { id: "left", label: "Turn left" },
      { id: "right", label: "Turn right" },
    ],
  },
  gate: {
    ...PIT,
    name: "gate",
    slant: 0.84,
    yaw: -0.2,
    drop: 0.62,
    reach: [2.35, 1.75],
    floor: 2.4,
    hint: "Shift",
    title: "Gear lever",
    kind: "pick",
    controls: ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"].map((n, i) => ({ id: String(i + 1), label: `${n} gear` })),
  },
  starter: {
    ...PIT,
    name: "starter",
    slant: 0.8,
    yaw: -0.26,
    drop: 0.42,
    reach: [2.1, 2.35],
    floor: 2.1,
    hint: "Press",
    title: "Start button",
    kind: "press",
    controls: [
      { id: "guard", label: "Lift or lower the guard" },
      { id: "start", label: "Press start" },
    ],
  },
  tyres: {
    ...PIT,
    name: "tyres",
    slant: 0.56,
    yaw: 0,
    drop: 0.62,
    reach: [2.6, 2.1],
    floor: 1.7,
    hint: "Spin",
    title: "Two tyres",
    kind: "press",
    controls: [
      { id: "spin", label: "Spin the tyre" },
      { id: "swap", label: "Swap the tyres" },
    ],
    shades: ["stand"],
  },
  dial: {
    ...PIT,
    name: "dial",
    slant: Math.PI / 2,
    yaw: 0,
    drop: 0,
    reach: [1.06, 1.06],
    floor: 1.35,
    hint: "Hold",
    title: "Rev counter",
    kind: "press",
    controls: [{ id: "rev", label: "Hold to rev" }],
  },
  screen: {
    ...GARDEN,
    name: "screen",
    mm: 150,
    slant: 0.34,
    yaw: -0.36,
    drop: 0.95,
    reach: [2.2, 1.95],
    floor: 2.2,
    hint: "Slide",
    title: "Sliding screen",
    kind: "press",
    controls: [
      { id: "open", label: "Open the screen" },
      { id: "shut", label: "Close the screen" },
    ],
  },
  chest: {
    ...GARDEN,
    name: "chest",
    mm: 40,
    slant: 0.5,
    yaw: -0.42,
    drop: 0.78,
    reach: [2.2, 1.95],
    floor: 2.2,
    hint: "Pull",
    title: "Chest of three drawers",
    kind: "press",
    controls: [
      { id: "top", label: "Top drawer" },
      { id: "middle", label: "Middle drawer" },
      { id: "bottom", label: "Bottom drawer" },
    ],
  },
  tipper: {
    ...GARDEN,
    name: "tipper",
    mm: 70,
    slant: 0.42,
    yaw: -0.3,
    drop: 0.85,
    reach: [2.3, 2.0],
    floor: 2.3,
    hint: "Tip",
    title: "Bamboo water tipper",
    kind: "press",
    controls: [{ id: "tip", label: "Tip the bamboo" }],
  },
  joint: {
    ...GARDEN,
    name: "joint",
    mm: 60,
    slant: 0.62,
    yaw: -0.42,
    drop: 0.4,
    reach: [2.3, 1.75],
    floor: 2.3,
    hint: "Draw the key",
    title: "Locking joint",
    kind: "press",
    controls: [
      { id: "key", label: "Draw or drive the key" },
      { id: "apart", label: "Part or close the joint" },
    ],
  },
  bell: {
    ...GARDEN,
    name: "bell",
    mm: 70,
    slant: 0.16,
    yaw: 0,
    drop: 0,
    reach: [1.1, 2.4],
    floor: 1,
    hangs: true,
    hint: "Ring",
    title: "Wind bell",
    kind: "press",
    controls: [{ id: "ring", label: "Ring the bell" }],
  },
};
