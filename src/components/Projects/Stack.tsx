const LAYERS = [
  { name: "Interface", tools: "React, motion, a11y" },
  { name: "API", tools: "Django, Go, RBAC" },
  { name: "Queue", tools: "Celery, Redis" },
  { name: "Data", tools: "PostgreSQL, search" },
];

/** The layers I build, from the top down. */
const Stack = () => (
  <dl aria-label="Layers I build" className="border-t border-ink/15">
    {LAYERS.map((l) => (
      <div key={l.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/15 py-6">
        <dt className="text-xl font-bold tracking-tight">{l.name}</dt>
        <dd className="text-[15px] text-muted">{l.tools}</dd>
      </div>
    ))}
  </dl>
);

export default Stack;
