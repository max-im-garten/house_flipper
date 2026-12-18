import { expect, test } from '@playwright/test';

test('app starts with the floor-plan editor', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'House Flipper' })).toBeVisible();
  await expect(page.getByTestId('editor2d').locator('svg')).toBeVisible();
  await expect(page.getByTestId('inspector')).toContainText('Erdgeschoss');
});
