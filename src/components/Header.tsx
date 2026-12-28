import { Menu, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Discord, Github } from "./brands.tsx";

export function Header({ reading, onSearch, onMenu }: { reading: boolean; onSearch(): void; onMenu(): void }) {
  const progress = useRef<HTMLElement>(null);
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => { if (/Mac/.test(navigator.userAgent)) setShortcut("⌘ K"); }, []);
  useEffect(() => {
    const update = () => {
      const room = document.documentElement.scrollHeight - innerHeight;
      progress.current!.style.transform = `scaleX(${reading && room > 0 ? Math.min(1, scrollY / room) : 0})`;
    };
    update();
    addEventListener("scroll", update, { passive: true }); addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, [reading]);
  return (
    <header className="sticky top-0 z-10 bg-frost">
      <div className="wrap flex items-center gap-3.5 py-3.5 md:gap-6">
        <button onClick={onMenu} className="inline-flex items-center gap-2 rounded-[10px] px-4 py-2 sm:py-1.5 text-base font-semibold shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-snow md:hidden"><Menu /><span className="max-sm:sr-only">Menu</span></button>
        <a href="/" aria-label="Lynx docs home" className="inline-flex items-center gap-2.5 whitespace-nowrap text-[1.3rem] font-[750] tracking-[-0.03em] [font-stretch:116%]">
          <img src="/mark.png" alt="" width="34" height="35" /><span>Lynx <span className="font-[450]">Docs</span></span>
        </a>
        <button onClick={onSearch} aria-label="Search the docs" className={`ml-auto flex items-center justify-between gap-10 rounded-[10px] bg-snow px-3.5 py-2 text-slate hover:shadow-[inset_0_0_0_1.5px_var(--color-slate)] md:min-w-[290px] md:pr-2.5 md:pl-4 ${reading ? "" : "invisible"}`}>
          <span className="inline-flex items-center gap-2"><Search /><span className="max-[26rem]:sr-only">Search<span className="hidden sm:inline"> the docs</span></span></span>
          <kbd className="hidden rounded-[5px] bg-frost px-[7px] py-[3px] font-mono text-[0.8rem] font-medium md:inline">{shortcut}</kbd>
        </button>
        <nav aria-label="Main" className="hidden gap-7 md:flex">
          <a href="https://lynxlang.dev" className="hover:underline">lynxlang.dev</a>
          <a href="https://discord.lynxlang.dev" className="inline-flex items-center gap-1.5 hover:underline"><Discord />Discord</a>
          <a href="https://github.com/thelynxden/lynx" className="inline-flex items-center gap-1.5 hover:underline"><Github />GitHub</a>
        </nav>
      </div>
      <i ref={progress} aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-eye" style={{ transform: "scaleX(0)" }} />
    </header>
  );
}
