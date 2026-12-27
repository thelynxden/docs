import { ArrowLeft, ArrowRight } from "lucide-react";
import { memo, useEffect, useRef, type MouseEvent } from "react";
import type { Page } from "../content.ts";
import { Github } from "./brands.tsx";
import { Contents } from "./Contents.tsx";
import { Menu } from "./Menu.tsx";

const column = "sticky top-[72px] hidden max-h-[calc(100vh-72px)] overflow-y-auto py-9 [scrollbar-color:var(--color-silver)_transparent] [scrollbar-width:thin]";

export function Reader({ page }: { page: Page }) {
  const side = useRef<HTMLElement>(null), current = page.parent ?? page.id;
  useEffect(() => {
    const here = side.current?.querySelector<HTMLElement>("[aria-current]");
    if (here && side.current) side.current.scrollTop = here.offsetTop - side.current.clientHeight / 2;
  }, [current]);
  return (
    <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-12 md:grid-cols-[230px_minmax(0,720px)] md:justify-start xl:grid-cols-[230px_minmax(0,720px)_200px] xl:justify-between">
      <nav ref={side} aria-label="Documentation" className={`${column} md:block`}><Menu current={current} /></nav>
      <article className="min-w-0 pt-10 pb-[100px]">
        {page.trail && <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap gap-2 text-slate">{page.trail.map(([id, title]) => <span key={id} className="after:ml-2 after:content-['/']"><a href={`/${id}`} className="underline underline-offset-[0.2em] hover:text-ink">{title}</a></span>)}</nav>}
        <h1 className="display mb-7 animate-focus text-[clamp(2.1rem,4vw,3.3rem)] wrap-anywhere">{page.title}</h1>
        <Prose html={page.html} />
        <footer className="mt-16 grid grid-cols-2 gap-4 border-t-2 border-ink pt-7 text-[1.1rem] font-[650]">
          {page.previous && <Step to={page.previous} label="Previous" />}
          {page.next && <Step to={page.next} label="Next" end />}
          {page.edit && <a href={page.edit} className="col-span-2 mt-3 inline-flex items-center gap-2 justify-self-start text-base font-normal underline underline-offset-[0.2em]"><Github />Edit this page on GitHub</a>}
        </footer>
      </article>
      <nav aria-label="On this page" className={`${column} text-[0.95rem] xl:block`}>{page.toc.length > 1 && <Contents toc={page.toc} />}</nav>
    </div>
  );
}

function Step({ to: [id, title], label, end }: { to: [string, string]; label: string; end?: boolean }) {
  return <a href={`/${id}`} className={`min-w-0 wrap-anywhere underline underline-offset-[0.2em] ${end ? "col-start-2 text-right" : ""}`}><span className={`flex items-center gap-1.5 text-[0.95rem] font-normal text-slate ${end ? "justify-end" : ""}`}>{!end && <ArrowLeft />}{label}{end && <ArrowRight />}</span>{title}</a>;
}

async function copy(e: MouseEvent) {
  const button = (e.target as Element).closest(".copy"), code = button?.previousElementSibling;
  if (!button || !code) return;
  try { await navigator.clipboard.writeText(code.textContent ?? ""); button.textContent = "Copied"; }
  catch { button.textContent = "Copy failed"; }
  setTimeout(() => { button.textContent = "Copy"; }, 1600);
}
/** The HTML comes from scripts/content.mjs, built from our own repositories. */
const Prose = memo(({ html }: { html: string }) => <div className="prose" onClick={copy} dangerouslySetInnerHTML={{ __html: html }} />);
