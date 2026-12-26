import { pieces } from "../Pieces/pieces";

/** Six things about how I work. Each opens its own page in a panel. */
const PieceList = ({ onSelect }: { onSelect: (index: number) => void }) => (
  <div className="mt-16 md:mt-24">
    <h2 className="text-[15px] font-semibold text-muted">Design &amp; engineering, in one system.</h2>
    <ul className="mt-5 grid border-t border-ink/15 md:grid-cols-2 md:gap-x-12">
      {pieces.map((piece, i) => (
        <li key={piece.id} className="border-b border-ink/15">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onSelect(i)}
            className="group flex min-h-24 w-full flex-col justify-center py-5 text-left"
          >
            <span className="text-[15px] text-muted">{piece.eyebrow}</span>
            <span className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-black leading-[1.05] tracking-[-0.03em] transition-colors group-hover:text-accent">
              {piece.title.replace(" —", "\u00a0—")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export default PieceList;
