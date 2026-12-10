// @vitest-environment node
// CI runs one browser job per Mermaid major, so its matrix must list each one.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

it('runs a CI browser job for each Mermaid major the browser tests support', () => {
  const helpers = /MERMAID_MAJORS = \[([^\]]*)\]/.exec(read('e2e/helpers.ts'));
  const matrix = /^ {8}mermaid: \[([^\]]*)\]$/m.exec(read('.github/workflows/ci.yml'));
  const list = (match: RegExpExecArray | null) =>
    match?.[1]?.split(',').map((major) => major.trim());
  expect(list(matrix)).toEqual(list(helpers));
  expect(list(helpers)?.length).toBeGreaterThan(0);
});
