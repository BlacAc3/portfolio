import { useEffect, useRef } from "react";
import { reducedMotion } from "./loop";
import Handle from "./three/Handle";
import { live } from "./three/registry";

const round = (w: number): [number, number, number] => [w / 2, w / 2, w * 0.497];

/** The rev counter. Hold it to rev; pointing at the button beside it gives one short blip. */
const RevCounter = () => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const button = box.current!.closest(".closing")?.querySelector(".btn-go");
    let timer = 0;
    const rev = () => {
      if (reducedMotion()) return;
      live.get("dial")?.control("rev", true);
      clearTimeout(timer);
      timer = window.setTimeout(() => live.get("dial")?.control("rev", false), 260);
    };
    button?.addEventListener("pointerenter", rev);
    button?.addEventListener("focus", rev);
    return () => {
      clearTimeout(timer);
      button?.removeEventListener("pointerenter", rev);
      button?.removeEventListener("focus", rev);
    };
  }, []);
  return (
    <div ref={box} className="dial dial-real">
      <Handle name="dial" place={round} />
    </div>
  );
};

export default RevCounter;
