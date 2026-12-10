import { expect, test } from '@playwright/test';
import { dialog, expectCleanCopy } from './helpers';

// The demo imports the library and Mermaid as ES modules, the other way to load
// them without a build step.
test('the demo page enhances every diagram', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/demo/');
  await expect(page.locator('.mermaid-enlarge')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Enlarge flowchart' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Enlarge sequence diagram' }).click();
  await expect(dialog(page)).toBeVisible();
  await expectCleanCopy(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Enlarge pie chart' }).click();
  await expect(page.getByRole('dialog', { name: 'Enlarged pie chart' })).toBeVisible();
  expect(errors).toEqual([]);
});
