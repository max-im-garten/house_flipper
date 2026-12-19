import { expect, test } from '@playwright/test';

test('plans wall insulation as a measure and shows its effect against the Bestand', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  const areas = await page.getByTestId('room-area').allTextContents();
  await page.getByTestId('panel-tab-measures').click();
  await page.getByTestId('element-group-check-exteriorWall').first().click();
  await expect(page.getByTestId('new-measure')).toBeVisible();
  await page.getByTestId('measure-create').click();
  await expect(page.getByTestId('measure')).toHaveCount(1);

  await page.getByText('Konstruktion bearbeiten').click();
  const layers = await page.getByTestId('layer-row').count();
  await page.getByTestId('add-layer').click();
  await page.getByTestId('material-search').fill('EPS 035');
  await page.getByTestId('material-hit').first().click();
  const thickness = page.getByTestId('layer-thickness').last();
  await thickness.fill('14');
  await thickness.press('Enter');
  await expect(page.getByTestId('layer-row')).toHaveCount(layers + 1);

  // Lower final energy with the measure; the Bestand (and its room sizes) is unchanged
  const comparison = page.getByTestId('measures-comparison');
  await expect(comparison.getByTestId('summary-delta').first()).toContainText('−');
  await expect(page.getByTestId('room-area')).toHaveText(areas);

  await expect(page.getByTestId('energy-class-after')).toContainText('mit Maßnahmen');

  await page.getByTestId('panel-tab-energy').click();
  await expect(page.getByTestId('measures-comparison')).toBeVisible();
  await expect(page.getByTestId('energy-class-after')).toBeVisible();

  // Clicking the measure shows the building with it: thicker walls in the plan, highlighted
  await page.getByTestId('panel-tab-measures').click();
  const wallBox = async () => (await page.getByTestId('wall').last().boundingBox())!; // exterior walls are drawn last;
  const before = await wallBox();
  await page.getByTestId('measure-show').click();
  await expect(page.getByTestId('plan-view-measures')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => (await wallBox()).width * (await wallBox()).height)
    .not.toBe(before.width * before.height);
  await page.getByTestId('plan-view-existing').click();
  await expect.poll(async () => (await wallBox()).width).toBe(before.width);

  await page.getByTestId('measure-enabled').click();
  await expect(page.getByTestId('measures-comparison')).toHaveCount(0);
});

test('plans new windows for all windows', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await page.getByTestId('panel-tab-measures').click();
  await page.getByTestId('element-group-check-window').first().click();
  await page.getByTestId('measure-u').fill('0,8');
  await page.getByTestId('measure-create').click();
  await expect(page.getByTestId('measure')).toContainText('U = 0,80');
  await expect(
    page.getByTestId('measures-comparison').getByTestId('summary-delta').first(),
  ).toContainText('−');
});
