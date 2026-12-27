// The standard library's pages: one for each module, type, function, and method. Signatures and
// short descriptions come from its source (docs/reference/library.json in the lynx repository),
// explanations and examples from docs/reference/<module>.md, whose examples are tested there.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const REPO = "https://github.com/thelynxden/lynx";
const KINDS = [["type", "Built-in types"], ["class", "Classes"], ["interface", "Interfaces"], ["struct", "Structs"], ["enum", "Enums"], ["annotation", "Annotations"], ["function", "Functions"], ["variable", "Variables"]];
const code = s => "`" + s + "`";
const cell = s => s.replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
const summary = text => cell(text.split("\n\n")[0]).replace(/^(.*?[.:])\s.*$/, "$1");

/** What a `declare` block says about something the compiler makes: signatures, then tags. */
function declared(block) {
  const lines = block.split("\n"), tag = (name, i) => lines.filter(l => l.startsWith(`@${name} `)).map(l => l.slice(name.length + 2)).map(l => i ? [l.slice(0, l.indexOf(" ")), l.slice(l.indexOf(" ") + 1)] : l);
  return {
    signatures: lines.filter(l => l && !l.startsWith("@")),
    params: tag("param", true).map(([name, text]) => ({ name, text })), returns: tag("return")[0] ?? null, throws: tag("throws", true).map(([type, text]) => ({ type, text })),
  };
}

/** The modules in the order of `summaries`, which has the text for those without a file of their own. */
export function libraryPages(repo, summaries, page) {
  const dir = join(repo, "docs/reference"), data = JSON.parse(readFileSync(join(dir, "library.json"), "utf8"));
  const modules = Object.keys(summaries).map(name => {
    const short = name.slice(5), file = join(dir, `${short}.md`), own = existsSync(file);
    const [intro, ...parts] = own ? readFileSync(file, "utf8").replace(/\r/g, "").split(/^## /m) : [summaries[name]];
    const notes = new Map(parts.map(p => [p.slice(0, p.indexOf("\n")), p.slice(p.indexOf("\n") + 1).trim()]));
    const items = [];
    const item = (name, kind, group) => {
      let note = notes.get(name) ?? "", made = null;
      note = note.replace(/^```declare\n([\s\S]*?)\n```\n*/, (_, block) => { made = declared(block); return ""; });
      notes.delete(name);
      const docs = group.map(g => g.doc).filter(Boolean), first = (key, by) => [...new Map(docs.flatMap(d => d[key]).map(x => [x[by], x])).values()];
      const it = {
        name, kind, note, members: [], id: `std/${short}/${name.replace(".", "/")}`,
        description: [...new Set(docs.map(d => d.description))].join("\n\n"),
        signatures: made?.signatures ?? group.map(g => g.signature), params: made?.params ?? first("params", "name"), throws: made?.throws ?? first("throws", "type"),
        returns: made?.returns ?? docs.find(d => d.returns)?.returns ?? null, deprecated: docs.find(d => d.deprecated)?.deprecated, see: docs.flatMap(d => d.see), examples: docs.flatMap(d => d.examples),
      };
      items.push(it);
      return it;
    };
    const grouped = list => [...Map.groupBy(list, x => x.name)];
    for (const [name, entries] of grouped(data.find(m => m.name === `lynx:${short}`).entries)) {
      const type = item(name, entries[0].kind, entries), members = entries[0].members;
      type.constructors = members.filter(m => m.kind === "constructor");
      type.fields = [...members.filter(m => m.kind === "field"), ...entries[0].constants];
      type.members = grouped(members.filter(m => m.kind === "method")).map(([m, group]) => item(`${name}.${m}`, "method", group));
    }
    // What the compiler makes, which only the file knows
    for (const name of [...notes.keys()]) if (!name.includes(".")) Object.assign(item(name, "type", []), { constructors: [], fields: [] });
    for (const name of [...notes.keys()]) items.find(i => i.name === name.split(".")[0]).members.push(item(name, "method", []));
    return { name, short, intro: intro.replace(/^# .*\n/, ""), items, edit: own ? `${REPO}/edit/main/docs/reference/${short}.md` : `${REPO}/edit/main/stdlib/${short}.lynx` };
  });

  const everywhere = Map.groupBy(modules.flatMap(m => m.items), i => i.name);
  const find = (module, owner, name) => {
    const n = name.trim().replace("#", "."), all = everywhere.get(n) ?? [];
    return module.items.find(i => i.name === `${owner}.${n}`) ?? module.items.find(i => i.name === n) ?? (all.length === 1 ? all[0] : undefined);
  };

  const pages = [];
  for (const m of modules) {
    const link = (owner, name, label = name) => { const to = find(m, owner, name); return to ? `[${code(label)}](/${to.id})` : code(label); };
    const inline = (owner, s) => s.replace(/\{@link\s+([^\s}]+)\s*([^}]*)\}/g, (_, n, label) => link(owner, n, label || n)).replace(/\{@code\s+([^}]*)\}/g, (_, c) => code(c));
    const row = (owner, i) => `| [${code(i.name.split(".").at(-1))}](/${i.id}) | ${summary(inline(owner, i.description || i.note.split("```")[0]))} |`;
    const table = (head, rows) => rows.length ? `| ${head} | |\n|---|---|\n${rows.join("\n")}\n\n` : "";
    const parts = (owner, i) => (i.params.length ? `## Parameters\n\n${i.params.map(p => `- ${code(p.name)}: ${cell(inline(owner, p.text))}`).join("\n")}\n\n` : "")
      + (i.returns ? `## Returns\n\n${inline(owner, i.returns.replace(/^[a-z]/, c => c.toUpperCase()))}\n\n` : "") + (i.throws.length ? `## Throws\n\n${i.throws.map(t => `- ${link(owner, t.type)} ${cell(inline(owner, t.text))}`).join("\n")}\n\n` : "");

    pages.push(page(`std/${m.short}`, m.name, m.intro + "\n\n" + KINDS.map(([kind, title]) => {
      const rows = m.items.filter(i => i.kind === kind).map(i => row("", i));
      return rows.length ? `## ${title}\n\n${table("Name", rows)}` : "";
    }).join(""), { refs: true, edit: m.edit }));

    for (const i of m.items) {
      const owner = i.name.split(".")[0], at = i.note.search(/^```java/m), prose = at < 0 ? i.note : i.note.slice(0, at).trim();
      const examples = at < 0 ? i.examples.map(e => "```java\n" + e + "\n```").join("\n\n") : i.note.slice(at);
      const method = i.kind === "method" || i.kind === "function";
      const overrides = method && !i.note && i.signatures.some(s => s.includes("@Override"));
      let md = (i.deprecated !== undefined && i.deprecated !== null ? `**Deprecated.** ${inline(owner, i.deprecated)}\n\n` : "") + inline(owner, i.description) + "\n\n"
        + (i.signatures.length ? "```java\n" + i.signatures.join("\n") + "\n```\n\n" : "");
      if (overrides) md += `It overrides the method of a type that ${link("", owner)} extends or implements.\n\n`;
      if (method) md += parts(owner, i) + (prose ? `## Details\n\n${prose}\n\n` : "");
      else md += prose + "\n\n" + (i.params.length ? parts(owner, i) : "");
      if (examples) md += `## Example\n\n${examples}\n\n`;
      if (!method) {
        const made = i.constructors ?? [];
        if (made.length) md += "## Constructor\n\n```java\n" + made.map(c => c.signature).join("\n") + "\n```\n\n"
          + [...new Map(made.flatMap(c => c.doc?.params ?? []).map(p => [p.name, p])).values()].map(p => `- ${code(p.name)}: ${cell(inline(owner, p.text))}`).join("\n") + "\n\n";
        // Their exact names are the anchors that editors link to
        const fields = (i.fields ?? []).map(f => `| <a id="${f.name}"></a>${code(f.signature?.replace(/;$/, "") ?? f.name)} | ${f.doc ? summary(inline(owner, f.doc.description)) : ""} |`);
        md += (fields.length ? `## ${i.kind === "enum" ? "Constants" : "Fields"}\n\n` : "") + table("Name", fields) + (i.members.length ? "## Methods\n\n" : "") + table("Name", i.members.map(x => row(owner, x)));
      }
      if (i.see.length) md += `## See also\n\n${i.see.map(s => `- ${/^[\w.#]+$/.test(s.trim()) ? link(owner, s.trim()) : inline(owner, s)}`).join("\n")}\n\n`;
      const trail = [[`std/${m.short}`, m.name]];
      if (i.name.includes(".")) trail.push([`std/${m.short}/${owner}`, owner]);
      pages.push(page(i.id, i.name, md, { refs: true, edit: m.edit, parent: `std/${m.short}`, trail }));
    }
  }
  return pages;
}
