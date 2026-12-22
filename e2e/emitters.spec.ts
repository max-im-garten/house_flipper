import { expect, test } from '@playwright/test';

test('emitters: coverage reacts to the flow temperature (heat-pump check)', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-energy').click();
  const emitters = page.getByTestId('energy-status-emitters');
  await expect(emitters).toHaveAttribute('data-tone', 'done');
  await expect(emitters).toContainText('55/45');

  await page.getByTestId('energy-status-heating').click(); // opens the heating section
  await page.getByTestId('energy-flow-temp').fill('45');
  await page.getByTestId('energy-flow-temp').press('Enter');
  await page.getByTestId('energy-return-temp').fill('35');
  await page.getByTestId('energy-return-temp').press('Enter');
  await expect(emitters).toHaveAttribute('data-tone', 'todo');
  await expect(emitters).toContainText('zu knapp');
  await page.getByTestId('energy-rooms').locator('summary').click();
  await expect(
    page.getByTestId('energy-room-coverage').and(page.locator('[data-verdict="short"]')).first(),
  ).toBeVisible();
});

test('emitters: add and remove in the room inspector, with undo', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByRole('button', { name: '2D', exact: true }).click();
  await page.keyboard.press('v');
  await page
    .getByTestId('room')
    .first()
    .click({ position: { x: 30, y: 30 } });
  const rows = page.getByTestId('emitter-row');
  const before = await rows.count();
  expect(before).toBeGreaterThan(0);
  await expect(page.getByTestId('emitter-coverage')).toContainText('ausreichend');
  await expect(rows.first().getByTestId('emitter-output')).toContainText('W');

  await page.getByTestId('emitter-add-panelRadiator').click();
  await expect(rows).toHaveCount(before + 1);
  await rows.last().getByTestId('emitter-length').fill('140');
  await rows.last().getByTestId('emitter-length').press('Enter');
  await expect(rows.last().getByTestId('emitter-length')).toHaveValue('140');

  await rows.last().getByTestId('emitter-remove').click();
  await expect(rows).toHaveCount(before);
  await expect(page.getByTestId('toast').last()).toHaveText('Heizfläche entfernt');
  await page.getByTestId('toast-action').last().click(); // undo clears the selection
  await page
    .getByTestId('room')
    .first()
    .click({ position: { x: 30, y: 30 } });
  await expect(rows).toHaveCount(before + 1);
});
