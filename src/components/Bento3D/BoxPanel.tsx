import { useEffect, useRef, useState } from "react";
import { HiArrowLeft, HiArrowRight, HiXMark } from "react-icons/hi2";
import Panel from "../Shared/Panel";
import BentoPageContent from "./BentoPageContent";
import { bentoCells } from "./bentoData";

interface BoxPanelProps {
  active: number | null;
  onChange: (index: number | null) => void;
  experience?: string;
  onExpandImage: () => void;
}

/** What's inside a piece. Previous and next make the six read as one story. */
const BoxPanel = ({ active, onChange, experience, onExpandImage }: BoxPanelProps) => {
  // Keep showing the last page while the panel closes.
  const [shown, setShown] = useState(0);
  if (active !== null && active !== shown) setShown(active);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [shown]);

  const cell = bentoCells[shown];
  const last = bentoCells.length - 1;
  const go = (to: number) => {
    if (to >= 0 && to <= last) onChange(to);
  };
  const step =
    "press inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-full bg-raised px-4 text-sm font-semibold text-ink sm:px-5";

  return (
    <Panel
      open={active !== null}
      onClose={() => onChange(null)}
      label={`${cell.eyebrow}: ${cell.title}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(shown - 1);
        if (e.key === "ArrowRight") go(shown + 1);
      }}
      className="h-[min(92svh,54rem)] w-[min(100%-1.5rem,66rem)] max-w-none overflow-hidden rounded-[24px] border border-ink/10 bg-surface shadow-[var(--card-shadow)]"
    >
      <div className="flex h-full flex-col">
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <BentoPageContent
            key={cell.id}
            cell={cell}
            experience={experience}
            onExpandImage={onExpandImage}
            onLeave={() => onChange(null)}
          />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-ink/10 bg-surface px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => go(shown - 1)}
            disabled={shown === 0}
            className={`${step} disabled:pointer-events-none disabled:opacity-35`}
          >
            <HiArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="max-sm:sr-only">{shown > 0 ? bentoCells[shown - 1].eyebrow : "Previous"}</span>
          </button>
          <p aria-live="polite" className="text-sm text-muted">
            {shown + 1} of {bentoCells.length}
          </p>
          <button
            type="button"
            onClick={() => go(shown + 1)}
            disabled={shown === last}
            className={`${step} disabled:pointer-events-none disabled:opacity-35`}
          >
            <span className="max-sm:sr-only">{shown < last ? bentoCells[shown + 1].eyebrow : "Next"}</span>
            <HiArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={() => onChange(null)}
        className="press absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-surface text-ink"
      >
        <HiXMark aria-hidden="true" className="h-5 w-5" />
      </button>
    </Panel>
  );
};

export default BoxPanel;
