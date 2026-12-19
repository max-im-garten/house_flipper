import { expect, test } from '@playwright/test';

test('app starts with the floor-plan editor', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'House Flipper' })).toBeVisible();
  await expect(page.getByTestId('editor2d').locator('svg')).toBeVisible();
  await expect(page.getByTestId('inspector')).toContainText('Erdgeschoss');
});

test('the right-hand panel can be widened by dragging its edge', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  const panel = page.getByTestId('inspector');
  const before = (await panel.boundingBox())!.width;
  const handle = (await page.getByTestId('panel-resize-handle').boundingBox())!;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(handle.x + handle.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(handle.x - 300, y, { steps: 5 });
  await page.mouse.up();
  const after = (await panel.boundingBox())!.width;
  expect(after).toBeGreaterThan(before + 250);
  await page.reload();
  expect((await panel.boundingBox())!.width).toBeCloseTo(after, -1);
});
