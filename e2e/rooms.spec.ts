import { expect, test } from '@playwright/test';
import { openEditor2D } from './helpers';

test('adds a room by clear inner width × depth and selects it', async ({ page }) => {
  await openEditor2D(page);
  await page.keyboard.press('r');
  await page.getByTestId('room-size').fill('4,5 x 3,2');
  const box = (await page.getByTestId('editor2d').boundingBox())!;
  const at = { x: box.x + 200, y: box.y + box.height - 200 };
  await page.mouse.move(at.x, at.y);
  await expect(page.getByTestId('room-preview')).toBeVisible();
  await page.mouse.click(at.x, at.y);
  // 4.5 × 3.2 = 14.40 m², independent of the exterior wall construction
  await expect(page.getByTestId('room-area')).toHaveText('14,40 m²');
  await expect(page.getByTestId('room-name')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('room-area')).toHaveCount(0);
});

test('rejects an unreadable size', async ({ page }) => {
  await openEditor2D(page);
  await page.keyboard.press('r');
  await page.getByTestId('room-size').fill('vier mal drei');
  await expect(page.getByTestId('room-size')).toHaveAttribute('aria-invalid', 'true');
});
