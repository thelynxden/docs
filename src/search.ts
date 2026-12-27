/** One page as scripts/content.mjs writes it; `text` is [anchor, heading, words] for each section. */
export interface Indexed { id: string; title: string; error: boolean; text: [string, string, string][] }
export interface Hit { href: string; title: string; heading: string; text: string }
interface Entry { page: Indexed; hit: Hit; title: string; heading: string; body: string }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const errorCode = (query: string) => query.match(/\bE\d{4}\b/i)?.[0].toUpperCase();
export const words = (query: string) => errorCode(query) ? [] : query.toLowerCase().split(/\s+/).filter(Boolean);

export function searcher(pages: Indexed[]) {
  const entries: Entry[] = pages.flatMap(page => page.text.map(([anchor, heading, text]) => ({
    page, hit: { href: `/${page.id}${anchor && `#${anchor}`}`, title: page.title, heading, text },
    title: page.title.toLowerCase(), heading: heading.toLowerCase(), body: text.toLowerCase(),
  })));

  return (query: string): Hit[] => {
    // A pasted compiler message is found by its code
    const code = errorCode(query);
    if (code) {
      const own = entries.filter(e => e.page.id === code).slice(0, 1);
      if (own.length) return [...own, ...entries.filter(e => !e.page.error && e.page.id !== "errors" && e.hit.text.includes(code)).slice(0, 4)].map(e => e.hit);
    }
    const terms = words(query).map(w => ({ w, whole: new RegExp(`(^|[^a-z0-9])${escape(w)}(?![a-z0-9])`, "g") }));
    if (!terms.length) return [];
    const score = (e: Entry) => {
      let total = e.page.error ? -4 : 0;
      for (const { w, whole } of terms) {
        const times = (t: string) => t.match(whole)?.length ?? 0;
        const starts = (t: string) => t.startsWith(w) || t.includes(` ${w}`) || t.includes(`:${w}`) || t.includes(`.${w}`);
        const rate = (t: string, start: number, inside: number) => starts(t) ? start : t.includes(w) ? inside : 0;
        const found = rate(e.title, e.heading ? 12 : 34, 8) + rate(e.heading, 22, 8) + rate(e.body, 3, 1);
        if (!found) return 0;
        const inBody = times(e.body);
        total += found + 3 * Math.min(inBody, 5) + (times(e.heading) ? 6 : 0) + (/^std\/\w+$/.test(e.page.id) && inBody ? 8 : 0)
          // `add` finds List.add, and `list` List
          + (!e.heading && e.title.split(/[.:]/).at(-1) === w ? 24 : 0);
      }
      return total;
    };
    return entries.map(e => [score(e), e] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, e]) => e.hit);
  };
}

/** Part of the text around the first match, split into plain and matching pieces. */
export function excerpt(text: string, terms: string[]): { text: string; match: boolean }[] {
  const lower = text.toLowerCase(), places = terms.map(t => lower.indexOf(t)).filter(i => i >= 0);
  const first = places.length ? Math.min(...places) : 0;
  const cut = text.slice(first > 60 ? text.indexOf(" ", first - 40) + 1 : 0).slice(0, 170);
  const marked = terms.filter(t => t.length > 1).map(escape);
  if (!marked.length) return [{ text: cut, match: false }];
  return cut.split(new RegExp(`(${marked.join("|")})`, "i")).map((t, i) => ({ text: t, match: i % 2 === 1 })).filter(p => p.text);
}
