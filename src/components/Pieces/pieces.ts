/**
 * Single source of truth for the six pieces: the list on Home and the panels
 * it opens both read from here.
 */

export interface PiecePoint {
  title: string;
  body: string;
}

export interface PieceStat {
  value: string;
  label: string;
}

export interface PiecePage {
  /** Opening paragraph, set large. */
  lead: string;
  points: PiecePoint[];
  stats?: PieceStat[];
  quote?: string;
  toolkit?: string[];
  cta?: { label: string; to: string };
}

export interface Piece {
  id: string;
  /** Its colour, and the text colour on it (4.5:1 or better). */
  color: string;
  ink: string;
  eyebrow: string;
  title: string;
  page: PiecePage;
}

/** Order matters: it is the reading order of the panels. */
export const pieces: Piece[] = [
  {
    id: "synergy",
    color: "#e4d9c6",
    ink: "#2b2219",
    eyebrow: "Philosophy",
    title: "Like rice and stew — inseparable by nature.",
    page: {
      lead: "Design and engineering aren't different phases. They are the same soul in different forms — drawn and built in the same pass, so nothing is lost in translation.",
      points: [
        {
          title: "One vocabulary",
          body: "Type scale, colour and motion rules are written once, then consumed by both the canvas and the code.",
        },
        {
          title: "Built in the same breath",
          body: "Layout, state and motion are decided together — not handed off in a file and re-interpreted later.",
        },
        {
          title: "Taste over trend",
          body: "Fewer effects, better chosen. The restraint is the design; everything else is decoration.",
        },
      ],
      quote: "If you can feel the seam between the design and the build, neither one is finished.",
    },
  },
  {
    id: "aaron",
    color: "#4d3b2e",
    ink: "#f4ede3",
    eyebrow: "The Architect",
    title: "Aaron Ezeala.",
    page: {
      lead: "Full-stack engineer working where interface fidelity meets system durability. I build the product surface and the machinery that keeps it honest.",
      points: [
        {
          title: "Interfaces",
          body: "React and TypeScript, with motion and accessibility treated as requirements rather than polish.",
        },
        {
          title: "Systems",
          body: "Django and Go services modelled around the domain, not around the framework's convenience.",
        },
        {
          title: "Delivery",
          body: "From schema to shipped screen — one owner, one thread of intent, no hand-off gaps.",
        },
      ],
      stats: [
        { value: "End-to-end", label: "Product ownership" },
        { value: "Full-stack", label: "Depth of scope" },
      ],
      cta: { label: "Read the full story", to: "/about" },
    },
  },
  {
    id: "experience",
    color: "#c9b391",
    ink: "#2b2219",
    eyebrow: "Experience",
    title: "Years in the craft.",
    page: {
      lead: "Shipping production software across product teams and studios — the kind of work where the deadline is real and the users are not hypothetical.",
      points: [
        {
          title: "Product teams",
          body: "Embedded with designers and product managers, owning the front end and its contract with the API.",
        },
        {
          title: "Studios",
          body: "Short, intense builds where the whole stack is on the table from day one and nothing is decorative.",
        },
        {
          title: "Production",
          body: "Instrumentation, migrations and the unglamorous maintenance that keeps software alive past launch week.",
        },
      ],
      stats: [
        { value: "Years", label: "In the craft" },
        { value: "2", label: "Sides of the stack" },
      ],
    },
  },
  {
    id: "technology",
    color: "#d0a05c",
    ink: "#2b2219",
    eyebrow: "Tech",
    title: "Bleeding edge.",
    page: {
      lead: "Modern stacks, chosen deliberately — never for novelty alone. The right tool is the one that still makes sense in the second year.",
      points: [
        {
          title: "Django",
          body: "Batteries included: auth, admin and a data model that holds its shape under real usage.",
        },
        {
          title: "React + TypeScript",
          body: "Typed component systems, with motion that degrades gracefully and semantics that survive it.",
        },
        {
          title: "Go",
          body: "Small, fast services where concurrency is the point and the binary is the deployment.",
        },
      ],
      toolkit: ["Django", "React", "TypeScript", "Go", "PostgreSQL"],
    },
  },
  {
    id: "speed",
    color: "#8e2f22",
    ink: "#f7ebdc",
    eyebrow: "Speed",
    title: "Precision enthusiast.",
    page: {
      quote: "Speed isn't just a metric; it's a discipline.",
      lead: "Performance is a feature. Every millisecond is accounted for — in the bundle, in the query, and in the frame.",
      points: [
        {
          title: "Budgeted",
          body: "Interaction under 100 ms, motion at 60 fps, and a bundle that earns every kilobyte it asks for.",
        },
        {
          title: "Measured",
          body: "Profiling before opinion. The flame graph settles arguments faster than taste ever will.",
        },
        {
          title: "Engineered",
          body: "Precision isn't polish applied at the end; it's a constraint held from the first commit.",
        },
      ],
      stats: [
        { value: "<100ms", label: "Interaction" },
        { value: "60fps", label: "Motion" },
      ],
    },
  },
  {
    id: "curated",
    color: "#3a2c22",
    ink: "#f4ede3",
    eyebrow: "Work",
    title: "Curated Engineering.",
    page: {
      lead: "Case studies from platforms built end to end — the brief, the constraints, and the decisions that survived contact with production.",
      points: [
        {
          title: "Problem first",
          body: "Every case starts with the constraint, not the screenshot. What was actually hard here?",
        },
        {
          title: "End to end",
          body: "Data model, API, interface and the deploy that carries it — one continuous surface.",
        },
        {
          title: "Outcomes",
          body: "What changed, what it cost, and what I would do differently with the next build.",
        },
      ],
      cta: { label: "View case studies", to: "/work" },
    },
  },
];
