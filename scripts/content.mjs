// Turns the documents of the lynx repository, and guides/, into the site's content, so the docs
// never drift from the source. The repository is LYNX_REPO, or ../Lynx. Needs Go, to ask Den for its help.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { Marked } from "marked";
import { libraryPages } from "./library.mjs";

const repo = resolve(process.env.LYNX_REPO ?? "../Lynx");
const BLOB = "https://github.com/thelynxden/lynx/blob/main/docs/";
const read = f => readFileSync(join(repo, "docs", f), "utf8").replace(/\r/g, "");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = s => s.toLowerCase().replace(/<[^>]*>|`/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = s => s.replace(/<pre[\s\S]*?<\/pre>|<button[\s\S]*?<\/button>/g, " ").replace(/<[^>]*>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const LYNX = /(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(abstract|annotation|as|async|await|break|case|catch|class|continue|default|do|else|enum|export|extends|false|final|finally|for|from|if|implements|import|interface|is|native|new|null|private|protected|public|return|static|struct|super|switch|this|throw|true|try|var|void|while)\b|(@\w+|\b(?:string|boolean|character|integer|double|float|long|short|byte|u(?:byte|short|integer|long)|[A-Z]\w*)\b)|\b(\d[\w.]*)\b|\b([a-z]\w*)(?=\s*\()/g;
// A build file: its own words, and Lynx in its tasks.
const LYNXB = new RegExp(LYNX.source.replace("|as|", "|as|let|profile|run|task|when|include|"), "g");
const SHELL = /(#.*)|("(?:[^"\\\n]|\\.)*")|^(\$?\s*(?:cargo|git|cd|den|lynxc|go)\b)/gm;
const YAML = /(#.*)|("(?:[^"\\\n]|\\.)*")|^(\s*(?:- )?[\w-]+)(?=:)/gm;
function paint(src, re) {
  let html = "", at = 0;
  for (const m of src.matchAll(re)) {
    html += esc(src.slice(at, m.index)) + `<span class="tok-${"csktnf"[m.slice(1).findIndex(Boolean)]}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return html + esc(src.slice(at));
}
const grammars = { java: LYNX, lynx: LYNX, lynxb: LYNXB, sh: SHELL, yaml: YAML };

const spec = read("Specification.md"), std = read("StandardLibrary.md"), grammar = read("Grammar.md");
const chapters = Object.fromEntries(spec.split(/^## (?=\d+\. )/m).slice(1).map(c => {
  const [, n, title] = c.match(/^(\d+)\. (.*)/);
  return [n, { n, title: title.trim(), slug: slug(title), body: c.slice(c.indexOf("\n") + 1).replace(/^---\s*$/gm, "") }];
}));
const MENU = [
  ["Basics", [5, 6, 4, 8, 10, 16, 17, 7]],
  ["Types", [11, 12, 13, 14, 15, 22]],
  ["Larger programs", [19, 20, 18, 21, 9]],
];
const REFERENCE = [3, 24, 25, 23];
const published = new Set([...MENU.flatMap(g => g[1]), ...REFERENCE].map(String));

// "§4.6" becomes a link that names the section
const sections = {};
for (const c of Object.values(chapters)) {
  if (!published.has(c.n)) continue;
  sections[c.n] = [`/${c.slug}`, c.title];
  for (const [, id, t] of c.body.matchAll(/^### (\d+\.\d+) (.*)$/gm)) sections[id] = [`/${c.slug}#${slug(t)}`, plain(t.replace(/`/g, ""))];
}
function references(html, own = {}) {
  return html.split(/(<pre[\s\S]*?<\/pre>|<code>.*?<\/code>)/).map((part, i) => i % 2 ? part :
    part.replace(/(Architecture(?:\.md)?(?:<\/a>)? |Specification )?§(\d+(?:\.\d+)?)/g, (all, doc = "", id) => {
      if (doc.startsWith("Architecture")) return doc.includes("</a>") ? "Architecture</a>" : `<a href="${BLOB}Architecture.md">Architecture</a>`;
      const s = (!doc && own[id]) || sections[id];
      return s ? `<a href="${s[0]}">${esc(s[1])}</a>` : `<a href="${BLOB}Specification.md">Specification</a>`;
    }).replace(/\((<a href="\/[^"]*">[^<]*<\/a>)\)/g, "(see $1)")).join("");
}

function page(id, title, md, extra = {}) {
  const used = new Set(), toc = [];
  const marked = new Marked({ renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens).replace(/^\d+(\.\d+)*\.? /, "");
      let anchor = slug(plain(html)); while (used.has(anchor)) anchor += "-2"; used.add(anchor);
      const level = Math.max(2, depth - 1);
      if (level === 2) toc.push([anchor, plain(html)]);
      return `<h${level} id="${anchor}"><a href="#${anchor}">${html}</a></h${level}>\n`;
    },
    code({ text, lang }) {
      const g = grammars[(lang || "").split(" ")[0]];
      if (lang === "output") return `<div class="output"><p>Prints</p><pre tabindex="0"><samp>${esc(text)}</samp></pre></div>\n`;
      return `<div class="block"><pre tabindex="0"><code>${g ? paint(text, g) : esc(text)}</code></pre><button class="copy">Copy</button></div>\n`;
    },
    table(token) {
      const cell = t => this.parser.parseInline(t.tokens);
      return `<div class="scroll"><table><thead><tr>${token.header.map(h => `<th scope="col">${cell(h)}</th>`).join("")}</tr></thead><tbody>${token.rows.map(r => `<tr>${r.map(c => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>\n`;
    },
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      const to = { "StandardLibrary.md": "/std/core", "Grammar.md": "/grammar" }[href] ?? (/^(https?:|#|\/)/.test(href) ? href : BLOB + href);
      return `<a href="${to}">${text}</a>`;
    },
  } });
  let html = marked.parse(md.trim());
  if (extra.refs) html = references(html, extra.refs);
  delete extra.refs;
  // Text of each section, for search
  const parts = html.split(/<h2 id="([^"]+)">/);
  const text = [["", "", plain(parts[0]) || toc.map(t => t[1]).join(", ")]];
  for (let i = 1; i < parts.length; i += 2) text.push([parts[i], toc.find(t => t[0] === parts[i])[1], plain(parts[i + 1].replace(/^.*?<\/h2>/, ""))]);
  return { id, title, html, toc, text, ...extra };
}

const guide = id => {
  const text = readFileSync(`guides/${id}.md`, "utf8").replace(/\r/g, ""), end = text.indexOf("\n");
  return page(id, text.slice(2, end).trim(), text.slice(end), { edit: `https://github.com/thelynxden/docs/edit/main/guides/${id}.md` });
};
const pages = [], menu = [];
const add = (group, list) => { menu.push([group, list.map(p => p.id)]); pages.push(...list); };

add("Start here", [
  guide("install"),
  guide("first-project"),
  guide("project-file"),
]);
const chapter = n => { const c = chapters[n]; return page(c.slug, c.title, c.body, { refs: true, edit: "https://github.com/thelynxden/lynx/edit/main/docs/Specification.md" }); };
for (const [group, list] of MENU) add(group, list.map(chapter));
const library = libraryPages(repo, Object.fromEntries(std.split(/^## (?=`lynx:)/m).slice(1).map(m => [m.match(/^`(lynx:\w+)`/)[1], m.slice(m.indexOf("\n") + 1)])), page);
add("Standard library", library.filter(p => !p.parent));

// go run would rebuild Den for every command
const work = mkdtempSync(join(tmpdir(), "lynx-docs-")), den = join(work, "den.exe");
execFileSync("go", ["build", "-o", den, "./cmd/den"], { cwd: join(repo, "den"), stdio: "inherit" });
const denHelp = cmd => execFileSync(den, [cmd, "--help"], { encoding: "utf8" }).replace(/\r/g, "").trim();
const denMd = "Den is the package manager and build tool that ships with Lynx. Run its commands inside a project folder.\n\n" + ["new", "run", "build", "test", "add", "remove", "update", "login", "publish", "whoami", "logout", "task", "tasks", "fmt", "doc", "clean", "migrate"].map(cmd => {
  const help = denHelp(cmd);
  const about = help.slice(0, help.indexOf("\n\nUsage:")), usage = help.match(/Usage:\n\s+(.*)/)[1].replace(" [flags]", "");
  const flags = help.match(/\nFlags:\n([\s\S]*?)(\n\n|$)/)[1].split("\n").map(l => l.match(/^\s+(?:-\w, )?(--[\w-]+)(?: (\w+))?\s{2,}(.*)$/)).filter(f => f && f[1] !== "--help");
  return `## den ${cmd}\n\n${about.replace(/\/\*\*.*?\*\//, "`$&`").replace(/(--\w+)/g, "`$1`").replace(/<(\w+)>/g, "`<$1>`")}${/[.]$/.test(about) ? "" : "."}\n\n\`\`\`sh\n${usage}\n\`\`\`\n` + (flags.length ? `\n| Option | What it does |\n|---|---|\n${flags.map(f => `| \`${f[1]}${f[2] ? ` <${f[2]}>` : ""}\` | ${f[3]} |`).join("\n")}\n` : "");
}).join("\n");
rmSync(work, { recursive: true });
const codes = [...readFileSync(join(repo, "crates/lynx_diagnostics/src/codes.rs"), "utf8").matchAll(/^ *(E\d{4}): "(.*)"/gm)].map(m => [m[1], m[2]]);
const errorIndex = `When the compiler reports an error it prints a code, such as \`E0136\`. Search for the code, or paste the whole message into the search box. In a terminal, \`lynxc --explain E0136\` prints the same page.\n\n| Code | Problem |\n|---|---|\n${codes.map(([c, t]) => `| [${c}](/${c}) | [${t}](/${c}) |`).join("\n")}`;
add("Reference", [
  page("den", "Den commands", denMd, { edit: null }),
  page("errors", "Error codes", errorIndex, { edit: null }),
  ...REFERENCE.map(chapter),
  page("grammar", "Grammar", grammar.slice(grammar.search(/^## /m)), { edit: "https://github.com/thelynxden/lynx/edit/main/docs/Grammar.md", refs: Object.fromEntries([...grammar.matchAll(/^##+ (\d+(?:\.\d+)?)\.? (.*)$/gm)].map(([, id, t]) => [id, [`/grammar#${slug(t)}`, t.replace(/`/g, "")]])) }),
]);
// As lynxc --explain prints it, without its heading
const explain = code => readFileSync(join(repo, "crates/lynx_diagnostics/explanations", `${code}.md`), "utf8").replace(/\r/g, "")
  .replaceAll("//~ ERROR", "// error").replaceAll("//~ WARNING", "// warning").replace(/^# .*\n/, "");
const errors = codes.map(([code, title]) => page(code, `${code}: ${title.replace(/`/g, "")}`, explain(code), { parent: "errors", edit: null }));

// menu.json is part of the program; the rest is fetched when it is needed
const all = [...pages, ...library.filter(p => p.parent), ...errors], ids = new Set(all.map(p => p.id));
if (ids.size !== all.length) throw new Error("two pages have the same address");
if (new Set(all.map(p => p.id.toLowerCase())).size !== all.length) throw new Error("two addresses differ only in case, which Windows and macOS cannot store");
for (const p of all) for (const [, to, anchor] of p.html.matchAll(/href="(\/[^"#]*)?(?:#([^"]*))?"/g)) {
  const target = to ? all.find(q => q.id === to.slice(1)) : p;
  if (!target || (anchor && !target.html.includes(`id="${anchor}"`))) throw new Error(`${p.id} links to ${to ?? ""}#${anchor ?? ""}, which does not exist`);
}
rmSync("public/content", { recursive: true, force: true });
mkdirSync("public/content", { recursive: true });
mkdirSync("src/content", { recursive: true });
const siblings = p => p.parent ? all.filter(q => q.parent === p.parent) : pages;
for (const { text, ...p } of all) {
  const list = siblings(p), i = list.findIndex(q => q.id === p.id), near = q => q && [q.id, q.title];
  mkdirSync(dirname(`public/content/${p.id}`), { recursive: true });
  writeFileSync(`public/content/${p.id}.json`, JSON.stringify({ ...p, about: text[0][2].slice(0, 155), previous: near(list[i - 1]), next: near(list[i + 1]) }));
}
writeFileSync("public/content/search.json", JSON.stringify(all.map(p => ({ id: p.id, title: p.title, error: p.parent === "errors", text: p.text }))));
writeFileSync("src/content/menu.json", JSON.stringify(menu.map(([name, list]) => ({ name, pages: list.map(id => ({ id, title: pages.find(p => p.id === id).title })) })), null, 1));
console.log(`${all.length - errors.length} pages and ${errors.length} error codes from ${repo}`);
