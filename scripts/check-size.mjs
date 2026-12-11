// Fails if the built library outgrows its size budget. Run after `pnpm build`.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/** Gzipped bytes. The ES build is left unminified for the bundler that imports it. */
const BUDGETS = {
  'mermaid-lightbox.js': 5500,
  'mermaid-lightbox.iife.js': 5000,
  'style.css': 2750,
};

let failed = false;
for (const [file, budget] of Object.entries(BUDGETS)) {
  const source = readFileSync(new URL(`../dist/${file}`, import.meta.url));
  const gzipped = gzipSync(source).length;
  const ok = gzipped <= budget;
  failed ||= !ok;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${file}: ${source.length} B, ${gzipped} B gzipped (budget ${budget} B)`,
  );
}
if (failed) process.exit(1);
