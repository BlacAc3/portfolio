import jobApi from "../../assets/jobApi.webp";
import emida from "../../assets/site-emida.webp";
import glory from "../../assets/site-glory.webp";
import ibukun from "../../assets/site-ibukun.webp";

export type Visual = "schema" | "rbac" | "image" | "terminal" | "mesh" | "site";

export interface Project {
  id: string;
  title: string;
  description: string;
  period: string;
  role: string;
  tech: string[];
  visual: Visual;
  image?: string;
  url?: string;
}

export const projectsData: Project[] = [
  {
    id: "1",
    title: "Educational Management System",
    description:
      "Architected the backend and spearheaded frontend integration for a comprehensive gamified EMS using Django and React. Designed a complex relational database schema mapping intricate many-to-many relationships.",
    period: "Aug 2025 — Jun 2026",
    role: "Full Stack Engineer · IYF Studios",
    tech: ["Django", "React", "PostgreSQL"],
    visual: "schema",
  },
  {
    id: "2",
    title: "Membership Platform",
    description:
      "Engineered a secure, highly scalable membership platform using Django. Designed robust user provisioning workflows, implemented strict Role-Based Access Control (RBAC), and managed the database architecture for complex subscription lifecycles.",
    period: "Jan 2026 — Mar 2026",
    role: "Backend Engineer · Heckerbella",
    tech: ["Django", "RBAC", "PostgreSQL"],
    visual: "rbac",
  },
  {
    id: "3",
    title: "Job / Recruitment Platform",
    description:
      "Designed a multi-tenant backend utilizing Django and PostgreSQL. Engineered a highly concurrent job queue system using Celery and Redis for asynchronous processing. Integrated sub-millisecond full-text search capabilities.",
    period: "Aug 2024 — Mar 2025",
    role: "Backend Engineer · Heckerbella",
    tech: ["Django", "PostgreSQL", "Celery", "Redis"],
    visual: "image",
    image: jobApi,
  },
  {
    id: "4",
    title: "Linux Workstation",
    description:
      "Maintain a custom Arch-based (Hyprland) development environment. Proficient in shell scripting and system resource management.",
    period: "Ongoing",
    role: "Personal Project",
    tech: ["Arch Linux", "Hyprland", "Shell Scripting"],
    visual: "terminal",
  },
  {
    id: "5",
    title: "libp2p Decentralized Protocols",
    description:
      "Active interest in the libp2p ecosystem and decentralized network protocols.",
    period: "Ongoing",
    role: "Open Source",
    tech: ["libp2p", "Decentralized Networks"],
    visual: "mesh",
  },
  {
    id: "6",
    title: "Ibukun Odedele — Portfolio",
    description:
      "Designed and built a portfolio site for a Lagos-based content creator and videographer, giving her work and her café lifestyle magazine, One Sip at a Time, a home of their own.",
    period: "2026",
    role: "Creative Developer · Client Work",
    tech: ["React", "Vercel"],
    visual: "site",
    image: ibukun,
    url: "https://ibukun-odedele.vercel.app/",
  },
  {
    id: "7",
    title: "Glory Bamgboye — Portfolio",
    description:
      "Designed and built a personal site for a brand and content storyteller, presenting her story and work in a clean, editorial layout.",
    period: "2026",
    role: "Creative Developer · Client Work",
    tech: ["React", "Vercel"],
    visual: "site",
    image: glory,
    url: "https://oh-gloria.vercel.app/",
  },
  {
    id: "8",
    title: "Emida Properties",
    description:
      "Designed and built the website for Emida Properties Ltd., a real estate company, presenting the brand and its property offerings online.",
    period: "2026",
    role: "Creative Developer · Client Work",
    tech: ["React", "Cloudflare"],
    visual: "site",
    image: emida,
    url: "https://emida.ng",
  },
];
