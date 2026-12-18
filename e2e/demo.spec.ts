import { expect, test } from '@playwright/test';

test('loads the demo house as one undoable step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await expect(page.getByTestId('editor2d')).toContainText('Wohnen/Essen');
  await expect(page.getByTestId('room-count')).toHaveText('4');
  await expect(page.getByTestId('opening')).toHaveCount(13);
  await page.getByRole('button', { name: 'Dachgeschoss' }).click();
  await expect(page.getByTestId('room-count')).toHaveText('3');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('room-count')).toHaveText('0');
  await expect(page.getByTestId('inspector')).toContainText('Erdgeschoss');
});
