import { useLayoutEffect, useRef } from "react";
import { addSurface, type SurfaceOptions } from "./gl/engine";
import { useStyle } from "./style";

/** Fills its parent with a material. Purely visual. */
const Surface = ({ look }: { look: Omit<SurfaceOptions, "day"> }) => {
  const { style } = useStyle();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const day = style === "garden" ? 1 : 0;
    let remove = () => {};
    let gone = false;
    const add = () => {
      if (!gone && ref.current) remove = addSurface(ref.current, { ...look, day });
    };
    // Lettering must be drawn in the real typeface, so wait for it.
    if (look.decal) document.fonts.load('800 20px "Archivo"').then(() => document.fonts.load('600 20px "JetBrains Mono"')).then(add, add);
    else add();
    return () => {
      gone = true;
      remove();
    };
  }, [look, style]);
  return <canvas ref={ref} className={`surface surface-${look.kind}`} aria-hidden="true" />;
};

export default Surface;
