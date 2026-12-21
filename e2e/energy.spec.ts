import { expect, test } from '@playwright/test';

test('energy tab: demo house results react to the heating system', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('panel-tab-energy').click();
  await expect(page.getByTestId('energy-empty')).toBeVisible();

  await page.getByTestId('demo-load').click();
  await expect(page.getByTestId('energy-results')).toBeVisible();
  await expect(page.getByTestId('energy-headline-costs')).toContainText('€/a');
  await page.getByTestId('energy-annual').locator('summary').click(); // details are collapsed
  await expect(page.getByTestId('energy-missing')).toHaveCount(0);
  await expect(page.getByTestId('energy-climate')).toContainText('Potsdam');
  await expect(page.getByTestId('energy-class')).toHaveText(/^(A\+|[A-H])$/);
  await expect(page.getByTestId('energy-final-gas')).toContainText('kWh/a');
  await expect(page.getByTestId('energy-room-loads').locator('tbody tr')).toHaveCount(9);

  await page.getByText('Heizung und Warmwasser').click();
  await page.getByTestId('energy-generator').selectOption('heatPumpAir');
  await expect(page.getByTestId('energy-final-gas')).toHaveCount(0);
  await expect(page.getByTestId('energy-final-electricity')).toBeVisible();

  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('energy-final-gas')).toBeVisible();
});

test('selecting an element switches back to its properties', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-energy').click();
  await page.getByRole('button', { name: '2D', exact: true }).click();
  await page.keyboard.press('v');
  await page
    .getByTestId('room')
    .first()
    .click({ position: { x: 30, y: 30 } });
  await expect(page.getByTestId('panel-tab-selection')).toHaveAttribute('aria-selected', 'true');
  await page.getByTestId('room-target-temp').fill('22');
  await page.getByTestId('room-target-temp').press('Enter');
  await page.getByTestId('panel-tab-energy').click();
  await expect(page.getByTestId('energy-room-loads')).toContainText('22');
});
