import { test as base, expect, type Page } from '@playwright/test';

/** Je eine Adresse für jede Art von Seite */
export const PAGES = {
  Startseite: '#alle',
  Suche: '#alle/stile/q=feuerball',
  'Ohne Treffer': '#alle/stile/q=xyzxyz',
  Klassen: '#alle/klassen',
  Buildflix: '#buildflix',
  Vergleich: '#vergleich/totem,skeleton-army,fireballs',
  Überblick: '#skeleton-army',
  Leveln: '#cyclone/Leveln',
  Fertigkeiten: '#fireballs/Fertigkeiten',
  Ausrüstung: '#skeleton-army/Ausr%C3%BCstung',
  Lootfilter: '#totem/Lootfilter',
  Passivbaum: '#ice-strikes/Passivbaum',
  Werte: '#skeleton-army/Werte',
};

/** Bilder und Videos kommen aus dem Netz. Die Tests laufen ohne sie und damit immer gleich. */
export const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page, baseURL }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route((url) => !url.href.startsWith(baseURL!) && url.protocol.startsWith('http'), (route) => route.abort());
    await use(errors);
    expect(errors).toEqual([]);
  }, { auto: true }],
});

export async function open(page: Page, hash: string) {
  await page.goto(`./${hash}`);
  await expect(page.locator('main h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export { expect };
