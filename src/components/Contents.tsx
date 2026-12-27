import { useEffect, useRef } from "react";

/** The headings of the page; the blue mark covers the sections you can see. */
export function Contents({ toc }: { toc: [string, string][] }) {
  const list = useRef<HTMLUListElement>(null), mark = useRef<HTMLElement>(null);
  useEffect(() => {
    const items = [...list.current!.querySelectorAll("li")];
    const update = () => {
      if (!mark.current) return; // a frame can still run just after the page is left
      const tops = toc.map(([id]) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
      const end = document.querySelector("article > footer")?.getBoundingClientRect().top ?? Infinity;
      const seen = items.filter((_, i) => tops[i]! < innerHeight - 80 && (tops[i + 1] ?? end) > 110);
      items.forEach(li => li.toggleAttribute("data-seen", seen.includes(li)));
      const first = seen[0], last = seen.at(-1);
      mark.current.style.transform = `translateY(${first?.offsetTop ?? 0}px)`;
      mark.current.style.height = first && last ? `${last.offsetTop + last.offsetHeight - first.offsetTop}px` : "0px";
    };
    let queued = 0;
    const queue = () => { queued ||= requestAnimationFrame(() => { queued = 0; update(); }); };
    update();
    addEventListener("scroll", queue, { passive: true }); addEventListener("resize", queue);
    return () => { cancelAnimationFrame(queued); removeEventListener("scroll", queue); removeEventListener("resize", queue); };
  }, [toc]);
  return (
    <>
      <h2 className="mb-2 pl-3.5 font-bold">On this page</h2>
      <div className="relative border-l-3 border-silver">
        <i ref={mark} aria-hidden className="absolute top-0 -left-[3px] w-[3px] rounded-sm bg-eye transition-[transform,height] duration-250 ease-out" />
        <ul ref={list}>{toc.map(([id, title]) => <li key={id} className="text-slate data-seen:text-ink"><a href={`#${id}`} className="block py-1 pl-[11px] leading-[1.35] hover:text-ink">{title}</a></li>)}</ul>
      </div>
    </>
  );
}
