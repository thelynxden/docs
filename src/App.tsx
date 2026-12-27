import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cached, load, menu, type Page } from "./content.ts";
import { Finder } from "./components/Finder.tsx";
import { GroupName } from "./components/groups.tsx";
import { Header } from "./components/Header.tsx";
import { MenuDialog, SearchDialog } from "./components/Dialogs.tsx";
import { Reader } from "./components/Reader.tsx";

interface View { page: Page | null; missing: boolean; failed?: boolean; scroll?: { y?: number; hash: string } }
const idOf = (path: string) => decodeURIComponent(path).replace(/^\/|\/$/g, "").replace(/\.html$/, "");
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function App(initial: { page: Page | null; missing: boolean }) {
  const [view, setView] = useState<View>(initial);
  const [dialog, setDialog] = useState<"search" | "menu" | null>(null);
  const main = useRef<HTMLElement>(null), homeInput = useRef<HTMLInputElement>(null);
  const latest = useRef(0);

  /** Shows the page at the current address. `y` is where the reader was, when going back. */
  const show = useCallback(async (y?: number) => {
    const turn = ++latest.current, id = idOf(location.pathname), scroll = { y, hash: location.hash.slice(1) };
    if (!id) return setView({ page: null, missing: false, scroll });
    try {
      const page = cached(id) ?? await load(id);
      if (turn === latest.current) setView({ page, missing: !page, scroll });
    } catch {
      if (turn === latest.current) setView({ page: null, missing: false, failed: true, scroll });
    }
  }, []);

  const go = useCallback((href: string) => {
    history.replaceState({ y: scrollY }, "");
    history.pushState(null, "", href);
    setDialog(null);
    void show();
  }, [show]);

  useEffect(() => {
    history.scrollRestoration = "manual";
    const saved: { y?: number } | null = history.state;
    // A reload keeps its place, and the development server starts without a page
    if (!initial.page && !initial.missing && location.pathname !== "/") void show(saved?.y);
    else if (saved?.y) scrollTo({ top: saved.y, behavior: "instant" });
    const back = (e: PopStateEvent) => { setDialog(null); void show(e.state?.y); };
    let timer = 0;
    const keep = () => { clearTimeout(timer); timer = window.setTimeout(() => history.replaceState({ y: scrollY }, ""), 150); };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.target) return;
      clearTimeout(timer);
      e.preventDefault();
      go(a.href);
    };
    addEventListener("popstate", back); addEventListener("scroll", keep, { passive: true }); document.addEventListener("click", click);
    return () => { clearTimeout(timer); removeEventListener("popstate", back); removeEventListener("scroll", keep); document.removeEventListener("click", click); };
  }, [go, show]);

  // After the new page is in place: its title, its scroll position, and focus for screen readers
  useClientLayoutEffect(() => {
    if (!view.scroll) return;
    document.title = view.page ? `${view.page.title}, Lynx documentation` : view.missing ? "Page not found, Lynx documentation" : "Lynx documentation";
    const { y, hash } = view.scroll, section = y === undefined && hash ? document.getElementById(decodeURIComponent(hash)) : null;
    if (section) section.scrollIntoView({ behavior: "instant" });
    else scrollTo({ top: y ?? 0, behavior: "instant" });
    if (y === undefined && !hash) main.current?.focus({ preventScroll: true });
  }, [view]);

  const openSearch = useCallback(() => { homeInput.current ? homeInput.current.focus() : setDialog("search"); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "");
      if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) { e.preventDefault(); openSearch(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [openSearch]);

  const { page } = view, current = page?.parent ?? page?.id;
  return (
    <>
      <a href="#main" onClick={e => { e.preventDefault(); main.current?.focus(); }} className="absolute -left-[999px] z-20 bg-snow px-3.5 py-2 focus:top-4 focus:left-4">Skip to content</a>
      <Header reading={!!page} onSearch={openSearch} onMenu={() => setDialog("menu")} />
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        {page ? <Reader key={page.id} page={page} /> : (
          <div className="wrap">
            <div className="mx-auto max-w-[760px] pt-[clamp(40px,10vh,110px)] pb-[70px]">
              <h1 className="display mb-7 animate-focus text-center text-[clamp(2.3rem,4.6vw,3.8rem)]">What are you looking for?</h1>
              {view.missing && <p className="mb-5 text-center text-slate">There is no page at this address. Search for it, or pick one below.</p>}
              {view.failed && <p className="mb-5 text-center text-slate">The page didn't load. Check your connection, then <button className="font-semibold underline" onClick={() => void show()}>try again</button>.</p>}
              <Finder go={go} inputRef={homeInput} className="min-h-[372px]" />
            </div>
            <div className="columns-[4_220px] gap-10 border-t-2 border-ink pt-12 pb-[110px]">
              {menu.map(g => (
                <section key={g.name} className="mb-[38px] break-inside-avoid">
                  <h2 className="mb-2.5 text-[1.3rem]/[1.2] font-[750] tracking-[-0.02em] [font-stretch:116%]"><GroupName name={g.name} /></h2>
                  <ul>{g.pages.map(p => <li key={p.id}><a href={`/${p.id}`} className="inline-block py-1 hover:underline">{p.title}</a></li>)}</ul>
                </section>
              ))}
            </div>
          </div>
        )}
      </main>
      <SearchDialog open={dialog === "search"} onClose={() => setDialog(null)} go={go} />
      <MenuDialog open={dialog === "menu"} onClose={() => setDialog(null)} current={current} />
    </>
  );
}
