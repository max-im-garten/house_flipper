import { expect, test, type Page } from '@playwright/test';
import { openEditor2D } from './helpers';

/** Screen position of the corner the wall being drawn starts at (from the preview line). */
async function currentCorner(page: Page) {
  const line = page.getByTestId('wall-preview');
  const svg = (await page.getByTestId('editor2d').boundingBox())!;
  const x = Number(await line.getAttribute('x1'));
  const y = Number(await line.getAttribute('y1'));
  return { x: svg.x + x, y: svg.y + y };
}

/** Draws a rectangle with typed lengths: right, up, left, then closes onto the start corner. */
async function drawRectangle(page: Page, width_m: string, depth_m: string) {
  const box = (await page.getByTestId('editor2d').boundingBox())!;
  const start = { x: box.x + 150, y: box.y + box.height - 150 };
  await page.mouse.click(start.x, start.y);
  const legs: [number, number, string][] = [
    [1, 0, width_m],
    [0, -1, depth_m],
    [-1, 0, width_m],
  ];
  for (const [dx, dy, length] of legs) {
    await page.mouse.move(start.x + dx * 50, start.y + dy * 50); // make sure the preview exists
    const from = await currentCorner(page);
    await page.mouse.move(from.x + dx * 100, from.y + dy * 100);
    await page.keyboard.type(length);
    await page.keyboard.press('Enter');
  }
  await page.mouse.click(start.x, start.y); // close onto the start corner
}

test('draws a 10 × 8 m house and detects one room with the correct net area', async ({ page }) => {
  await openEditor2D(page);
  await drawRectangle(page, '10', '8');
  await expect(page.getByTestId('room-count')).toHaveText('1');
  // The drawn lines are the inner faces of exterior walls: 10 × 8 = 80 m²
  await expect(page.getByTestId('room-area')).toHaveText('80,00 m²');
});

test('names a room and undoes the change', async ({ page }) => {
  await openEditor2D(page);
  await drawRectangle(page, '5', '4');
  await page.keyboard.press('v');
  const room = page.getByTestId('room');
  await room.click({ position: { x: 30, y: 30 } });
  await page.getByTestId('room-name').fill('Wohnzimmer');
  await page.getByTestId('room-name').press('Enter');
  await expect(page.getByTestId('editor2d')).toContainText('Wohnzimmer');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('editor2d')).not.toContainText('Wohnzimmer');
});

test('restores the plan from autosave after a reload', async ({ page }) => {
  await openEditor2D(page);
  await drawRectangle(page, '6', '5');
  await expect(page.getByTestId('room-count')).toHaveText('1');
  await page.waitForTimeout(1500); // autosave debounce
  await page.reload();
  await expect(page.getByTestId('room-count')).toHaveText('1');
});

test('shows the storey below as underlay on an upper floor', async ({ page }) => {
  await openEditor2D(page);
  await drawRectangle(page, '8', '6');
  await expect(page.getByTestId('underlay')).toHaveCount(0);
  await page.getByRole('button', { name: '+ Geschoss' }).click();
  await page.getByRole('button', { name: 'Leer' }).click();
  await expect(page.getByTestId('underlay').locator('polygon')).toHaveCount(4);
  await expect(page.getByTestId('room-count')).toHaveText('0');
});

test('adds a storey with the exterior walls of the storey below', async ({ page }) => {
  await openEditor2D(page);
  await drawRectangle(page, '10', '8');
  await page.getByRole('button', { name: '+ Geschoss' }).click();
  await page.getByRole('button', { name: 'Mit Außenwänden von unten' }).click();
  await expect(page.getByTestId('inspector')).toContainText('1. Obergeschoss');
  await expect(page.getByTestId('room-count')).toHaveText('1');
  await expect(page.getByTestId('room-area')).toHaveText('80,00 m²');
});
