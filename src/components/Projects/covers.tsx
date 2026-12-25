import type { Project } from "./projects";

/* ------------------------------------------------------------------ */
/* Covers — drawn, not faked: each one diagrams what the project is.   */
/* ------------------------------------------------------------------ */
const gold = "var(--color-accent)";

const SchemaCover = () => {
  const tables = [
    { x: 40, y: 50, w: 120, rows: 4, label: "students" },
    { x: 250, y: 30, w: 120, rows: 3, label: "courses" },
    { x: 250, y: 170, w: 120, rows: 3, label: "enrolments" },
    { x: 440, y: 90, w: 110, rows: 4, label: "badges" },
  ];
  return (
    <svg viewBox="20 10 550 270" className="h-full w-full">
      {[
        "M160 80 C 205 80, 205 200, 250 200",
        "M310 100 L 310 170",
        "M370 200 C 405 200, 405 120, 440 120",
        "M160 110 C 210 110, 200 60, 250 60",
      ].map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          strokeOpacity="0.8"
          strokeWidth="1.6"
          strokeDasharray="4 5"
          style={{ stroke: gold }}
        />
      ))}
      {tables.map((t) => (
        <g key={t.label}>
          <rect x={t.x} y={t.y} width={t.w} height={28 + t.rows * 18} rx="10" style={{ fill: "var(--color-canvas)", stroke: "rgb(var(--ink-rgb)/0.12)" }} />
          <rect x={t.x} y={t.y} width={t.w} height="26" rx="10" style={{ fill: "rgb(var(--accent-rgb)/0.14)" }} />
          <text x={t.x + 12} y={t.y + 18} fontSize="13" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600" style={{ fill: gold }}>
            {t.label}
          </text>
          {Array.from({ length: t.rows }).map((_, r) => (
            <rect key={r} x={t.x + 12} y={t.y + 36 + r * 18} width={t.w * (0.45 + ((r * 37) % 40) / 100)} height="6" rx="3" style={{ fill: "rgb(var(--ink-rgb)/0.28)" }} />
          ))}
        </g>
      ))}
    </svg>
  );
};

const RbacCover = () => (
  <svg viewBox="50 20 500 260" className="h-full w-full">
    {[120, 88, 56].map((r, i) => (
      <circle key={r} cx="295" cy="150" r={r} fill="none" strokeOpacity={0.2 + i * 0.22} strokeWidth="1.2" style={{ stroke: gold }} strokeDasharray={i === 0 ? "2 8" : i === 1 ? "14 6" : undefined} />
    ))}
    <path d="M295 118 l26 10 v18 c0 18 -12 30 -26 36 c-14 -6 -26 -18 -26 -36 v-18 z" strokeWidth="1.4" style={{ fill: "rgb(var(--accent-rgb)/0.16)", stroke: gold }} />
    {[
      ["Admin", 70, 70],
      ["Member", 450, 80],
      ["Billing", 80, 230],
      ["Guest", 455, 225],
    ].map(([l, x, y]) => (
      <g key={l as string}>
        <rect x={x as number} y={(y as number) - 14} width="78" height="24" rx="12" style={{ fill: "var(--color-canvas)", stroke: "rgb(var(--ink-rgb)/0.14)" }} />
        <text x={(x as number) + 39} y={(y as number) + 2} textAnchor="middle" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif" style={{ fill: "rgb(var(--ink-rgb)/0.7)" }}>
          {l}
        </text>
      </g>
    ))}
  </svg>
);

const TerminalCover = ({ compact }: { compact: boolean }) => (
  <div className={`flex h-full w-full flex-col overflow-hidden rounded-lg border border-black/20 bg-[#191512] leading-6 text-[#f4ede3] ${compact ? "whitespace-nowrap text-[11px]" : "text-[13px]"}`}>
    <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
      <span className="h-2 w-2 rounded-full bg-white/20" />
      <span className="h-2 w-2 rounded-full bg-white/20" />
      <span className="h-2 w-2 rounded-full bg-[#dcb077]" />
      <span className="ml-3 text-[#b9ad9d]">~/.config/hypr</span>
    </div>
    <div className="flex-1 overflow-hidden px-4 py-3">
      <p><span className="text-[#dcb077]">❯</span> uname -sr</p>
      <p className="text-[#b9ad9d]">Linux 6.x-arch</p>
      <p><span className="text-[#dcb077]">❯</span> hyprctl workspaces | rg id</p>
      <p className="text-[#b9ad9d]">workspace ID 1 (code) · 2 (web) · 3 (term)</p>
      <p><span className="text-[#dcb077]">❯</span> ./sync-dotfiles.sh --dry-run</p>
      <p className="text-[#b9ad9d]">✓ 42 files in sync</p>
      <p>
        <span className="text-[#dcb077]">❯</span>{" "}
        <span className="inline-block h-3.5 w-2 translate-y-0.5 bg-[#dcb077]" />
      </p>
    </div>
  </div>
);

const MeshCover = () => {
  const nodes: [number, number][] = [
    [90, 80], [200, 50], [320, 95], [470, 60], [130, 200], [260, 180], [390, 210], [510, 170], [300, 260],
  ];
  const links: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 2], [5, 6], [6, 7], [3, 7], [5, 8], [6, 8], [1, 5],
  ];
  return (
    <svg viewBox="0 0 590 300" className="h-full w-full">
      {links.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} strokeOpacity="0.7" strokeWidth="1.8" strokeDasharray="3 5" style={{ stroke: gold }} />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="17" style={{ fill: "rgb(var(--accent-rgb)/0.08)" }} />
          <circle cx={x} cy={y} r="7" strokeWidth="1.8" style={{ fill: i === 5 ? gold : "var(--color-raised)", stroke: gold }} />
        </g>
      ))}
    </svg>
  );
};

/** A still cover for any project. `compact` is for small thumbnails. */
export const StillCover = ({ project, compact = false }: { project: Project; compact?: boolean }) => {
  if (project.image) {
    return (
      <img
        src={project.image}
        alt=""
        loading="lazy"
        className={`h-full w-full object-cover object-top ${compact ? "" : "rounded-xl"}`}
      />
    );
  }
  const inner =
    project.visual === "schema" ? (
      <SchemaCover />
    ) : project.visual === "rbac" ? (
      <RbacCover />
    ) : project.visual === "mesh" ? (
      <MeshCover />
    ) : (
      <TerminalCover compact={compact} />
    );
  return <div className={`flex h-full w-full items-center justify-center ${compact ? "p-2" : ""}`}>{inner}</div>;
};
