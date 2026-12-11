# Changelog

## Unreleased

## 0.3.1

- Enlarge buttons now appear in a hidden tab, such as one opened in the background. A browser runs no animation frames there, so the scan that waits for one now runs after 100 ms at the latest.
- The demo pages are now hosted at <https://mermaid-lightbox.jasonworden.com/>, published from `main` by the `pages` workflow.
- CI pins its actions to commit SHAs, runs each check as its own step and adds spelling (typos), unused code (knip), workflow (actionlint, zizmor), CodeQL and pull request title checks; Dependabot keeps the actions and dev dependencies current. `pnpm verify` runs the new checks; publishing runs `pnpm verify:node`. The repository now has a Code of Conduct.

## 0.3.0

- A framework that replaces a diagram's `class` attribute, as Vue and React do when a class binding changes, no longer leaves it without the classes that position its Enlarge button. The library now watches `class` changes on diagrams and their figures as well as added and removed elements.
- With `observe: true`, the page is scanned far less often. A scan now runs at most once a frame, and not again for the changes the scan itself made. Changes outside any diagram or its figure no longer cause one. While Mermaid draws 20 diagrams, the scans drop from 501 to 18. An Enlarge button now appears on the frame after its diagram is drawn rather than straight away. `open()` and `refresh()` still act at once.
- A Vue demo page, `demo/vue.html`, and a browser test against it that re-renders diagrams the ways a framework does.

## 0.2.0

- Mermaid 12 is supported alongside Mermaid 11, and the browser tests run against both. `mermaid` is now an optional peer dependency, `^11.0.0 || ^12.0.0`.
- Venn, Ishikawa, Cynefin and Wardley diagrams get their own button labels.

## 0.1.1

- No code changes. First version published from CI, with npm provenance.

## 0.1.0

- First version of the library: an Enlarge button and a modal `<dialog>` for Mermaid diagrams, with unique IDs in the enlarged copy.
