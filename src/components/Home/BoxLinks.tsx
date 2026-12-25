import { bentoCells } from "../Bento3D/bentoData";

/** The same six pieces as plain buttons, so nothing is only in the 3D. */
const BoxLinks = ({ onSelect }: { onSelect: (index: number) => void }) => (
  <div className="mt-6 flex flex-col gap-3 border-t border-ink/10 pt-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
    <h2 className="text-[15px] font-normal text-muted">Design &amp; engineering, boxed into one system.</h2>
    <ul className="-mx-3 grid grid-cols-2 sm:flex sm:flex-wrap">
      {bentoCells.map((cell, i) => (
        <li key={cell.id}>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onSelect(i)}
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-[15px] font-semibold text-ink transition-colors hover:text-accent"
          >
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-[4px] ring-1 ring-ink/25"
              style={{ background: cell.glaze }}
            />
            {cell.eyebrow}
          </button>
        </li>
      ))}
    </ul>
  </div>
);

export default BoxLinks;
