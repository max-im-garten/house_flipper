import { expect, test, type Page } from '@playwright/test';

async function openDemoElements(page: Page) {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-elements').click();
  await expect(page.getByTestId('element-list')).toBeVisible();
}

test('insulates all ground-floor exterior walls via a copy', async ({ page }) => {
  await openDemoElements(page);
  const areas = await page.getByTestId('room-area').allTextContents();
  const finalBefore = await page.getByTestId('summary-final').textContent();
  await page.getByTestId('element-group-check-exteriorWall').first().click();
  await expect(page.getByTestId('selection-count')).toHaveText(/^\d+ ausgewählt$/);
  await page
    .getByTestId('bulk-construction')
    .selectOption({ label: '+ Neue Konstruktion als Kopie' });
  const layers = await page.getByTestId('layer-row').count();

  await page.getByTestId('add-layer').click();
  await page.getByTestId('material-search').fill('EPS 035');
  await page.getByTestId('material-hit').first().click();
  const thickness = page.getByTestId('layer-thickness').last();
  await thickness.fill('14');
  await thickness.press('Enter');
  await expect(page.getByTestId('layer-row')).toHaveCount(layers + 1);

  // The Bestand changes (this tab edits it), rooms keep their inner size
  await expect(page.getByTestId('summary-final')).not.toHaveText(finalBefore ?? '');
  await expect(page.getByTestId('room-area')).toHaveText(areas);
  await expect(page.getByTestId('project-constructions')).toContainText('(Kopie)');

  await page.getByTestId('energy-summary').click();
  // three undo steps: thickness, added layer, copy + assignment
  for (let i = 0; i < 3; i++) await page.keyboard.press('Control+z');
  await expect(page.getByTestId('project-constructions')).not.toContainText('(Kopie)');
});

test('Shift-click in 2D adds walls to the element selection', async ({ page }) => {
  await openDemoElements(page);
  await page.getByRole('button', { name: '2D', exact: true }).click();
  await page.keyboard.press('v');
  const walls = page.getByTestId('wall');
  await walls.nth(0).click({ modifiers: ['Shift'] });
  await walls.nth(1).click({ modifiers: ['Shift'] });
  await expect(page.getByTestId('selection-count')).toHaveText('2 ausgewählt');
  await expect(page.getByTestId('panel-tab-elements')).toHaveAttribute('aria-selected', 'true');
  await walls.nth(1).click({ modifiers: ['Shift'] });
  await expect(page.getByTestId('selection-count')).toHaveText('1 ausgewählt');
  await expect(page.getByTestId('selection-chip')).toContainText('1 Bauteil gewählt');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('selection-actions')).toHaveCount(0);
  await expect(page.getByTestId('selection-chip')).toHaveCount(0);
});

test('the selection chip names a single selection and clears it', async ({ page }) => {
  await openDemoElements(page);
  await page.getByRole('button', { name: '2D', exact: true }).click();
  await page.keyboard.press('v');
  await page.getByTestId('wall').nth(0).click();
  await expect(page.getByTestId('selection-chip')).toContainText('Wand gewählt');
  await page.getByTestId('panel-tab-energy').click();
  await page.getByTestId('selection-chip').getByRole('button').first().click();
  await expect(page.getByTestId('panel-tab-selection')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('selection-clear').click();
  await expect(page.getByTestId('selection-chip')).toHaveCount(0);
});

test('sets the U-value of all windows at once', async ({ page }) => {
  await openDemoElements(page);
  await page.getByTestId('element-group-check-window').first().click();
  const u = page.getByTestId('bulk-opening-u');
  await u.fill('0,8');
  await u.press('Enter');
  const rows = page.getByTestId('element-group-window').first().getByTestId('element-row');
  await expect(rows.first()).toContainText('0,80'); // the analysis updates deferred
  for (const text of await rows.allTextContents()) expect(text).toContain('0,80');
});
