import { expect, test, type Page } from '@playwright/test';
import { openEditor2D } from './helpers';

/** Draws a 10 × 8 m rectangle of exterior walls (40 px/m at default zoom); returns the start. */
async function drawHouse(page: Page) {
  const box = (await page.getByTestId('editor2d').boundingBox())!;
  const s = { x: box.x + 150, y: box.y + box.height - 150 };
  for (const [dx, dy] of [
    [0, 0],
    [10, 0],
    [10, -8],
    [0, -8],
    [0, 0],
  ] as const) {
    await page.mouse.click(s.x + dx * 40, s.y + dy * 40);
  }
  return s;
}

async function addLayer(page: Page, search: string, thickness_cm: string) {
  await page.getByTestId('add-layer').click();
  await page.getByTestId('material-search').fill(search);
  await page.getByTestId('material-hit').first().click();
  const thickness = page.getByTestId('layer-thickness').last();
  await thickness.fill(thickness_cm);
  await thickness.press('Enter');
}

test('builds an exterior wall construction and shows U-value and Glaser result', async ({
  page,
}) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('v');
  await page.mouse.click(s.x + 200, s.y + 6); // wall body, outside the drawn inner face
  const panel = page.getByTestId('construction-panel');
  await expect(panel).toBeVisible();
  const roomArea = await page.getByTestId('room-area').textContent();
  await page.getByTestId('create-construction').click();

  await addLayer(page, 'Kalkzement', '1,5');
  await addLayer(page, 'Vollziegel 1400', '24');
  await addLayer(page, 'EPS 035', '14');
  await addLayer(page, 'Kunstharzputz', '1');
  await expect(page.getByTestId('layer-row')).toHaveCount(4);
  // Same build-up as the physics unit test: U = 0.222 W/m²K
  await expect(page.getByTestId('u-value')).toHaveText('0,222 W/m²K');
  await expect(page.getByTestId('glaser-verdict')).toHaveText('Kein Tauwasser im Bauteil');
  await expect(page.getByTestId('cross-section').locator('rect')).toHaveCount(4);

  // The wall takes the layer total, and the room keeps its inner size
  await expect(page.getByTestId('wall-thickness')).toHaveText('40,5 cm');
  await expect(page.getByTestId('reference-line')).toBeVisible();
  await expect(page.getByTestId('room-area')).toHaveText(roomArea ?? '');

  // Moving a layer changes the order but not the U-value
  await page.getByRole('button', { name: 'Nach innen schieben' }).nth(2).click();
  await expect(page.getByTestId('layer-material').nth(1)).toHaveText('EPS 035');
  await expect(page.getByTestId('u-value')).toHaveText('0,222 W/m²K');
});

test('filters products by λ and adds an own product', async ({ page }) => {
  await openEditor2D(page);
  const s = await drawHouse(page);
  await page.keyboard.press('v');
  await page.mouse.click(s.x + 200, s.y + 6); // wall body, outside the drawn inner face
  await page.getByTestId('create-construction').click();
  await page.getByTestId('add-layer').click();
  await page.getByTestId('material-max-lambda').fill('0,025');
  const hits = page.getByTestId('material-hit');
  await expect(hits.first()).toBeVisible();
  for (const text of await hits.allTextContents()) {
    const lambda = Number(/λ = ([\d,]+)/.exec(text)?.[1]?.replace(',', '.'));
    expect(lambda).toBeLessThanOrEqual(0.025);
  }
  await page.getByRole('button', { name: 'Eigenes Produkt anlegen' }).click();
  await page.getByTestId('user-material-name').fill('Testdämmung 031');
  await page.getByTestId('user-material-lambda').fill('0,031');
  await page.getByTestId('user-material-form').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByTestId('layer-material')).toHaveText('Testdämmung 031');
  // 10 cm at λ 0.031: R_T = 0.13 + 3.226 + 0.04 = 3.396 → U = 0.294
  await expect(page.getByTestId('u-value')).toHaveText('0,294 W/m²K');
});

test('demo house shows U-values out of the box', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await page.getByRole('button', { name: 'Dachgeschoss' }).click();
  const panels = page.getByTestId('construction-panel');
  // Attic: roof panel and floor panel
  await expect(panels).toHaveCount(2);
  await expect(page.getByTestId('u-value').first()).toContainText('W/m²K');
  await expect(page.getByTestId('glaser-verdict').first()).toHaveText('Kein Tauwasser im Bauteil');
});

test('the cross-section switches between temperature and Glaser view', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo-Haus laden' }).click();
  await page.getByRole('button', { name: 'Dachgeschoss' }).click();
  const section = page.getByTestId('cross-section').first();
  await expect(section.getByTestId('temperature-chart')).toBeVisible();
  await expect(section.getByTestId('surface-temperature-inside')).toContainText('°C');
  await section.getByRole('button', { name: 'Glaser-Diagramm' }).click();
  await expect(section.getByTestId('glaser-chart')).toBeVisible();
  await expect(section.getByTestId('temperature-chart')).toHaveCount(0);
});
