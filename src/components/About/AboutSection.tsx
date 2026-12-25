import { useEffect, useMemo, useState } from "react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

const TIMELINE = [
  {
    when: "2025 to 2026",
    role: "Full-stack engineer",
    org: "IYF Studios",
    note: "Gamified education platform, in Django and React",
  },
  {
    when: "2024 to 2026",
    role: "Backend engineer",
    org: "Heckerbella",
    note: "Membership and recruitment platforms: RBAC, Celery, Redis",
  },
  {
    when: "Ongoing",
    role: "Open source",
    org: "libp2p, Linux",
    note: "Decentralised protocols and a hand-tuned Arch workstation",
  },
];

const TOOLKIT = [
  { group: "Core backend", tools: "Node.js, Python, Go" },
  { group: "Front end", tools: "React" },
  { group: "Architecture", tools: "Microservices" },
  { group: "Data and storage", tools: "PostgreSQL, Redis" },
  { group: "Infrastructure", tools: "Linux, Docker" },
];

const NUMBERS = [
  { value: "20+", label: "Projects delivered" },
  { value: "4+", label: "Years shipping" },
];

/** Lagos local time, so visitors know when a reply is realistic. */
const useLagosTime = () => {
  const fmt = useMemo(
    () => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" }),
    [],
  );
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 30_000);
    return () => window.clearInterval(id);
  }, [fmt]);
  return now;
};

const heading = "text-[clamp(1.75rem,3.4vw,2.75rem)] font-black leading-none tracking-[-0.035em]";
const social =
  "press inline-flex h-12 w-12 items-center justify-center rounded-full bg-raised text-ink hover:text-accent";

const AboutSection = () => {
  const lagos = useLagosTime();
  return (
    <section
      id="about"
      aria-label="Experience and toolkit"
      className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 sm:px-6 md:px-8 md:py-32"
    >
      <div className="grid gap-x-16 gap-y-16 md:grid-cols-12">
        <div className="md:col-span-7">
          <h2 className={heading}>Experience</h2>
          <ol className="mt-8 border-t border-ink/15">
            {TIMELINE.map((item) => (
              <li key={item.org} className="grid gap-1 border-b border-ink/15 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <p className="text-[15px] text-muted sm:pt-0.5">{item.when}</p>
                <div>
                  <p className="text-lg font-bold">
                    {item.role}, <span className="text-accent">{item.org}</span>
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{item.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <dl className="mt-10 flex flex-wrap gap-x-16 gap-y-6">
            {NUMBERS.map((n) => (
              <div key={n.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-[15px] text-muted">{n.label}</dt>
                <dd className="font-display text-5xl font-black tracking-tighter">{n.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="md:col-span-5">
          <h2 className={heading}>Toolkit</h2>
          <dl className="mt-8 border-t border-ink/15">
            {TOOLKIT.map((t) => (
              <div key={t.group} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-4">
                <dt className="text-[15px] text-muted">{t.group}</dt>
                <dd className="text-right font-semibold">{t.tools}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 rounded-[20px] bg-surface p-6 shadow-[var(--shadow-rest)] md:p-7">
            <h2 className="text-lg font-bold">Open to full-time and contract roles</h2>
            <p className="mt-1.5 text-[15px] text-muted">
              Lagos, Nigeria, where it is <time className="font-semibold text-ink">{lagos}</time>
            </p>
            <div className="mt-5 flex gap-3">
              <a
                href="https://github.com/blacac3"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub (opens in a new tab)"
                className={social}
              >
                <FaGithub size={19} aria-hidden="true" />
              </a>
              <a
                href="https://linkedin.com/in/aaron-ezeala"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn (opens in a new tab)"
                className={social}
              >
                <FaLinkedin size={19} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
