import { useState } from "react";
import { HiArrowUpRight, HiXMark } from "react-icons/hi2";
import Panel from "../Shared/Panel";
import { StillCover } from "./covers";
import { projectsData, type Project } from "./projects";

const featured = projectsData.slice(0, 3);
const others = projectsData.slice(3);

const hostOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const VisitLink = ({ url }: { url: string }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold underline decoration-accent decoration-2 underline-offset-8 transition-colors hover:text-accent"
  >
    Visit live site
    <HiArrowUpRight aria-hidden="true" className="h-4 w-4" />
    <span className="sr-only">(opens in a new tab)</span>
  </a>
);

const Featured = ({ project: p, flip }: { project: Project; flip: boolean }) => (
  <li className="grid items-center gap-7 md:grid-cols-12 md:gap-12">
    <div
      aria-hidden="true"
      className={`aspect-[4/3] overflow-hidden rounded-[24px] bg-surface p-4 shadow-[var(--card-shadow)] sm:p-6 md:col-span-7 ${flip ? "md:order-2" : ""}`}
    >
      <StillCover project={p} />
    </div>
    <div className="md:col-span-5">
      <p className="text-[15px] text-muted">{p.period}</p>
      <h3 className="mt-2 text-[clamp(1.9rem,3.6vw,3rem)] font-black leading-[0.98] tracking-[-0.035em]">{p.title}</h3>
      <p className="mt-3 font-semibold text-accent">{p.role}</p>
      <p className="mt-5 max-w-[52ch] leading-relaxed">{p.description}</p>
      <p className="mt-4 text-[15px] text-muted">{p.tech.join(", ")}</p>
    </div>
  </li>
);

const Row = ({ project: p, onOpen }: { project: Project; onOpen: () => void }) => {
  const cover = (
    <span aria-hidden="true" className="block h-full w-full">
      <StillCover project={p} compact />
    </span>
  );
  const frame = "block aspect-[3/2] w-full max-w-[18rem] overflow-hidden rounded-xl bg-surface shadow-[var(--shadow-rest)]";
  return (
    <li className="grid gap-5 border-t border-ink/15 py-8 sm:grid-cols-[13rem_1fr] sm:gap-8 lg:grid-cols-[13rem_1.1fr_1.3fr] lg:gap-10">
      {p.url ? (
        <button type="button" onClick={onOpen} aria-label={`Preview ${p.title}`} className={`press ${frame}`}>
          {cover}
        </button>
      ) : (
        <div className={frame}>{cover}</div>
      )}
      <div>
        <h3 className="text-2xl font-bold leading-tight tracking-tight">{p.title}</h3>
        <p className="mt-1.5 text-[15px] text-accent">{p.role}</p>
        <p className="mt-1.5 text-[15px] text-muted">{p.period}</p>
      </div>
      <div className="sm:col-start-2 lg:col-start-3">
        <p className="max-w-[52ch] leading-relaxed">{p.description}</p>
        <p className="mt-3 text-[15px] text-muted">{p.tech.join(", ")}</p>
        {p.url && (
          <div className="mt-3">
            <VisitLink url={p.url} />
          </div>
        )}
      </div>
    </li>
  );
};

const ProjectsSection = () => {
  const [open, setOpen] = useState(false);
  // Kept while the panel closes, so the site doesn't vanish mid-fade.
  const [site, setSite] = useState<Project | null>(null);
  return (
    <section id="projects" className="mx-auto max-w-7xl px-5 pt-10 sm:px-6 md:px-8 md:pt-16">
      <h2 className="sr-only">Projects</h2>
      <ul className="grid gap-16 md:gap-28">
        {featured.map((p, i) => (
          <Featured key={p.id} project={p} flip={i % 2 === 1} />
        ))}
      </ul>
      <ul className="mt-20 border-b border-ink/15 md:mt-32">
        {others.map((p) => (
          <Row
            key={p.id}
            project={p}
            onOpen={() => {
              setSite(p);
              setOpen(true);
            }}
          />
        ))}
      </ul>

      <Panel
        open={open}
        onClose={() => setOpen(false)}
        label={site ? `${site.title}, live site` : "Live site"}
        className="h-[min(94svh,60rem)] w-[min(100%-1.5rem,88rem)] max-w-none overflow-hidden rounded-[24px] border border-ink/10 bg-surface shadow-[var(--card-shadow)]"
      >
        {site?.url && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <p className="min-w-0 truncate text-[15px] text-muted">{hostOf(site.url)}</p>
              <div className="flex shrink-0 items-center gap-5">
                <VisitLink url={site.url} />
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="press grid h-11 w-11 place-items-center rounded-full bg-raised"
                >
                  <HiXMark aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
            </div>
            {/* The live site loads only once it has been asked for. */}
            {open && <iframe src={site.url} title={site.title} className="w-full flex-1 border-0 bg-white" />}
          </div>
        )}
      </Panel>
    </section>
  );
};

export default ProjectsSection;
