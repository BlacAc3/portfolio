/** Which holiday is it? One pure function: a date in, a holiday (or null) out. */

export type HolidayId =
  | "new-years-eve"
  | "new-year"
  | "valentines"
  | "easter"
  | "eid"
  | "linux-birthday"
  | "independence"
  | "halloween"
  | "christmas"
  | "boxing-day";

/** Fixed dates, as month-day. */
const FIXED: Record<string, HolidayId> = {
  "1-1": "new-year",
  "2-14": "valentines",
  "8-25": "linux-birthday",
  "10-1": "independence",
  "10-31": "halloween",
  "12-24": "christmas",
  "12-25": "christmas",
  "12-26": "boxing-day",
  "12-31": "new-years-eve",
};

const DAY = 86_400_000;

/** Easter Sunday, as a UTC timestamp (anonymous Gregorian algorithm). */
export const easterSunday = (year: number) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
};

/**
 * Month and day in the Umm al-Qura calendar. It is calculated, so it can sit
 * a day away from a local moon sighting. Null if the browser lacks it.
 */
const islamicDate = (utc: number): [number, number] | null => {
  try {
    const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      month: "numeric",
      day: "numeric",
      timeZone: "UTC",
    });
    if (f.resolvedOptions().calendar !== "islamic-umalqura") return null;
    const part = (type: string) => Number(f.formatToParts(utc).find((p) => p.type === type)?.value);
    return [part("month"), part("day")];
  } catch {
    return null;
  }
};

/** The holiday on the visitor's own calendar day. */
export function holidayOn(date: Date): HolidayId | null {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  // The local calendar day, held as a UTC day so time zones can't shift it.
  const today = Date.UTC(year, month, day);

  const islamic = islamicDate(today);
  if (islamic) {
    const [m, d] = islamic;
    if (m === 10 && (d === 1 || d === 2)) return "eid"; // al-Fitr
    if (m === 12 && (d === 10 || d === 11)) return "eid"; // al-Adha
  }

  const fromEaster = Math.round((today - easterSunday(year)) / DAY);
  if (fromEaster >= -2 && fromEaster <= 1) return "easter";

  return FIXED[`${month + 1}-${day}`] ?? null;
}
