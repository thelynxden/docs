// Writes one HTML file per page, so every address works on GitHub Pages, without JavaScript, and in search engines.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { render } from "./dist-ssr/entry-server.js";

const SITE = "https://docs.lynxlang.dev";
const template = readFileSync("dist/index.html", "utf8");
for (const marker of ["<!--head-->", "<!--app-->", "<!--data-->"]) if (!template.includes(marker)) throw new Error(`dist/index.html has no ${marker}`);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function write(file, path, page, title, about) {
  const head = `<title>${esc(title)}</title>\n    <meta name="description" content="${esc(about)}" />\n    <meta property="og:title" content="${esc(title)}" />\n    `
    + (path === null ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${SITE}${path}" />`);
  // The home page has no data, and 404.html has null
  const data = page || path === null ? `<script type="application/json" id="page">${JSON.stringify(page).replace(/</g, "\\u003c")}</script>` : "";
  writeFileSync(`dist/${file}`, template.replace("<!--head-->", () => head).replace("<!--app-->", () => render(page, path === null)).replace("<!--data-->", () => data));
}

const about = "Guides and reference for the Lynx programming language: the language, the standard library, Den, and every compiler error.";
const pages = readdirSync("dist/content").filter(f => f !== "search.json").map(f => JSON.parse(readFileSync(`dist/content/${f}`, "utf8")));
write("index.html", "/", null, "Lynx documentation", about);
write("404.html", null, null, "Page not found, Lynx documentation", about);
for (const p of pages) write(`${p.id}.html`, `/${p.id}`, p, `${p.title}, Lynx documentation`, p.about || about);
writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", ...pages.map(p => p.id)].map(id => `<url><loc>${SITE}/${id}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
rmSync("dist-ssr", { recursive: true });
console.log(`${pages.length + 2} pages prerendered`);
