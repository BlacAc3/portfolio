import { projectsData } from "../components/Projects/projects";
import type { SurfaceOptions } from "./gl/engine";
import * as decals from "./gl/decals";
import { gate } from "./gl/gate";
import { starter } from "./gl/starter";
import { steering } from "./gl/steering";
import { wheels } from "./gl/wheels";

export type Style = "pitlane" | "garden";

type Look = Omit<SurfaceOptions, "day">;

/** Where a plate's object sits: right of centre, clear of the big title. */
const right =
  (size: number, y = 0.56) =>
  (w: number, h: number): [number, number, number] =>
    w < 720 ? [w * 0.6, h * 0.72, Math.min(w * 0.37, h * 0.235)] : [w * 0.775, h * y, Math.min(w * 0.19, h * size)];

/** Where a solid object stands: middle and size, as shares of the plate, on desktop and on phones. */
const stand =
  (x: number, y: number, bw: number, bh: number, px: number, py: number, pw: number, ph: number) =>
  (w: number, h: number): [number, number, number] =>
    w < 720 ? [w * px, h * py, Math.min(w * pw, h * ph)] : [Math.min(w * x, w - 1.75 * Math.min(w * bw, h * bh)), h * y, Math.min(w * bw, h * bh)];

export interface Plate {
  id: string;
  title: string;
  action: string;
  notes: { title: string; body: string }[];
  look: Look;
  /** Says in a few words why this object stands for this service. */
  line?: string;
  /** Text colour that stays readable on this material. */
  on: "dark" | "light";
}

/** What Aaron does for clients. Every claim and number here comes from his resume. */
const SERVICES = [
  {
    id: "web",
    title: "Web apps",
    action: "Build your app",
    notes: [
      { title: "Whole stack", body: "From the database table to the React screen." },
      { title: "Used daily", body: "A school platform for 1,000+ students, teachers and parents." },
      { title: "Live data", body: "Dashboards fed by APIs I built." },
    ],
  },
  {
    id: "backend",
    title: "APIs & data",
    action: "Build your back end",
    notes: [
      { title: "Safe payments", body: "10,000 transactions a month, none charged twice." },
      { title: "Fast search", body: "50,000+ records, results in under 100 ms." },
      { title: "Clear access", body: "Each role sees only what it should." },
    ],
  },
  {
    id: "automation",
    title: "Automation",
    action: "Automate the work",
    notes: [
      { title: "Job queues", body: "About 5,000 emails and events a day, sent in the background." },
      { title: "Scripts", body: "Shell scripts for the jobs you repeat." },
      { title: "Webhooks", body: "Systems that talk, with every signature checked." },
    ],
  },
  {
    id: "servers",
    title: "Servers",
    action: "Ship with me",
    notes: [
      { title: "No downtime", body: "50+ releases without taking the site offline." },
      { title: "Built for rushes", body: "800,000 test requests, and not one ticket oversold." },
      { title: "Easy way back", body: "If a release goes wrong, one switch undoes it." },
    ],
  },
];

/** What he loves, as opposed to what he sells. */
export const ART = {
  title: ["Also an", "artist"] as [string, string],
  body: "I'm an engineer, and just as much an artist. I love designs that could only have been made one way, by someone who cared.",
  loves: [
    { title: "Unique", body: "Made for one person or one job, so it couldn't belong to anyone else." },
    { title: "Efficient", body: "Every line has a reason. Nothing is there just to fill the space." },
    { title: "Creative", body: "An idea you haven't seen before that still makes sense the first time you use it." },
  ],
};

const plates = (looks: Pick<Plate, "look" | "on" | "line">[]): Plate[] => SERVICES.map((s, i) => ({ ...s, ...looks[i] }));

interface StyleContent {
  name: string;
  themeColor: string;
  hero: { lines: string[]; words: string[]; lede: string; look: Look };
  tower: { title: [string, string]; body: string };
  services: [string, string];
  work: { title: [string, string]; body: string };
  faq: [string, string];
  close: { lines: string[]; word: string };
  plates: Plate[];
  /** Panels for projects that have no picture, in turn. */
  panels: Look[];
  panelFont: string;
}

export const STYLES: Record<Style, StyleContent> = {
  pitlane: {
    name: "Pit lane",
    themeColor: "#0f0d0c",
    hero: {
      lines: ["Fast.", "Efficient."],
      words: ["Finished with care."],
      lede: "Engineer and artist. I build web apps and the servers behind them.",
      look: { kind: "asphalt", scale: 2.6, band: 0.18 },
    },
    tower: {
      title: ["The", "grid"],
      body: "The tools I race with, in order. Lap times are samples, to show the board working.",
    },
    services: ["What I", "build"],
    work: { title: ["Race", "results"], body: "Projects taken from first sketch to the finish line." },
    faq: ["Pit", "questions"],
    close: { lines: ["Ready when the", "lights go out.", "Let's build", "something"], word: "quick." },
    plates: plates([
      {
        on: "light",
        line: "The part you see and touch.",
        look: { kind: "carbon", scale: 2.7, solid: steering, object: stand(0.71, 0.55, 0.2, 0.32, 0.5, 0.74, 0.31, 0.2), decal: decals.screen },
      },
      {
        on: "light",
        line: "Every request takes the right path.",
        look: { kind: "walnut", scale: 2.4, solid: gate, object: stand(0.715, 0.53, 0.2, 0.27, 0.48, 0.74, 0.29, 0.17), decal: decals.gate },
      },
      {
        on: "light",
        line: "One press does the rest.",
        look: { kind: "leather", scale: 3, solid: starter, object: stand(0.72, 0.52, 0.17, 0.215, 0.5, 0.75, 0.32, 0.165), decal: decals.start },
      },
      {
        on: "light",
        line: "A fresh set, always ready.",
        look: { kind: "aluminium", scale: 2.6, solid: wheels, object: stand(0.71, 0.545, 0.145, 0.225, 0.5, 0.73, 0.25, 0.145), decal: decals.tyre },
      },
    ]),
    panels: [
      { kind: "aluminium", scale: 2.6, engrave: 1 },
      { kind: "carbon", scale: 2.2 },
      { kind: "walnut", scale: 2 },
      { kind: "leather", scale: 2.6 },
    ],
    panelFont: '800 $px "Archivo", sans-serif',
  },
  garden: {
    name: "Garden",
    themeColor: "#ece7db",
    hero: {
      lines: ["Leave space.", "Then add"],
      words: ["care.", "intent.", "quiet."],
      lede: "I'm an engineer and an artist. I build web apps, APIs and the servers behind them the way a room is made ready for a guest: nothing extra, everything in its place.",
      look: { kind: "washi", scale: 2.6, band: 72 },
    },
    tower: {
      title: ["The", "shelf"],
      body: "Five tools, kept close and kept sharp. The one I reach for most sits at the top.",
    },
    services: ["What I", "make"],
    work: { title: ["Finished", "pieces"], body: "Work that has left the workshop, and work still on the bench." },
    faq: ["Before", "you ask"],
    close: { lines: ["The room", "is ready.", "Come in and"], word: "begin." },
    plates: plates([
      { on: "light", look: { kind: "indigo", scale: 3.6, object: right(0.4) } },
      { on: "dark", look: { kind: "cedar", scale: 2.4, object: right(0.36) } },
      { on: "light", look: { kind: "urushi", scale: 2.4, object: right(0.35) } },
      { on: "dark", look: { kind: "sand", scale: 2.7, object: right(0.42) } },
    ]),
    panels: [
      { kind: "washi", scale: 2.6, engrave: 1 },
      { kind: "indigo", scale: 3 },
      { kind: "cedar", scale: 2 },
      { kind: "urushi", scale: 2 },
    ],
    panelFont: '400 $px "Newsreader", serif',
  },
};

/** Real tools; the lap times are samples and the page says so. */
export const TOOLS = [
  { name: "Django", use: "Back end", compound: "soft", lap: "1:18.274", sectors: ["best", "best", "own"] },
  { name: "React", use: "Front end", compound: "medium", lap: "1:18.611", sectors: ["own", "best", "slow"] },
  { name: "Go", use: "Services", compound: "hard", lap: "1:19.032", sectors: ["slow", "own", "own"] },
  { name: "PostgreSQL", use: "Data", compound: "inter", lap: "1:19.408", sectors: ["own", "slow", "slow"] },
  { name: "Linux", use: "Everything under it", compound: "wet", lap: "1:19.950", sectors: ["slow", "slow", "own"] },
] as const;

export const SECTOR = { best: "fastest", own: "personal best", slow: "slower" } as const;

const SHORT: Record<string, string> = { "1": "EMS", "2": "RBAC", "4": "ARCH", "5": "P2P" };

export const PROJECTS = projectsData.map((p) => ({ ...p, short: SHORT[p.id] ?? p.title }));

export const FAQ = [
  { q: "What do you build?", a: "Full-stack web apps, APIs, payment systems and automations, plus the servers they run on. Mostly Python, Node.js, Go and React." },
  { q: "How quickly will I hear back?", a: "You get a personal answer within 24 hours. After that, a twenty minute call is enough to pin down goals, timeline and budget." },
  { q: "Where are you based?", a: "Lagos, Nigeria. I work with clients anywhere, in English or French." },
];

export const STATS = [
  { value: "20+", label: "projects delivered" },
  { value: "4+", label: "years shipping" },
  { value: "2", label: "spoken languages" },
];
