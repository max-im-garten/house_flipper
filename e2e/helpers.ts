import type { Page } from '@playwright/test';

/** Opens the app with the 2D editor alone, so it gets the whole width for click-based drawing. */
export async function openEditor2D(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: '2D', exact: true }).click();
}
