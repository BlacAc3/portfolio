import { lazy, type ComponentType, type LazyExoticComponent, type RefObject } from "react";
import type { HolidayId } from "./calendar";

/** What a holiday's scene is told about the box it decorates. */
export interface HolidaySceneProps {
  /** The lid has rolled all the way back. */
  open: boolean;
  /** How far the lid has got, 0 to 1, for things that lie on top of it. */
  lid: RefObject<{ t: number }>;
  /** Reduced motion: show the finished picture, don't animate. */
  still: boolean;
  /** Phones: the box is turned on its side. */
  portrait: boolean;
  /** How often the button under the greeting has been pressed. */
  presses: number;
}

export interface Holiday {
  greeting: string;
  /** What the button under the greeting does. The object itself does it too. */
  action?: string;
  /** Space to keep clear above the back of the box, in world units. */
  headroom: number;
  /** How much of the daylight is left, for scenes that bring their own light. */
  daylight?: number;
  /** A small line drawing (24 by 24) for browsers without WebGL. */
  ornament: string;
  Scene: LazyExoticComponent<ComponentType<HolidaySceneProps>>;
}

/** Each scene is its own file and only downloads on its day. */
export const HOLIDAYS: Record<HolidayId, Holiday> = {
  "new-years-eve": {
    greeting: "Happy New Year's Eve. This year hits the redline at midnight.",
    action: "Rev it",
    headroom: 1.05,
    ornament: "M4 17a9 9 0 1 1 16 0M12 14l5-5M6 9l1.4 1M12 6v1.6",
    Scene: lazy(() => import("./NewYearsEve")),
  },
  "new-year": {
    greeting: "Happy New Year. Fresh year, same high standards.",
    action: "Turn them again",
    headroom: 0.85,
    ornament: "M4 6h7v12H4zM13 6h7v12h-7zM4 12h16",
    Scene: lazy(() => import("./NewYear")),
  },
  valentines: {
    greeting: "Happy Valentine's Day. Design and engineering, still very much together.",
    action: "Make it beat",
    headroom: 0.75,
    ornament: "M12 20 4.5 12.4a4.6 4.6 0 0 1 7.5-5.2 4.6 4.6 0 0 1 7.5 5.2z",
    Scene: lazy(() => import("./Valentines")),
  },
  easter: {
    greeting: "Happy Easter. Something has been growing in here.",
    action: "Tap the egg",
    headroom: 1.05,
    ornament: "M12 3c3.6 0 6 5.4 6 9.6A6 6 0 0 1 12 19a6 6 0 0 1-6-6.4C6 8.4 8.4 3 12 3zM6.3 12l2.3-1.7 2.3 1.9 2.3-1.9 2.3 1.9 2-1.5",
    Scene: lazy(() => import("./Easter")),
  },
  eid: {
    greeting: "Eid Mubarak. May your home be full of light.",
    action: "Turn the lantern",
    headroom: 1.55,
    daylight: 0.62,
    ornament: "M19 14.5A8 8 0 1 1 10 4a6.5 6.5 0 0 0 9 10.5z",
    Scene: lazy(() => import("./Eid")),
  },
  "linux-birthday": {
    greeting: "Happy birthday, Linux. The new hire types with its beak.",
    action: "Let it type",
    headroom: 1.1,
    ornament: "M12 3a4 4 0 0 1 4 4c0 3 2.5 5 2.5 8.5A5.5 5.5 0 0 1 13 20h-2a5.5 5.5 0 0 1-5.5-4.5C5.5 12 8 10 8 7a4 4 0 0 1 4-4zM11 8.5h2L12 10zM10.3 6.5h.01M13.7 6.5h.01",
    Scene: lazy(() => import("./LinuxBirthday")),
  },
  independence: {
    greeting: "Happy Independence Day, Nigeria. Wrapped the way we do it at home.",
    headroom: 0.35,
    ornament: "M3 6h18v12H3zM9 6v12M15 6v12",
    Scene: lazy(() => import("./Independence")),
  },
  halloween: {
    greeting: "Happy Halloween. You are not the only one looking at the box.",
    action: "Say boo",
    headroom: 0.75,
    daylight: 0.4,
    ornament: "M3 12s3.5-5 9-5 9 5 9 5-3.5 5-9 5-9-5-9-5zM12 9.5v5",
    Scene: lazy(() => import("./Halloween")),
  },
  christmas: {
    greeting: "Merry Christmas. This one is for you, mind the snow.",
    action: "Brush off the snow",
    headroom: 0.5,
    ornament: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 7 7 5.5 8 4s3.5 0 4 3c.5-3 3-4.5 4-3s-1 3-4 3z",
    Scene: lazy(() => import("./Christmas")),
  },
  "boxing-day": {
    greeting: "Happy Boxing Day. I may have taken the name literally.",
    action: "Throw a jab",
    headroom: 1.15,
    ornament: "M7 14V8a4 4 0 0 1 8 0v1h1a3 3 0 0 1 0 6l-1 1H8zM8 16h7v4H8z",
    Scene: lazy(() => import("./BoxingDay")),
  },
};
