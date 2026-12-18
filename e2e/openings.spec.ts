import { expect, test, type Page } from '@playwright/test';
import { openEditor2D } from './helpers';

/** Draws a 10 × 8 m rectangle by clicking (default zoom: 40 px/m). Returns the start point. */
async function drawHouse(page: Page) {
  const box = (await page.getByTestId('editor2d').boundingBox())!;
  const s = { x: box.x + 150, y: box.y + box.height - 150 };
  for (const [dx, dy] of [
    [0, 0],
    [400, 0],
    [400, -320],
    [0, -320],
    [0, 0],
  ] as const) {
    await page.mouse.click(s.x + dx, s.y + dy);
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
  await page.mouse.click(s.x + 100, s.y);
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
