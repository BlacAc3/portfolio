import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";
import ProjectsSection from "../components/Projects/ProjectsSection";
import Stack from "../components/Projects/Stack";

const NUMBERS = [
  { value: "8", label: "Projects" },
  { value: "3", label: "Production systems" },
  { value: "2", label: "Teams" },
  { value: "3", label: "Client sites" },
];

const Work = () => (
  <>
    <header className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-28 sm:px-6 md:px-8 md:pt-36 lg:grid-cols-12 lg:items-center lg:gap-10">
      <div className="lg:col-span-6">
        <h1 className="text-[clamp(3rem,8.6vw,112px)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
          Selected <br />
          <span className="text-accent">works</span>
        </h1>
        <p className="mt-7 max-w-[32rem] text-lg leading-relaxed text-muted md:mt-9 md:text-xl md:leading-relaxed">
          A collection of high-impact digital products, ranging from SaaS architectures to immersive frontend
          experiences.
        </p>
        <dl className="mt-9 grid grid-cols-2 gap-x-10 gap-y-5 sm:flex">
          {NUMBERS.map((n) => (
            <div key={n.label} className="flex flex-col-reverse">
              <dt className="mt-0.5 text-[15px] text-muted">{n.label}</dt>
              <dd className="font-display text-4xl font-black tracking-tight">{n.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="lg:col-span-6">
        <Stack />
      </div>
    </header>

    <ProjectsSection />

    <section aria-labelledby="work-cta" className="mx-auto max-w-7xl px-5 py-24 sm:px-6 md:px-8 md:py-36">
      <h2 id="work-cta" className="text-[clamp(2.1rem,5.4vw,4.25rem)] font-black leading-[0.95] tracking-[-0.045em]">
        Ready to start a project?
      </h2>
      <div className="mt-7 flex flex-col items-start gap-7 md:flex-row md:items-center md:gap-12">
        <p className="max-w-[34ch] text-lg leading-relaxed text-muted">
          Tell me what you are building — I usually reply within a day.
        </p>
        <Link
          to="/contact"
          className="press inline-flex min-h-14 items-center gap-3 rounded-full bg-accent px-8 text-base font-bold text-canvas"
        >
          Start a conversation
          <HiArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
  </>
);

export default Work;
