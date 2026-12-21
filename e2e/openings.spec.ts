import { expect, test, type Page } from '@playwright/test';
import { openEditor2D } from './helpers';

/**
 * Draws a rectangle of 10 × 8 steps by clicking, `step_px` apart (default zoom is 40 px/m, so
 * the default gives a 10 × 8 m house). Returns the start point.
 */
async function drawHouse(page: Page, step_px = 40) {
  const box = (await page.getByTestId('editor2d').boundingBox())!;
  const s = { x: box.x + 150, y: box.y + box.height - 150 };
  for (const [dx, dy] of [
    [0, 0],
    [10, 0],
    [10, -8],
    [0, -8],
    [0, 0],
  ] as const) {
    await page.mouse.click(s.x + dx * step_px, s.y + dy * step_px);
  }
  return s;
}

test('places a window and a door on walls and edits the window', async ({ page }) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('f');
  await page.mouse.click(s.x + 100, s.y);
  await page.keyboard.press('t');
  await page.mouse.click(s.x + 300, s.y);
  await expect(page.getByTestId('opening')).toHaveCount(2);

  await page.keyboard.press('v');
  // The wall body lies outside the drawn line (below it on screen for the bottom wall).
  await page.mouse.click(s.x + 100, s.y + 6);
  await expect(page.getByTestId('inspector')).toContainText('Fenster');
  await page.getByTestId('opening-width_m').fill('150');
  await page.getByTestId('opening-width_m').press('Enter');
  await expect(page.getByTestId('opening-width_m')).toHaveValue('150');

  await page.keyboard.press('Delete');
  await expect(page.getByTestId('opening')).toHaveCount(1);
});

test('rejects a window that does not fit next to another opening', async ({ page }) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('f');
  await page.mouse.click(s.x + 100, s.y);
  await page.mouse.click(s.x + 110, s.y);
  await expect(page.getByTestId('opening')).toHaveCount(1);
});

test('a window placed in 2D appears in the 3D scene', async ({ page }) => {
  await page.goto('/');
  const s = await drawHouse(page, 20);
  const canvas = page.getByTestId('viewer3d').locator('canvas');
  await expect(canvas).toHaveAttribute('data-walls', '4');
  await expect(canvas).toHaveAttribute('data-panes', '0');
  await page.keyboard.press('f');
  await page.mouse.click(s.x + 50, s.y);
  await expect(page.getByTestId('opening')).toHaveCount(1);
  await expect(canvas).toHaveAttribute('data-panes', '1');
});

test('flips a door to the other jamb and the other side of the wall', async ({ page }) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('t');
  await page.mouse.click(s.x + 200, s.y);
  await page.keyboard.press('v');
  await page.mouse.click(s.x + 200, s.y + 6);
  const swing = page.getByTestId('door-swing');
  await expect(swing).toHaveAttribute('data-hinge', 'start');
  await page.getByTestId('door-flip-hinge').click();
  await expect(swing).toHaveAttribute('data-hinge', 'end');
  await page.getByTestId('door-flip-side').click();
  await expect(swing).toHaveAttribute('data-side', 'right');
  await page.keyboard.press('Control+z');
  await expect(swing).toHaveAttribute('data-side', 'left');
});

test('keyboard: Tab steps through the plan, arrows nudge an opening along its wall', async ({
  page,
}) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('f');
  await page.mouse.click(s.x + 100, s.y);
  await page.keyboard.press('v');
  await page.mouse.click(s.x + 100, s.y + 6);
  const position = page.getByTestId('opening-position');
  const before = await position.textContent();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(position).not.toHaveText(before!);
  await page.keyboard.press('Control+z'); // undo clears the selection
  await page.mouse.click(s.x + 100, s.y + 6);
  await expect(position).toHaveText(before!);

  await page.keyboard.press('Escape');
  await page.getByRole('application').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('selection-chip')).toContainText('Raum gewählt');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('selection-chip')).toContainText('Wand gewählt');
});
