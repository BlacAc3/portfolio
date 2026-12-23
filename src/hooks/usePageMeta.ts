import { useEffect } from "react";

const SITE = "https://blacac3.vercel.app";

interface PageMeta {
  title: string;
  description: string;
}

// Each route gets its own title, description and canonical URL, so search
// results show the right page instead of five copies of the home page.
const PAGES: Record<string, PageMeta> = {
  "/": {
    title: "Aaron Ezeala (BlacAc3) — Full-Stack Engineer | The Black Ace",
    description:
      "Aaron Ezeala (Ezeala Aaron Chidindu), known as BlacAc3 — full-stack engineer in Lagos building high-fidelity platforms with Django, React and Go. Selected works, toolkit and contact.",
  },
  "/work": {
    title: "Selected Works — Aaron Ezeala (BlacAc3)",
    description:
      "Case studies by Aaron Ezeala (BlacAc3): SaaS platforms, management systems and immersive frontends built with Django, React, Go and PostgreSQL.",
  },
  "/about": {
    title: "About Aaron Ezeala (BlacAc3) — Full-Stack Engineer",
    description:
      "About Aaron Ezeala (Ezeala Aaron Chidindu), BlacAc3: a full-stack engineer with a designer's eye, building platforms that are fast under load and calm to use.",
  },
  "/contact": {
    title: "Contact Aaron Ezeala (BlacAc3) — Hire a Full-Stack Engineer",
    description:
      "Get in touch with Aaron Ezeala (BlacAc3) about a new project. Full-stack web development with Django, React and Go.",
  },
  "/credits": {
    title: "Credits — The Black Ace (BlacAc3)",
    description: "Credits for the 3D models used on blacac3.vercel.app.",
  },
};

const setMeta = (selector: string, attr: string, value: string) => {
  document.querySelector(selector)?.setAttribute(attr, value);
};

export const usePageMeta = (pathname: string) => {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    const meta = PAGES[path] ?? PAGES["/"];
    const url = `${SITE}${path === "/" ? "/" : path}`;

    document.title = meta.title;
    setMeta('meta[name="description"]', "content", meta.description);
    setMeta('link[rel="canonical"]', "href", url);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[property="og:title"]', "content", meta.title);
    setMeta('meta[property="og:description"]', "content", meta.description);
    setMeta('meta[name="twitter:title"]', "content", meta.title);
    setMeta('meta[name="twitter:description"]', "content", meta.description);
  }, [pathname]);
};
