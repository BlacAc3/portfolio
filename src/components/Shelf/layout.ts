import { CHAPTERS } from "./chapters";

/**
 * Where the big words and the objects go on the stage. The words are page
 * text and the objects are 3D, so both take their places from here.
 */

/** Widths of the words in Bricolage Grotesque, black, capitals, -0.05em, in em. */
const EM: Record<string, number> = {
  THE: 1.55,
  CRAFTSMAN: 5.25,
  "THE CRAFTSMAN": 6.95,
  FAST: 1.97,
  THINGS: 3.03,
  "FAST THINGS": 5.15,
  WORKSHOP: 4.85,
  DESIGN: 3.03,
  TECH: 2.1,
  COMPUTERS: 5.14,
  LEARNING: 4.16,
  LANGUAGES: 5.01,
  BOXING: 3.12,
};
/** Height of a capital, distance between lines, and room above a capital, in em. */
const CAP = 0.66;
export const LINE = 0.84;
const ABOVE = 0.09;
const NAV = 64;

/** The opening, then one word per stop. */
export const WORDS = ["The Craftsman", ...CHAPTERS.map((c) => c.stop)];

export interface Place {
  lines: string[];
  font: number;
  /** Top of the text box. */
  top: number;
  /** As high as the object may reach: it covers a third of the letters at most. */
  roof: number;
}

export const places = (width: number, height: number, wide: boolean): Place[] =>
  WORDS.map((word) => {
    const lines = wide ? [word] : word.split(" ");
    const em = Math.max(...lines.map((l) => EM[l.toUpperCase()]));
    const font = Math.round(Math.min((width - (wide ? 80 : 32)) / em, height * (wide ? 0.27 : 0.14)));
    const start = NAV + (wide ? 24 : 14);
    const bottom = start + font * (CAP + (lines.length - 1) * LINE);
    return { lines, font, top: start - font * ABOVE, roof: bottom - (font * CAP) / 3 };
  });
