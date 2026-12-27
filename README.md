# docs.lynxlang.dev

The documentation site of the [Lynx programming language](https://github.com/thelynxden/lynx), built with Vite, React, TypeScript and Tailwind CSS.

Most pages are generated from the `lynx` repository, so edit them there: `docs/Specification.md`, `docs/StandardLibrary.md`, `docs/Grammar.md`, and `crates/lynx_diagnostics/explanations/`. The "Den commands" page comes from Den's own `--help`. The guides are written here, in `guides/`.

```sh
git clone https://github.com/thelynxden/lynx ../Lynx   # or set LYNX_REPO to your copy
npm install
npm run dev                     # makes the content, then http://localhost:5173
npm run content && npm run build   # writes dist/, one HTML file per page
```

`scripts/content.mjs` stops with an error if a page links to a section that doesn't exist. To add a guide, create `guides/<name>.md` and add `guide("<name>")` in that script.

Every push to `main` is checked, built and published to <https://docs.lynxlang.dev> by `.github/workflows/deploy.yml`. It also runs every morning, to pick up changes in the `lynx` repository.
