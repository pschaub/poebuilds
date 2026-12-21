import { expect, open, PAGES, test } from './pages';

for (const [name, hash] of Object.entries(PAGES)) {
  for (const lang of ['de', 'en']) {
    test(`${name} passt in die Breite (${lang})`, async ({ page }) => {
      await page.addInitScript((code) => localStorage.setItem('buildpfade-lang', code), lang);
      await open(page, hash);
      const wide = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const scrolls = (el: Element | null): boolean => !!el && el !== document.body && (getComputedStyle(el).overflowX !== 'visible' || scrolls(el.parentElement));
        return {
          page: Math.max(0, document.documentElement.scrollWidth - width),
          parts: [...document.querySelectorAll('body *')]
            .filter((el) => el.checkVisibility() && el.getBoundingClientRect().right > width + 1 && !scrolls(el))
            .map((el) => el.outerHTML.slice(0, 120)),
          // Abgeschnittene Beschriftungen auf Knöpfen und in der Navigation
          cut: [...document.querySelectorAll<HTMLElement>('.button, .chip, .toggle, nav a')]
            .filter((el) => el.checkVisibility() && !el.classList.contains('card-link') && el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.outerHTML.slice(0, 120)),
        };
      });
      expect(wide).toEqual({ page: 0, parts: [], cut: [] });
    });
  }
}

test('Kopfzeile passt bei jeder Breite', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Die Breite ist auf dem Handy fest.');
  await open(page, '#alle');
  for (const lang of [/Deutsch/, /English/]) {
    await page.getByRole('button', { name: lang }).click();
    for (let width = 320; width <= 1400; width += 40) {
      await page.setViewportSize({ width, height: 800 });
      const problems = await page.evaluate(() => {
        const top = document.querySelector('.top')!;
        const boxes = [...top.children].filter((el) => getComputedStyle(el).position !== 'fixed').map((el) => el.getBoundingClientRect());
        return {
          overflow: Math.max(0, top.scrollWidth - top.clientWidth),
          overlap: boxes.slice(1).some((box, i) => box.left < boxes[i].right - 1),
        };
      });
      expect(problems, `${lang} ${width}px`).toEqual({ overflow: 0, overlap: false });
    }
  }
});

test('Auswahlfeld hat rechts so viel Abstand wie oben', async ({ page }) => {
  await open(page, '#alle/stile/c=Witch');
  const gap = await page.locator('.sort').evaluate((sort) => {
    const field = sort.querySelector('select')!.getBoundingClientRect();
    const arrow = sort.querySelector('.icon')!.getBoundingClientRect();
    return [field.right - arrow.right, arrow.top - field.top].map(Math.round);
  });
  expect(gap).toEqual([14, 14]);
});

test('Beschriftungen sitzen in Knöpfen mittig', async ({ page }) => {
  await open(page, '#skeleton-army');
  const off = await page.locator('.button').evaluateAll((buttons) => buttons.filter((el) => el.checkVisibility() && el.textContent!.trim()).map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return Math.abs(text.top + text.height / 2 - box.top - box.height / 2);
  }));
  expect(off.length).toBeGreaterThan(0);
  for (const distance of off) expect(distance).toBeLessThanOrEqual(1.5);
});

test('beim Wählen eines Ziels springt nichts', async ({ page }) => {
  await open(page, '#alle');
  const place = () => page.locator('.class-row').evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
  const before = await place();
  for (const link of await page.getByRole('navigation', { name: 'Ziel wählen' }).getByRole('link').all()) {
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'true');
    expect(await place()).toBe(before);
  }
});
