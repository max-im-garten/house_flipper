import { expect, test } from '@playwright/test';

test('recommends conventional and ecological variants and adopts one as a measure', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-advisor').click();
  const panel = page.getByTestId('advisor-panel');
  await expect(panel.getByTestId('recommendation-envelope').first()).toBeVisible();

  // Ecological variants carry the badge and come first when asked
  await panel.getByTestId('advisor-eco-first').check();
  const card = panel.getByTestId('recommendation-envelope').first();
  const first = card.locator('li').first();
  await expect(first.getByTestId('eco-badge')).toBeVisible();
  await expect(first.getByTestId('variant-carbon')).toBeVisible();
  await expect(panel.getByText('kg CO₂ im Material gespeichert').first()).toBeVisible();
  await expect(card.getByTestId('variant-investment').first()).toBeVisible();

  // Adopt it: a measure appears, the button turns into "übernommen", undo removes it
  await first.getByRole('button', { name: 'Als Maßnahme übernehmen' }).click();
  await expect(first.getByRole('button', { name: 'Als Maßnahme übernommen' })).toBeDisabled();
  await page.getByTestId('panel-tab-measures').click();
  const adopted = page.getByTestId('measure').filter({ hasText: 'dämmen:' });
  await expect(adopted).toHaveCount(1);
  await expect(page.getByTestId('measures-comparison')).toBeVisible();

  await page.getByRole('button', { name: 'Rückgängig' }).first().click();
  await expect(adopted).toHaveCount(0);
});

test('builds a renovation roadmap from adopted variants and prints it as PDF', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('demo-load').click();
  await page.getByTestId('panel-tab-advisor').click();
  const panel = page.getByTestId('advisor-panel');
  const steps = panel.getByTestId('roadmap-step');
  const before = await steps.count();
  const adopt = (kind: string) =>
    panel
      .getByTestId(`recommendation-${kind}`)
      .first()
      .getByRole('button', { name: 'Als Maßnahme übernehmen' })
      .first()
      .click();
  await adopt('envelope');
  await adopt('windows');
  await expect(steps).toHaveCount(before + 2);

  await panel.getByTestId('roadmap-open').click();
  const report = page.getByTestId('report');
  await expect(report.getByTestId('report-step')).toHaveCount(before + 2);
  await expect(report).toContainText('Bestand');
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.byteLength).toBeGreaterThan(10_000);

  await page.getByRole('button', { name: 'Zurück zum Modell' }).click();
  await expect(page.getByTestId('advisor-panel')).toBeVisible();
});
