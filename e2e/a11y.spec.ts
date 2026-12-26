import AxeBuilder from '@axe-core/playwright';
import { expect, open, PAGES, test } from './pages';

const scan = async (page: Parameters<typeof open>[0]) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    // Die Adressen der Seiten beginnen mit #, sind aber keine Sprungmarken.
    // Im Filterfenster verdeckt die feste Fußzeile je nach Scrollstand die unterste Reihe.
    .disableRules(['skip-link', ...(await page.locator('.class-rows').count() ? ['target-size'] : [])])
    .analyze();
  return violations.map(({ id, nodes }) => ({ id, nodes: nodes.slice(0, 4).map((node) => `${node.target} ${node.any[0]?.message ?? node.failureSummary}`) }));
};

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const [name, hash] of Object.entries(PAGES)) {
  test(`${name} ist barrierefrei`, async ({ page }) => {
    await open(page, hash);
    expect(await scan(page)).toEqual([]);
  });
}

for (const [name, hash, button] of [
  ['Filter', '#alle/stile/c=Witch', /^Filter/],
  ['PoB 2', '#totem', /^PoB 2/],
  ['Build wechseln', '#totem', /^Build wechseln/],
  ['Quellen', '#totem', /^Quellen und Rechenweg/],
] as const) {
  test(`Fenster „${name}“ ist barrierefrei`, async ({ page }) => {
    await open(page, hash);
    await page.locator('main').getByRole('button', { name: button }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await scan(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
}
