import { Search as SearchIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { excerpt, searcher, words, type Hit } from "../search.ts";

const suggested: Hit[] = [
  ["install", "Install Lynx", "Build the compiler and run your first program"],
  ["first-project", "Your first project", "Create, run and test a project with Den"],
  ["null-safety", "Null safety", "How ?, ?., ?? and !! work, and when a check is enough"],
  ["lynx-collections", "lynx:collections", "List, Map, Set and sorting"],
  ["errors", "Error codes", "What each compiler error means, with a fix"],
].map(([id, title, text]) => ({ href: `/${id}`, title: title!, heading: "", text: text! }));

type Search = ReturnType<typeof searcher>;
let index: Promise<Search> | undefined;
/** The index is fetched once, the first time someone reaches for search. */
function loadIndex() {
  index ??= fetch("/content/search.json").then(r => { if (!r.ok) throw new Error(`The server answered ${r.status}`); return r.json(); }).then(searcher);
  index.catch(() => { index = undefined; });
  return index;
}

interface Props { go(href: string): void; inputRef?: RefObject<HTMLInputElement | null>; className?: string }
export function Finder({ go, inputRef, className = "" }: Props) {
  const id = useId(), list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search | null>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(0);
  const ready = () => { loadIndex().then(s => { setSearch(() => s); setFailed(false); }, () => setFailed(true)); };

  useEffect(() => { if (inputRef && matchMedia("(hover: hover)").matches) inputRef.current?.focus({ preventScroll: true }); }, [inputRef]);
  const typed = query.trim();
  const hits = useMemo(() => typed ? search?.(typed) ?? [] : suggested, [typed, search]);
  const terms = typed ? words(typed) : [];

  function onKeyDown(e: KeyboardEvent) {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hits.length) {
      e.preventDefault();
      const next = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
      setAt(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    }
    const hit = hits[at];
    if (e.key === "Enter" && hit) go(hit.href);
  }
  return (
    <div>
      <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-[1.3rem] text-slate" />
      <input ref={inputRef} value={query} onChange={e => { setQuery(e.target.value); setAt(0); ready(); }} onFocus={ready} onKeyDown={onKeyDown}
        type="text" role="combobox" aria-expanded={hits.length > 0} aria-controls={id} aria-activedescendant={hits.length ? `${id}-${at}` : undefined}
        aria-label="Search the docs, or paste a compiler error" placeholder="Search, or paste a compiler error" autoComplete="off" spellCheck={false}
        className="w-full rounded-xl border-2 border-ink bg-snow py-[18px] pr-[22px] pl-[56px] text-xl font-medium placeholder:font-normal placeholder:text-slate focus:outline-3 focus:outline-offset-0 focus:outline-eye" />
      </div>
      <ul ref={list} id={id} role="listbox" aria-label="Results" className={`mt-3 ${hits.length ? className : ""}`}>
        {hits.map((h, i) => (
          <li key={h.href} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => i !== at && setAt(i)} className="group">
            <a href={h.href} tabIndex={-1} className="block min-h-[72px] rounded-[10px] px-3.5 py-2.5 group-aria-selected:bg-eye/25 md:px-[22px]">
              <strong className="text-[1.08rem] font-[650]">{h.heading || h.title}{h.heading && <span className="font-normal text-slate"> in {h.title}</span>}</strong>
              <p className="truncate text-[0.97rem]/[1.4] text-slate group-aria-selected:text-[#33364a]">
                {excerpt(h.text, terms).map((p, j) => p.match ? <mark key={j} className="bg-transparent font-[650] text-eye-deep">{p.text}</mark> : p.text)}
              </p>
            </a>
          </li>
        ))}
      </ul>
      {typed && !hits.length && (
        <p role="status" className={`px-[22px] py-5 text-slate ${className}`}>
          {failed ? "Search didn't load. Check your connection and type again." : search ? <>Nothing matches. Try one word, such as <b>list</b>, or an error code, such as <b>E0136</b>.</> : "Searching"}
        </p>
      )}
    </div>
  );
}
