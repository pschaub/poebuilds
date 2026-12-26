import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { expect, open, test } from './pages';

test('Suche führt über den Namen einer Fertigkeit zum Build', async ({ page }) => {
  await open(page, '#alle');
  await page.getByRole('searchbox').fill('fireball');
  await expect(page.getByRole('status').first()).toHaveText(/^\d Builds$/);
  await page.getByRole('link', { name: 'Feuerbälle' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Feuerbälle');
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('fireball');
});

test('Filter gilt nach dem Bestätigen und lässt sich wieder lösen', async ({ page }) => {
  await open(page, '#alle');
  await page.getByRole('button', { name: 'Filter' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Hexe', exact: true }).click();
  await dialog.getByRole('button', { name: /anzeigen/ }).click();
  await expect(page.getByRole('status').first()).toHaveText('12 Builds');
  await page.getByRole('link', { name: /Filter entfernen/ }).click();
  await expect(page.locator('.class-group')).toHaveCount(10);
});

test('Merken und Sprache bleiben nach dem Neuladen', async ({ page }) => {
  await open(page, '#totem');
  await page.locator('.banner .save').click();
  await page.getByRole('button', { name: /English/ }).click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Totem bear');
  await expect(page.locator('.saved-link .count')).toHaveText('1');
});

for (const [locale, title] of [['de-AT', 'Totembär'], ['en-GB', 'Totem bear'], ['fr-FR', 'Totem bear']]) {
  test.describe(locale, () => {
    test.use({ locale });
    test(`beginnt mit „${title}“`, async ({ page }) => {
      await open(page, '#totem');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    });
  });
}

test('PoB-Kopie passt zur gewählten Stufe und bestätigt nur diese Zeile', async ({ page }) => {
  await open(page, '#cyclone');
  // Das Schreibziel bleibt im Tab, damit der Test die Systemzwischenablage unberührt lässt.
  await page.evaluate(() => {
    let code = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => { code = text; }, readText: async () => code },
    });
  });
  await page.getByRole('button', { name: 'PoB 2' }).click();
  const rows = page.getByRole('dialog').locator('.pob-row');
  const row = rows.filter({ hasText: 'Stufe 60' });
  await row.getByRole('button', { name: 'PoB-Code kopieren' }).click();
  await expect(row.getByRole('button', { name: 'Kopiert', exact: true })).toBeVisible();
  await expect(rows.getByRole('button', { name: 'Kopiert', exact: true })).toHaveCount(1);
  const code = await page.evaluate(() => navigator.clipboard.readText());
  const xml = await readFile('public/builds/cyclone-60.xml', 'utf8');
  expect(inflateSync(Buffer.from(code, 'base64url')).toString()).toBe(xml.replace(/\r/g, ''));
});

test('Lootfilter lässt sich laden', async ({ page }) => {
  await open(page, '#totem/Lootfilter');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Filter herunterladen' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('totem.filter');
  expect(await readFile(await file.path(), 'utf8')).toContain('NeverSink');
});

test('Passivbaum zeichnet, zoomt und behält den Ausschnitt im Vollbild', async ({ page }) => {
  await open(page, '#skeleton-army/Passivbaum');
  const canvas = page.locator('.tree canvas');
  const shot = async () => (await canvas.screenshot()).toString('base64');
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(600);
  const first = await shot();
  await page.getByRole('button', { name: 'Einzoomen' }).click();
  await page.waitForTimeout(600);
  expect(await shot()).not.toBe(first);
  await page.getByRole('button', { name: 'Baum vergrößern' }).click();
  await expect(page.getByRole('button', { name: 'Vollbild schließen' })).toBeVisible();
  await page.getByRole('button', { name: 'Vollbild schließen' }).click();
  await expect(page.getByRole('button', { name: 'Baum vergrößern' })).toBeVisible();
});

test('Buildflix lässt sich mit der Maus ziehen, ohne einen Build zu öffnen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Auf dem Handy scrollt der Browser selbst.');
  await open(page, '#buildflix');
  const row = page.locator('.reel ul').first();
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 700, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(300);
  await expect(page).toHaveURL(/#buildflix$/);
  await page.getByRole('button', { name: /zurück$/ }).first().click();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeLessThan(5);
});

test('Buildflix öffnet einen Build beim Antippen', async ({ page }) => {
  await open(page, '#buildflix');
  await page.locator('.reel').first().getByRole('link').nth(1).click();
  await expect(page.locator('.tabs')).toBeVisible();
});

test('kommt mit der Tastatur zur Suche und in einen Build', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Ohne Tastatur');
  await open(page, '#alle');
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.keyboard.type('totem');
  await page.getByRole('link', { name: 'Totembär' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Totembär');
});
