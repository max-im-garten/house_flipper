import { expect, test } from '@playwright/test';

test('heatmap colours exterior walls by U-value and rooms by heat load', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await page.getByTestId('overlay-metric').selectOption('U');
  await expect(page.getByTestId('overlay-legend')).toBeVisible();

  const fills = async () =>
    page.getByTestId('wall').evaluateAll((els) => els.map((e) => (e as SVGElement).style.fill));
  await expect.poll(async () => new Set(await fills()).size).toBeGreaterThan(1);
  const walls = await fills();
  expect(walls.every((f) => f !== '')).toBe(true);

  await page.getByTestId('overlay-metric').selectOption('roomLoad');
  await expect
    .poll(() =>
      page
        .getByTestId('room')
        .evaluateAll((els) => els.filter((e) => (e as SVGElement).style.fill).length),
    )
    .toBeGreaterThan(0);

  await page.getByTestId('overlay-metric').selectOption('none');
  await expect(page.getByTestId('overlay-legend')).toHaveCount(0);
  expect((await fills()).every((f) => f === '')).toBe(true);
});
