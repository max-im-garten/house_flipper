import { expect, test } from '@playwright/test';

test('simulation tab: cold snap in the worker, time slider, heat-pump check', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-simulation').click();
  await expect(page.getByTestId('sim-empty')).toBeVisible();

  await page.getByTestId('sim-run').click();
  await expect(page.getByTestId('sim-results')).toBeVisible();
  await expect(page.getByTestId('sim-status')).toHaveText('');
  await expect(page.getByTestId('sim-room-row')).toHaveCount(7);
  await expect(page.getByTestId('sim-time')).toContainText('Tag 1, 0 Uhr');
  await page.getByTestId('sim-slider').fill('100');
  await expect(page.getByTestId('sim-time')).toContainText('Tag 5, 4 Uhr');
  await expect(page.getByTestId('sim-profile-element')).toBeVisible();
  await expect(page.getByTestId('sim-profile-dew')).toContainText('°C');
  const living = page.getByTestId('sim-room-temp').first();
  const warm = Number((await living.textContent())?.replace(',', '.'));
  expect(warm).toBeGreaterThan(19);

  await page.getByTestId('sim-flow').fill('45');
  await page.getByTestId('sim-flow').press('Enter');
  await page.getByTestId('sim-return').fill('35');
  await page.getByTestId('sim-return').press('Enter');
  await page.getByTestId('sim-run').click();
  await expect
    .poll(async () => Number((await living.textContent())?.replace(',', '.')))
    .toBeLessThan(18);
});
