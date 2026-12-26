import { useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight, HiXMark } from "react-icons/hi2";
import me from "../assets/me.webp";
import PiecePanel from "../components/Pieces/PiecePanel";
import PieceList from "../components/Home/PieceList";
import HeroSection from "../components/Home/HeroSection";
import SelectedWork from "../components/Home/SelectedWork";
import Panel from "../components/Shared/Panel";
import { useHoliday } from "../holidays/useHoliday";
import { useSanity } from "../hooks/useSanity";

interface SiteSettings {
  experience?: string;
}

const Home = () => {
  const [active, setActive] = useState<number | null>(null);
  const [photo, setPhoto] = useState(false);
  const { holiday, putAway } = useHoliday();
  const { data: settings } = useSanity<SiteSettings>(`*[_type == "siteSettings"][0]`);

  return (
    <>
      <HeroSection
        note={
          holiday && (
            <div className="mt-8 max-w-[19rem] border-t border-ink/10 pt-4 text-[15px] leading-relaxed md:mt-12">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="mb-3 h-12 w-12 fill-none stroke-accent stroke-[1.4]" strokeLinejoin="round" strokeLinecap="round">
                <path d={holiday.ornament} />
              </svg>
              <p>{holiday.greeting}</p>
              <div className="font-semibold text-accent underline-offset-4">
                <button type="button" onClick={putAway} className="min-h-11 underline">
                  Put away
                </button>
              </div>
            </div>
          )
        }
      >
        <PieceList onSelect={setActive} />
      </HeroSection>

      <SelectedWork />

      <section className="mx-auto max-w-7xl px-5 pb-24 pt-16 sm:px-6 md:px-8 md:pb-36 md:pt-28">
        <h2 className="text-[clamp(2.4rem,9vw,88px)] font-black uppercase leading-[0.88] tracking-[-0.06em]">
          Ready to <br />
          <span className="text-accent">accelerate?</span>
        </h2>
        <div className="mt-8 flex flex-col items-start gap-7 md:mt-10 md:flex-row md:items-center md:gap-12">
          <p className="max-w-[30ch] text-lg leading-relaxed text-muted">
            Design that moves. Engineering that lasts. Let&apos;s build the next one together.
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

      <PiecePanel
        active={active}
        onChange={setActive}
        experience={settings?.experience}
        onExpandImage={() => setPhoto(true)}
      />
      <Panel
        open={photo}
        onClose={() => setPhoto(false)}
        label="Photo of Aaron"
        className="max-h-none max-w-none overflow-hidden rounded-2xl bg-surface"
      >
        <img src={me} alt="Aaron, standing in front of a red Porsche" className="block max-h-[90svh] max-w-[92vw] object-contain" />
        <button
          type="button"
          aria-label="Close photo"
          onClick={() => setPhoto(false)}
          className="press absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-surface text-ink"
        >
          <HiXMark aria-hidden="true" className="h-5 w-5" />
        </button>
      </Panel>
    </>
  );
};

export default Home;
