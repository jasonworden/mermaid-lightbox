import { dialog, expect, expectCleanCopy, test } from './helpers';

// The demo imports the library and Mermaid as ES modules, the other way to load
// them without a build step.
test('the demo page enhances every diagram', async ({ page, mermaidMajor }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/demo/?mermaid=${mermaidMajor}`);
  await expect(page.locator('.mermaid-figure > .mermaid-enlarge')).toHaveCount(4);
  await expect(page.locator('#mermaid-version')).toHaveText(
    new RegExp(`^Mermaid ${mermaidMajor}\\.`),
  );
  await expect(page.getByRole('button', { name: 'Enlarge flowchart' })).toHaveCount(2);
  await expect(page.locator('.mermaid-source-toggle')).toHaveCount(4);
  await page.getByRole('button', { name: 'Show pie chart source' }).click();
  await expect(page.locator('pre.mermaid-source:visible')).toHaveText(/^pie title Page weight/);
  await page.getByRole('button', { name: 'Enlarge sequence diagram' }).click();
  await expect(dialog(page)).toBeVisible();
  await expectCleanCopy(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Enlarge pie chart' }).click();
  await expect(page.getByRole('dialog', { name: 'Enlarged pie chart' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Enlarge image: Mountains/ }).click();
  await expect(page.getByRole('dialog', { name: /^Enlarged image: Mountains/ })).toBeVisible();
  expect(errors).toEqual([]);
});

// A browser runs no animation frames in a hidden tab, such as one opened in the
// background, so the buttons can't wait for one.
test('the demo page enhances every diagram in a hidden tab', async ({ page, mermaidMajor }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { get: () => true });
    window.requestAnimationFrame = () => 0;
  });
  await page.goto(`/demo/?mermaid=${mermaidMajor}`);
  await expect(page.locator('pre.mermaid svg')).toHaveCount(4);
  await expect(page.locator('.mermaid-figure > .mermaid-enlarge')).toHaveCount(4);
  await expect(page.locator('.mermaid-figure[data-mermaid-lightbox-ready]')).toHaveCount(4);
});
