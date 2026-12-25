import { useCallback, useEffect, useState } from "react";
import { holidayOn, type HolidayId } from "./calendar";
import { HOLIDAYS } from "./registry";

const KEY = "holiday-put-away";

/** `?holiday=boxing-day` previews a holiday on any day. */
const previewed = () => new URLSearchParams(window.location.search).get("holiday") as HolidayId | null;

const today = (): HolidayId | null => {
  const id = previewed() ?? holidayOn(new Date());
  return id && id in HOLIDAYS ? id : null;
};

/** Remembered per holiday and year, so it comes back next time around. */
const stamp = (id: HolidayId) => `${id}-${new Date().getFullYear()}`;
const isPutAway = (id: HolidayId | null) => {
  if (!id || previewed()) return false;
  try {
    return localStorage.getItem(KEY) === stamp(id);
  } catch {
    return false;
  }
};

export function useHoliday() {
  const [id, setId] = useState(today);
  const [away, setAway] = useState(() => isPutAway(id));

  // A tab left open past midnight moves on to the new day.
  useEffect(() => {
    const check = () => {
      if (document.hidden) return;
      const next = today();
      setId(next);
      setAway((was) => (next === id ? was : isPutAway(next)));
    };
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [id]);

  const putAway = useCallback(() => {
    setAway(true);
    if (!id || previewed()) return;
    try {
      localStorage.setItem(KEY, stamp(id));
    } catch {
      /* storage blocked: it stays away until the page reloads */
    }
  }, [id]);

  return { id: away ? null : id, holiday: id && !away ? HOLIDAYS[id] : null, putAway };
}
