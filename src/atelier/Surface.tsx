import { useEffect, useLayoutEffect, useRef } from "react";
import { addSurface, setIdle, type SurfaceOptions } from "./gl/engine";
import { useStyle } from "./style";

/** Fills its parent with a material. Purely visual. `idle` means something covers it: it keeps its picture but stops moving. */
const Surface = ({ look, idle = false }: { look: Omit<SurfaceOptions, "light">; idle?: boolean }) => {
  const { style, content } = useStyle();
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useRef(idle);
  still.current = idle;
  const { light, panelFont } = content;
  useLayoutEffect(() => {
    let remove = () => {};
    let gone = false;
    const add = () => {
      if (gone || !ref.current) return;
      remove = addSurface(ref.current, { ...look, light });
      setIdle(ref.current, still.current);
    };
    // Lettering must be drawn in the real typeface, so wait for it.
    if (look.decal) Promise.allSettled([document.fonts.load(panelFont.replace("$", "20")), document.fonts.load('600 20px "JetBrains Mono"')]).then(add);
    else add();
    return () => {
      gone = true;
      remove();
    };
  }, [look, style, light, panelFont]);
  useEffect(() => setIdle(ref.current, idle), [idle, look]);
  return <canvas ref={ref} className={`surface surface-${look.kind}`} aria-hidden="true" />;
};

export default Surface;
