// Builds the hosted demo into _site/: the demo pages at the root, and beside
// them only the files they load (the built library, and the browser builds of
// Mermaid 11 and 12 and Vue). The pages ask for `../dist/` and
// `../node_modules/`, which a browser resolves from the site root to `/dist/`
// and `/node_modules/`, so the pages are copied unchanged.
// Run `pnpm build` first; `pnpm demo:build` does both.
import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = `${root}_site/`;

const COPIES = [
  ['demo/index.html', 'index.html'],
  ['demo/vue.html', 'vue.html'],
  ['demo/demo.css', 'demo.css'],
  ['demo/landscape.svg', 'landscape.svg'],
  // Link previews, icons and crawler files: the share card, the merfolk-js favicon set, and
  // robots.txt and the sitemap, which only work at the site root.
  ...[
    'og-card.png',
    'favicon.svg',
    'favicon.ico',
    'apple-touch-icon.png',
    'robots.txt',
    'sitemap.xml',
  ].map((file) => [`demo/${file}`, file]),
  ['dist/mermaid-lightbox.js', 'dist/mermaid-lightbox.js'],
  ['dist/style.css', 'dist/style.css'],
  [
    'node_modules/vue/dist/vue.esm-browser.prod.js',
    'node_modules/vue/dist/vue.esm-browser.prod.js',
  ],
  ...['mermaid-11', 'mermaid-12'].flatMap((name) => [
    // The demo reads the version shown on the page from package.json.
    [`node_modules/${name}/package.json`, `node_modules/${name}/package.json`],
    [
      `node_modules/${name}/dist/mermaid.esm.min.mjs`,
      `node_modules/${name}/dist/mermaid.esm.min.mjs`,
    ],
    [
      `node_modules/${name}/dist/chunks/mermaid.esm.min`,
      `node_modules/${name}/dist/chunks/mermaid.esm.min`,
    ],
  ]),
];

await rm(site, { recursive: true, force: true });
await mkdir(site);
for (const [from, to] of COPIES) {
  await cp(`${root}${from}`, `${site}${to}`, { recursive: true, dereference: true });
}
console.log(`Built the demo in ${site}`);
