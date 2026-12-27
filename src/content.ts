import menuData from "./content/menu.json";

/** What scripts/content.mjs writes for each page. `toc` is [anchor, heading] pairs. */
export interface Page {
  id: string; title: string; html: string; toc: [string, string][];
  parent?: string; trail?: [string, string][]; edit: string | null; about: string;
  previous?: [string, string]; next?: [string, string];
}
export const menu: { name: string; pages: { id: string; title: string }[] }[] = menuData;

const cache = new Map<string, Page>();
export const remember = (p: Page) => cache.set(p.id, p);
export const cached = (id: string) => cache.get(id);

/** The page, or null when there is no such page. */
export async function load(id: string): Promise<Page | null> {
  const known = cache.get(id);
  if (known) return known;
  if (!/^[\w-]+(\/[\w-]+)*$/.test(id)) return null;
  const r = await fetch(`/content/${id}.json`);
  if (r.status === 404 || !r.headers.get("content-type")?.includes("json")) return null;
  if (!r.ok) throw new Error(`The server answered ${r.status}`);
  const page: Page = await r.json();
  remember(page);
  return page;
}
