import { useMemo } from "react";
import { PROJECTS } from "./content";
import { engraved } from "./gl/decals";
import Mark from "./Mark";
import { useStyle } from "./style";
import Surface from "./Surface";

type Project = (typeof PROJECTS)[number];

const COMPOUNDS = ["soft", "medium", "hard", "inter", "wet"];

const Panel = ({ project, index }: { project: Project; index: number }) => {
  const { content } = useStyle();
  const look = useMemo(() => {
    const base = content.panels[index % content.panels.length];
    return base.engrave ? { ...base, eager: true, decal: engraved(project.short, content.panelFont) } : { ...base, eager: true };
  }, [content, index, project]);
  return (
    <div className="card-panel">
      <Surface look={look} />
      {!look.engrave && <span className={`card-short on-${look.kind === "cedar" ? "dark" : "light"}`}>{project.short}</span>}
    </div>
  );
};

const Card = ({ project: p, index, plain }: { project: Project; index: number; plain: number }) => {
  const [name, tail] = p.title.split(" — ");
  const body = (
    <>
      <div className="card-text">
        <h3>
          {name}
          {tail && <span> {tail}</span>}
        </h3>
        <p>{p.description}</p>
        <ul className="tags" aria-label="Built with">
          {p.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="card-meta">
          {p.role}
          <br />
          {p.period}
        </p>
      </div>
      {p.image ? (
        <div className="card-panel">
          <img src={p.image} alt="" loading="lazy" />
        </div>
      ) : (
        <Panel project={p} index={plain} />
      )}
      {p.url && (
        <span className="card-go">
          Visit site <Mark />
        </span>
      )}
    </>
  );
  const cls = `card compound-${COMPOUNDS[index % COMPOUNDS.length]}`;
  return (
    <li>
      {p.url ? (
        <a className={cls} href={p.url} target="_blank" rel="noreferrer">
          {body}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : (
        <article className={cls}>{body}</article>
      )}
    </li>
  );
};

const Cards = ({ ids }: { ids?: string[] }) => {
  const list = ids ? ids.map((id) => PROJECTS.find((p) => p.id === id)!) : PROJECTS;
  let plain = 0;
  return (
    <ul className="cards">
      {list.map((p, i) => (
        <Card key={p.id} project={p} index={i} plain={p.image ? 0 : plain++} />
      ))}
    </ul>
  );
};

export default Cards;
