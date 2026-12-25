import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

interface PanelProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name. */
  label: string;
  className?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLDialogElement>) => void;
  children: ReactNode;
}

/**
 * The one overlay on the site. A native <dialog>, so the browser does the
 * hard parts: focus stays inside, Escape closes it, and focus goes back to
 * whatever was pressed. The motion lives under `.panel` in index.css.
 */
const Panel = ({ open, onClose, label, className = "", onKeyDown, children }: PanelProps) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={(e) => e.target === ref.current && onClose()}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      onKeyDown={onKeyDown}
      className={`panel m-auto overscroll-contain p-0 text-ink ${className}`}
    >
      {children}
    </dialog>
  );
};

export default Panel;
