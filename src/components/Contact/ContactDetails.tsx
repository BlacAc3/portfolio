import { useState } from "react";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";
import { EMAIL } from "./email";

const socialLinks = [
  { label: "GitHub", href: "https://github.com/blacac3", icon: FaGithub },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/aaron-ezeala",
    icon: FaLinkedin,
  },
  { label: "Twitter / X", href: "https://twitter.com/blacac3_dev", icon: FaTwitter },
];

const STEPS = [
  ["Reply", "A personal answer within 24 hours."],
  ["Scope call", "Twenty minutes to pin down goals, timeline and budget."],
  ["Proposal", "A clear plan with milestones you can hold me to."],
];

const row = "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/15 py-4";
const link = "inline-block -my-2.5 break-all py-2.5 font-semibold underline decoration-ink/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";

/** The other ways to reach me, and what happens after you do. */
const ContactDetails = ({ className = "" }: { className?: string }) => {
  const [copied, setCopied] = useState(false);
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <div className={className}>
      <dl className="border-t border-ink/15 text-base">
        <div className={row}>
          <dt className="text-[15px] text-muted">Email</dt>
          <dd className="flex flex-wrap items-center gap-x-4">
            <a className={link} href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            <button type="button" onClick={copyEmail} className="-my-3 min-h-11 text-[15px] font-semibold text-accent">
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </dd>
        </div>
        <div className={row}>
          <dt className="text-[15px] text-muted">WhatsApp</dt>
          <dd>
            <a className={link} href="https://wa.me/2348059128741" target="_blank" rel="noopener noreferrer">
              +234 (805) 912-8741
            </a>
          </dd>
        </div>
        <div className={row}>
          <dt className="text-[15px] text-muted">Location</dt>
          <dd className="font-semibold">Lagos, Nigeria</dd>
        </div>
      </dl>

      <h2 className="mt-12 text-xl font-bold tracking-tight">What happens next</h2>
      <ol className="mt-4 space-y-3">
        {STEPS.map(([title, body]) => (
          <li key={title} className="leading-relaxed text-muted">
            <span className="font-semibold text-ink">{title}.</span> {body}
          </li>
        ))}
      </ol>

      <ul className="mt-9 flex gap-3" aria-label="Social profiles">
        {socialLinks.map(({ label, href, icon: Icon }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label} (opens in a new tab)`}
              className="press grid h-12 w-12 place-items-center rounded-full bg-raised hover:text-accent"
            >
              <Icon size={18} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ContactDetails;
