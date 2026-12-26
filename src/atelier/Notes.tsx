import { useEffect, useState } from "react";
import type { Plate } from "./content";
import { click } from "./three/sound";

/** Which control was used last, and when. */
export interface ActAt {
  id: string;
  at: number;
}

/** One plate's notes. Working the object lights the note it stands for. */
export const Notes = ({ plate, act }: { plate: Plate; act: ActAt | null }) => {
  const [lit, setLit] = useState(-1);
  useEffect(() => {
    if (!act) return setLit(-1);
    const later: number[] = [];
    if (act.id === "start") {
      // One press, and the jobs run themselves, in order.
      plate.notes.forEach((_, i) => later.push(window.setTimeout(() => { setLit(i); click(0.2); }, 450 + i * 1050)));
      later.push(window.setTimeout(() => setLit(-1), 4600));
    } else {
      const n = plate.proof?.[act.id];
      setLit(n ?? -1);
      if (n !== undefined && plate.id === "servers") later.push(window.setTimeout(() => setLit(-1), 2800));
    }
    return () => later.forEach(clearTimeout);
  }, [act, plate]);
  const note = plate.notes[lit];
  return (
    <>
      <ul className="plate-notes">
        {plate.notes.map((n, i) => (
          <li key={n.title} data-lit={i === lit || undefined}>
            <strong>{n.title}</strong>
            <span>{n.body}</span>
          </li>
        ))}
      </ul>
      {plate.prop && <p className="sr-only" role="status">{note ? `${note.title}. ${note.body}` : ""}</p>}
    </>
  );
};
