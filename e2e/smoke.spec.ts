import { expect, test } from '@playwright/test';

test('app starts and renders the 3D canvas', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'House Flipper' })).toBeVisible();
  await expect(page.getByTestId('viewer').locator('canvas')).toBeVisible();
});
