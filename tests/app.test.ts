import { act } from 'preact/test-utils';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { openSkill } from '../src/catalog/dialogs';
import { findStyles, parseFilter } from '../src/catalog/search';
import { atlas } from '../src/data/store';
import { setLang } from '../src/i18n';
import { comparedStyles, recentBuilds, savedStyles } from '../src/prefs';
import { startRouter } from '../src/router';
import { hasStyle } from '../src/data/store';
import { check, open, root, startApp } from './pages';

const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const button = (text: string) => [...root.querySelectorAll<HTMLElement>('button, a')].find((el) => (el.getAttribute('aria-label') ?? el.textContent)!.trim().startsWith(text))!;
const click = (el: HTMLElement) => act(() => el.click());

beforeAll(async () => {
  await startApp('de');
  startRouter(hasStyle);
});

describe('Bedienung', () => {
  it('zeigt beim Totem die Einzelkosten ohne eine Bilanz aus dem Aufstelltempo', async () => {
    await open('#totem/Werte/60');
    await click($('.skill-picker button:last-child'));
    const offence = $('.stat-groups').firstElementChild!.textContent!;
    expect(offence).toContain('Mana pro Einsatz');
    expect(offence).toContain('Aufstelltempo');
    expect(offence).not.toContain('Mana/s');
  });

  it('unterscheidet die Wurfkosten einer Falle von den gemeinsamen Kosten der Weberfalle', async () => {
    await open('#trap-chains/Werte/90');
    const offence = () => $('.stat-groups').firstElementChild!.textContent!;
    expect(offence()).toContain('Mana pro Einsatz');
    expect(offence()).toContain('Mana pro Sekunde');
    await click($('.skill-picker button:nth-child(2)'));
    expect(offence()).toContain('70 %');
    expect(offence()).not.toContain('Mana pro Einsatz');
    expect(offence()).not.toContain('deckt den Bedarf');
  });

  it('zeigt Katalog und Klassen in beiden Sprachen', async () => {
    for (const lang of ['de', 'en'] as const) {
      await act(() => setLang(lang));
      for (const hash of ['#alle', '#buildflix', '#alle/klassen', '#alle/stile/q=xyzxyz', '#vergleich/totem,cyclone,fireballs']) {
        await open(hash);
        check(`${lang} ${hash}`, lang);
      }
    }
    await act(() => setLang('de'));
  });

  it('sucht beim Tippen', async () => {
    await open('#alle');
    const input = $<HTMLInputElement>('.catalog input[type=search]');
    await act(() => {
      input.value = 'Totembär';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect($('.result-bar [role=status]').textContent).toMatch(/^\d Builds/);
    expect(root.textContent).toContain('Totembär');
  });

  it('merkt sich Builds und vergleicht höchstens drei', async () => {
    await open('#alle/stile/c=Druid');
    await click($('.save'));
    expect(savedStyles.value).toHaveLength(1);
    expect(localStorage.getItem('buildpfade-marked')).toContain(savedStyles.value[0]);
    for (const id of ['totem', 'lava', 'wolf']) comparedStyles.value = [...comparedStyles.value, id];
    await act(() => {});
    expect($('.tray').textContent).toContain('3/3');
    expect(root.querySelector('.card .icon-button:disabled')).not.toBeNull();
    await act(() => { comparedStyles.value = []; });
    expect(root.querySelector('.tray')).toBeNull();
  });

  it('filtert erst nach Bestätigung', async () => {
    await open('#alle');
    await click(button('Filter'));
    const dialog = $('dialog');
    await click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Hexe')!);
    const apply = [...dialog.querySelectorAll('button')].at(-1)!;
    expect(apply.textContent).toBe('12 anzeigen');
    expect($('.result-bar [role=status]').textContent).toBe('85 Builds');
    await click(apply);
    expect($('.result-bar [role=status]').textContent).toBe('12 Builds');
  });

  it('empfiehlt passend zum Ziel und blendet den Einstieg beim Filtern aus', async () => {
    await open('#alle/stile/sort=4');
    expect($('.goals [aria-current]').textContent).toBe('Boss-Schaden');
    expect($('.pick a').getAttribute('href')).toBe($('.card-link').getAttribute('href'));
    expect(root.querySelector('.class-group')).toBeNull();
    await open('#alle');
    expect(root.querySelectorAll('.class-group')).toHaveLength(10);
    expect(root.querySelectorAll('.card')).toHaveLength(85);
    await open('#alle/stile/c=Witch');
    expect(root.querySelector('.welcome')).toBeNull();
  });

  it('führt zuletzt angesehene Builds genau dorthin zurück, wo man war', async () => {
    recentBuilds.value = [];
    await open('#totem/Fertigkeiten/30');
    await open('#cyclone/Werte');
    await open('#totem/Passivbaum/60');
    await open('#alle');
    expect([...root.querySelectorAll('.recent a')].map((a) => a.getAttribute('href'))).toEqual(['#totem/Passivbaum/60', '#cyclone/Werte']);
  });

  it('führt über die Leiste Schritt für Schritt durch den Passivbaum', async () => {
    await open('#totem/Passivbaum');
    await vi.waitFor(() => expect(root.querySelector('.order li')).not.toBeNull());
    const steps = () => [...root.querySelectorAll<HTMLElement>('.order button')];
    const points = steps()[2].querySelector('b')!.textContent!;
    await click(steps()[2]);
    expect($('.point-slider output').textContent).toMatch(new RegExp(`^${points} / `));
    expect(steps()[2].getAttribute('aria-current')).toBe('step');
    expect(root.querySelectorAll('.order .reached')).toHaveLength(3);
    await click($('.order-toggle'));
    expect(root.querySelector('.with-order')).toBeNull();
    await click($('.order-toggle'));
    expect(root.querySelector('.with-order')).not.toBeNull();
  });

  it('hebt ein gewähltes Ziel mit einem zweiten Klick auf', async () => {
    await open('#alle');
    expect(root.querySelector('.goals [aria-current]')).toBeNull();
    for (const goal of [0, 5]) {
      await open('#alle');
      await click(root.querySelectorAll<HTMLElement>('.goals a')[goal]);
      expect($('.goals [aria-current]')).toBe(root.querySelectorAll('.goals a')[goal]);
      await click($('.goals [aria-current]'));
      expect(root.querySelector('.goals [aria-current]')).toBeNull();
      expect(root.querySelector('.welcome')).not.toBeNull();
    }
  });

  it('ordnet Werte und Lootfilter ihrem Bereich zu', async () => {
    for (const [hash, main] of [['#totem/Werte', 'Fertigkeiten'], ['#totem/Lootfilter/65', 'Ausrüstung'], ['#totem/Passivbaum', 'Passivbaum']]) {
      await open(hash);
      expect(root.querySelectorAll('.tabs a')).toHaveLength(5);
      expect($('.tabs [aria-current]').textContent!.trim()).toBe(main);
    }
  });

  it('findet Builds über den Namen ihrer Fertigkeiten', () => {
    for (const style of atlas.styles) for (const id of style.g) for (const name of atlas.skills[id].slice(0, 2)) {
      const found = findStyles(parseFilter('stile', new URLSearchParams({ q: name as string }).toString()));
      expect(found, name as string).toContain(style);
    }
  });

  it('führt von einer Fertigkeit zu passenden Builds', async () => {
    await open('#totem/Leveln');
    await click($('.step .chip'));
    expect(root.querySelectorAll('dialog .siblings a').length).toBeGreaterThan(0);
  });

  it('zeigt Buildflix mit gefüllten Reihen', async () => {
    await open('#buildflix');
    const rows = [...root.querySelectorAll('.reel')];
    expect(rows.length).toBeGreaterThanOrEqual(9);
    for (const row of rows) expect(row.querySelectorAll('.tile a').length, row.textContent!).toBeGreaterThan(0);
    expect(root.querySelectorAll('.ranked')).toHaveLength(10);
  });

  it('bietet jeden PoB-Plan mit XML an', async () => {
    await open('#totem');
    await click(button('PoB 2'));
    // Die gewählte Stufe steht vorn.
    expect([...root.querySelectorAll('dialog a[download]')].map((a) => a.getAttribute('href'))).toEqual([
      'builds/totem.xml', 'builds/start6.xml', 'builds/level30.xml', 'builds/level60.xml',
    ]);
  });

  it('behält die Stufe beim Umweg über den Lootfilter', async () => {
    await open('#totem/Fertigkeiten/30');
    await open('#totem/Lootfilter');
    expect(button('Ausrüstung').getAttribute('href')).toBe('#totem/Ausr%C3%BCstung/30');
  });

  it('öffnet Dialoge zu jeder Fertigkeitsart, Einschätzung und Quellen', async () => {
    for (const lang of ['de', 'en'] as const) {
      await act(() => setLang(lang));
      for (let kind = 0; kind < 6; kind++) {
        await act(() => openSkill(Object.keys(atlas.skills).find((id) => atlas.skills[id][2] === kind)!));
        expect($('dialog').hasAttribute('open')).toBe(true);
        check(`${lang} Fertigkeit ${kind}`, lang);
      }
      for (const { id } of atlas.styles) {
        await open(`#${id}`);
        await click($('.build-foot button'));
        check(`${lang} Quellen ${id}`, lang);
        await open(`#${id}/Leveln`);
        await click($('.banner .info'));
        check(`${lang} Einschätzung ${id}`, lang);
      }
    }
    await act(() => setLang('de'));
  }, 60_000);
});
