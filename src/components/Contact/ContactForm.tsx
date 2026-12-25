import { Suspense, lazy, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { HiArrowRight } from "react-icons/hi2";
import emailjs from "@emailjs/browser";
import { hasWebGL, usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import type { Slot } from "../Three/PaperPlane";
import { EMAIL } from "./email";

const PaperPlane = lazy(() => import("../Three/PaperPlane"));

type SubmitStatus = "success" | "error" | null;

interface FormData {
  from_name: string;
  reply_to: string;
  subject: string;
  message: string;
}

const EMPTY_FORM: FormData = {
  from_name: "",
  reply_to: "",
  subject: "",
  message: "",
};

/** One-tap subject lines — they just fill the Subject field. */
const TOPICS = ["New product", "Backend / API", "Freelance build", "Full-time role", "Just saying hi"];

/** Pressed into the card, the way buttons stand proud of it. */
const fieldClasses =
  "w-full rounded-xl border border-ink/25 bg-canvas px-4 py-3.5 text-base text-ink shadow-[var(--shadow-press)] transition-colors placeholder:text-muted hover:border-ink/45 focus:border-accent";

const labelClasses = "mb-2 block text-[15px] font-semibold";

const ContactForm = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>(null);

  const pickTopic = (topic: string) => {
    setFormData((prev) => ({ ...prev, subject: topic }));
    if (submitStatus) setSubmitStatus(null);
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (submitStatus) setSubmitStatus(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      await emailjs.sendForm(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        formRef.current,
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      );
      setSubmitStatus("success");
      setFormData(EMPTY_FORM);
    } catch (error) {
      console.error("Failed to send message:", error);
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* Where the desk pad goes, measured so the canvas can draw it there. */
  const still = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const card = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  useEffect(() => {
    if (!webgl || !card.current || !pad.current) return;
    const measure = () => {
      const c = card.current!.getBoundingClientRect();
      const p = pad.current!.getBoundingClientRect();
      const next = { x: p.left - c.left, y: p.top - c.top, w: p.width, h: p.height };
      setSlot((s) => (s && s.x === next.x && s.y === next.y && s.w === next.w && s.h === next.h ? s : next));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(card.current);
    ro.observe(pad.current);
    return () => ro.disconnect();
  }, [webgl]);

  return (
    <div ref={card} className="relative rounded-[24px] bg-surface p-5 shadow-[var(--card-shadow)] sm:p-8 md:p-10">
      <h2 className="text-2xl font-black tracking-tight md:text-3xl">Send a message</h2>
      <p className="mb-8 mt-2 text-muted">All fields are required. Pick a topic to fill in the subject.</p>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        aria-describedby="contact-status"
        aria-busy={isSubmitting}
        className="space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="from_name" className={labelClasses}>
              Your name
            </label>
            <input
              id="from_name"
              type="text"
              name="from_name"
              autoComplete="name"
              value={formData.from_name}
              onChange={handleChange}
              required
              className={fieldClasses}
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label htmlFor="reply_to" className={labelClasses}>
              Email address
            </label>
            <input
              id="reply_to"
              type="email"
              name="reply_to"
              autoComplete="email"
              inputMode="email"
              value={formData.reply_to}
              onChange={handleChange}
              required
              className={fieldClasses}
              placeholder="jane@company.com"
            />
          </div>
        </div>

        <fieldset className="border-0 p-0">
          <legend className={labelClasses}>What&apos;s it about?</legend>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((topic) => {
              const on = formData.subject === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickTopic(topic)}
                  className={`press min-h-11 rounded-full px-4 text-[15px] font-semibold ${
                    on ? "bg-accent text-canvas" : "bg-raised text-ink"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="subject" className={labelClasses}>
            Subject
          </label>
          <input
            id="subject"
            type="text"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            required
            className={fieldClasses}
            placeholder="Project inquiry"
          />
        </div>

        <div>
          <label htmlFor="message" className={labelClasses}>
            Message
          </label>
          <textarea
            id="message"
            name="message"
            rows={6}
            value={formData.message}
            onChange={handleChange}
            required
            className={`${fieldClasses} resize-y min-h-[160px]`}
            placeholder="Tell me about the product, timeline and what success looks like."
          />
        </div>

        <div
          id="contact-status"
          role="status"
          aria-live="polite"
          className="min-h-0"
        >
          {submitStatus === "success" && (
            <p className="rounded-xl bg-raised px-5 py-4 font-semibold text-ink">
              Message sent — thank you. I'll get back to you shortly.
            </p>
          )}
          {submitStatus === "error" && (
            <p className="rounded-xl border border-[#b3392b] bg-raised px-5 py-4 text-ink">
              Something went wrong and your message wasn't sent. Please try
              again, or email{" "}
              <a
                href={`mailto:${EMAIL}`}
                className="underline underline-offset-4 hover:text-ink"
              >
                {EMAIL}
              </a>{" "}
              directly.
            </p>
          )}
        </div>

        <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr] sm:gap-8">
          <button
            type="submit"
            disabled={isSubmitting}
            className="press inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-accent px-8 text-base font-bold text-canvas disabled:pointer-events-none disabled:opacity-60 max-sm:order-2"
          >
            {isSubmitting ? "Sending…" : "Send message"}
            <HiArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
          {webgl && <div ref={pad} aria-hidden="true" className="h-48 sm:h-56" />}
        </div>
      </form>

      {slot && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[24px]">
          <Suspense fallback={null}>
            <PaperPlane slot={slot} sent={submitStatus === "success"} still={still} />
          </Suspense>
        </div>
      )}
    </div>
  );
};

export default ContactForm;
