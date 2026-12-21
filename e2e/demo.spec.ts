import { expect, test } from '@playwright/test';

test('loads the demo house as one undoable step', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await expect(page.getByTestId('editor2d')).toContainText('Wohnen/Essen');
  await expect(page.getByTestId('room-count')).toHaveText('4');
  await expect(page.getByTestId('storey-hint')).toContainText('Shift-Klick');
  await expect(page.getByTestId('opening')).toHaveCount(13);
  await page.getByRole('button', { name: 'Dachgeschoss' }).click();
  await expect(page.getByTestId('room-count')).toHaveText('3');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('room-count')).toHaveText('0');
  await expect(page.getByTestId('storey-hint')).toContainText('Werkzeug „Wand“');
  await expect(page.getByTestId('inspector')).toContainText('Erdgeschoss');
});

test('demo load and deleting a wall offer undo in a toast', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await expect(page.getByTestId('toast')).toHaveText('Demo-Haus geladen');
  await page.getByTestId('toast-action').click();
  await expect(page.getByTestId('room-count')).toHaveText('0');

  await page.getByTestId('demo-load').click();
  await page.getByRole('button', { name: '2D', exact: true }).click();
  await page.keyboard.press('v');
  await page.getByTestId('wall').first().click();
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('toast').last()).toHaveText('Wand gelöscht');
  await page.getByTestId('toast-action').last().click();
  await expect(page.getByTestId('editor2d')).toContainText('Wohnen/Essen');
});
