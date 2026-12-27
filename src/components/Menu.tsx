import { GroupName } from "./groups.tsx";
import { menu } from "../content.ts";

export function Menu({ current }: { current?: string }) {
  return menu.map(g => (
    <section key={g.name} className="mb-[26px]">
      <h2 className="mb-1.5 ml-3.5 text-base/[1.4] font-bold"><GroupName name={g.name} /></h2>
      <ul>
        {g.pages.map(p => (
          <li key={p.id}>
            <a href={`/${p.id}`} aria-current={p.id === current ? "page" : undefined}
              className="block rounded-r-md border-l-3 border-transparent px-3 py-[4.5px] text-base/[1.4] text-slate hover:bg-white/50 hover:text-ink aria-[current]:border-eye aria-[current]:font-[650] aria-[current]:text-ink">{p.title}</a>
          </li>
        ))}
      </ul>
    </section>
  ));
}
