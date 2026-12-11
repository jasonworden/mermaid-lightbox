# Demo

Two pages that show the library working. Both are hosted at
<https://mermaid-lightbox.jasonworden.com/>.

| Page                     | Hosted                                                                                         | What it shows                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html) | [mermaid-lightbox.jasonworden.com](https://mermaid-lightbox.jasonworden.com/)                  | Four diagrams on a static page, with the default `placement: 'wrap'`                                                      |
| [vue.html](vue.html)     | [mermaid-lightbox.jasonworden.com/vue.html](https://mermaid-lightbox.jasonworden.com/vue.html) | A Vue app that re-renders its diagrams in several ways, with `placement: 'inside'`; each keeps one working Enlarge button |

Both use Mermaid 12. Add `?mermaid=11` to the address to use Mermaid 11 instead.

## Run them locally

`pnpm demo` builds the library and serves the repository at <http://localhost:4174/demo/>.

## How they're published

The `pages` workflow (`.github/workflows/pages.yml`) runs on every push to `main`. It runs
`pnpm demo:build`, which builds the library and copies the pages to the root of `_site/`,
along with the only files they load: `dist/`, and the browser builds of Mermaid 11 and 12 and
Vue from `node_modules/`. The pages are copied unchanged; their `../dist/` and
`../node_modules/` paths resolve from the site root. GitHub Pages then serves `_site/`.

A page that loads a new file needs that file added to `scripts/build-demo.mjs`.

## Why there's no docs site

The [README](../README.md) is the documentation, and the site links to it (Docs, in the header)
instead of copying it. It's short, it covers the whole API, and npm and GitHub already show it.
If the docs outgrow one README, with guides or per-framework pages, copy the Starlight docs site
that [mermaid-lint](https://github.com/jasonworden/mermaid-lint) builds from its Markdown.
