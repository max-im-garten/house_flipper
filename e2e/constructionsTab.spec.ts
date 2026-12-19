import { expect, test } from '@playwright/test';

test('lists all constructions; a copy opens for editing its layers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await page.getByTestId('panel-tab-constructions').click();
  const items = page.getByTestId('construction-item');
  const count = await items.count();
  expect(count).toBeGreaterThanOrEqual(5);
  await expect(items.first()).toContainText('Standard');

  await items.first().getByRole('button').first().click();
  await expect(page.getByTestId('layer-row').first()).toBeVisible();
  const layers = await page.getByTestId('layer-row').count();
  await page.getByTestId('construction-copy').click();
  await expect(items).toHaveCount(count + 1);
  await expect(page.getByTestId('constructions-panel')).toContainText('(Kopie)');
  await expect(page.getByTestId('layer-row')).toHaveCount(layers); // the copy is open

  await page.getByTestId('construction-delete').click();
  await expect(items).toHaveCount(count);
});
