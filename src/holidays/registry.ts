import type { HolidayId } from "./calendar";

export interface Holiday {
  greeting: string;
  /** A small line drawing, 24 by 24. */
  ornament: string;
}

export const HOLIDAYS: Record<HolidayId, Holiday> = {
  "new-years-eve": {
    greeting: "Happy New Year's Eve. This year hits the redline at midnight.",
    ornament: "M4 17a9 9 0 1 1 16 0M12 14l5-5M6 9l1.4 1M12 6v1.6",
  },
  "new-year": {
    greeting: "Happy New Year. Fresh year, same high standards.",
    ornament: "M4 6h7v12H4zM13 6h7v12h-7zM4 12h16",
  },
  valentines: {
    greeting: "Happy Valentine's Day. Design and engineering, still very much together.",
    ornament: "M12 20 4.5 12.4a4.6 4.6 0 0 1 7.5-5.2 4.6 4.6 0 0 1 7.5 5.2z",
  },
  easter: {
    greeting: "Happy Easter. New things are growing.",
    ornament: "M12 3c3.6 0 6 5.4 6 9.6A6 6 0 0 1 12 19a6 6 0 0 1-6-6.4C6 8.4 8.4 3 12 3zM6.3 12l2.3-1.7 2.3 1.9 2.3-1.9 2.3 1.9 2-1.5",
  },
  eid: {
    greeting: "Eid Mubarak. May your home be full of light.",
    ornament: "M19 14.5A8 8 0 1 1 10 4a6.5 6.5 0 0 0 9 10.5z",
  },
  "linux-birthday": {
    greeting: "Happy birthday, Linux. Still my daily driver.",
    ornament: "M12 3a4 4 0 0 1 4 4c0 3 2.5 5 2.5 8.5A5.5 5.5 0 0 1 13 20h-2a5.5 5.5 0 0 1-5.5-4.5C5.5 12 8 10 8 7a4 4 0 0 1 4-4zM11 8.5h2L12 10zM10.3 6.5h.01M13.7 6.5h.01",
  },
  independence: {
    greeting: "Happy Independence Day, Nigeria.",
    ornament: "M3 6h18v12H3zM9 6v12M15 6v12",
  },
  halloween: {
    greeting: "Happy Halloween. Mind what you click.",
    ornament: "M3 12s3.5-5 9-5 9 5 9 5-3.5 5-9 5-9-5-9-5zM12 9.5v5",
  },
  christmas: {
    greeting: "Merry Christmas. Thank you for stopping by.",
    ornament: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 7 7 5.5 8 4s3.5 0 4 3c.5-3 3-4.5 4-3s-1 3-4 3z",
  },
  "boxing-day": {
    greeting: "Happy Boxing Day. Yes, I do actually box.",
    ornament: "M7 14V8a4 4 0 0 1 8 0v1h1a3 3 0 0 1 0 6l-1 1H8zM8 16h7v4H8z",
  },
};
