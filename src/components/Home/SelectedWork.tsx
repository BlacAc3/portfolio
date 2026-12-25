import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";
import { StillCover } from "../Projects/covers";
import { projectsData } from "../Projects/projects";

const picks = projectsData.slice(0, 3);

/** Three projects, resting on the page. The rest live on Work. */
const SelectedWork = () => (
  <section
    aria-labelledby="selected-work"
    className="mx-auto max-w-7xl px-5 pt-16 sm:px-6 md:px-8 md:pt-28"
  >
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h2 id="selected-work" className="text-[clamp(2rem,5vw,3.5rem)] font-black leading-none tracking-[-0.04em]">
        Selected work
      </h2>
      <Link
        to="/work"
        className="inline-flex min-h-11 items-center gap-2.5 text-[15px] font-bold text-ink transition-colors hover:text-accent"
      >
        All {projectsData.length} projects
        <HiArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </div>
    <ul className="mt-8 grid gap-10 md:mt-12 md:grid-cols-3 md:gap-8">
      {picks.map((p) => (
        <li key={p.id} className="flex flex-col">
          <div aria-hidden="true" className="aspect-[4/3] overflow-hidden rounded-2xl bg-surface p-4 shadow-[var(--shadow-rest)]">
            <StillCover project={p} />
          </div>
          <h3 className="mt-5 text-2xl font-bold leading-tight tracking-tight">{p.title}</h3>
          <p className="mt-1.5 text-[15px] text-accent">{p.role}</p>
          <p className="mt-2 text-[15px] text-muted">{p.tech.join(", ")}</p>
        </li>
      ))}
    </ul>
  </section>
);

export default SelectedWork;
