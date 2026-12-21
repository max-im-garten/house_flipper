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

test('empty start card offers the ways to begin and goes away with the first wall', async ({
  page,
}) => {
  await page.goto('/');
  const card = page.getByTestId('empty-state');
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: /Raum mit Innenmaß/ }).click();
  await expect(page.getByRole('button', { name: /Raum/ }).first()).toBeVisible();
  await page.getByTestId('project-name').fill('Altbau Müller');
  await page.getByTestId('project-name').press('Enter');
  await expect(page.getByTestId('project-name')).toHaveValue('Altbau Müller');
  await card.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await expect(card).toHaveCount(0);
});

test('panel tabs work with the keyboard and the side panels collapse', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('panel-tab-selection').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('panel-tab-constructions')).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByTestId('panel-tab-constructions')).toBeFocused();
  await expect(page.getByRole('tabpanel')).toBeVisible();

  await page.getByTestId('right-panel-close').click();
  await expect(page.getByTestId('inspector')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('inspector')).toHaveCount(0); // remembered
  await page.getByTestId('right-panel-open').click();
  await expect(page.getByTestId('inspector')).toBeVisible();
  await page.getByTestId('left-panel-close').click();
  await page.getByTestId('left-panel-open').click();
  await expect(page.getByRole('button', { name: /Auswahl/ }).first()).toBeVisible();
});
