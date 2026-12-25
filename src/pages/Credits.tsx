import { Link } from "react-router-dom";
import { MODEL_CREDITS } from "../components/Shelf/chapters";

const linkCls = "underline decoration-ink/25 underline-offset-2 hover:text-accent hover:decoration-accent";

/** CC BY 4.0 attribution for the 3D models on the About page's shelf. */
const Credits = () => (
  <div className="min-h-[100dvh] pt-32">
    <article className="mx-auto max-w-3xl px-6 pb-24">
      <p className="text-[15px] font-semibold text-accent">Credits</p>
      <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] md:text-6xl">3D models</h1>
      <p className="mt-6 max-w-2xl leading-relaxed text-muted">
        The shelf on the{" "}
        <Link className={linkCls} to="/about">
          About page
        </Link>{" "}
        uses these models from Sketchfab, under{" "}
        <a className={linkCls} href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" target="_blank">
          Creative Commons Attribution 4.0
        </a>
        . Thank you to their authors.
      </p>

      <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
        {MODEL_CREDITS.map((c) => (
          <li key={c.url} className="flex flex-col py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <a className={`${linkCls} py-2.5 font-semibold text-ink`} href={c.url} target="_blank" rel="noopener">
              {c.title}
            </a>
            <span className="text-[15px] text-muted">
              by{" "}
              <a className={`${linkCls} inline-block py-2.5`} href={c.authorUrl} target="_blank" rel="noopener">
                {c.author}
              </a>{" "}
              · CC BY 4.0
            </span>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-lg font-bold">Changes made</h2>
      <p className="mt-3 leading-relaxed text-muted">
        All models were optimised for the web (simplified meshes, compressed textures). Badges and lettering were
        removed from the Ferrari, and materials were restyled in the browser. The 812 is re-rigged for the exploded view, and its engine,
        transaxle and tyres are drawn in code.
      </p>

      <p className="mt-10 text-[15px] leading-relaxed text-muted">
        Ferrari and Ducati are trademarks of their respective owners. This site is not affiliated with or endorsed
        by either.
      </p>
    </article>
  </div>
);

export default Credits;
