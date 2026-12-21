import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { deltaRows } from '../src/build/GearView';
import { itemLines, itemTextDE } from '../src/content/itemText';
import { atlas, items, loadBuild, planLevels } from '../src/data/store';
import { setLang, type Lang } from '../src/i18n';
import { buildHref } from '../src/router';
import { check, open, root, startApp } from './pages';

it.each<Lang>(['de', 'en'])('zeigt jedes Ausrüstungsteil jedes Builds (%s)', async (lang) => {
  await startApp(lang);
  let pieces = 0;
  for (const style of atlas.styles) {
    for (const level of planLevels(await loadBuild(style.id))) {
      const hash = buildHref(style.id, 'Ausrüstung', level);
      await open(hash);
      for (const slot of root.querySelectorAll<HTMLElement>('.outfit button')) {
        await act(() => slot.click());
        expect(slot.getAttribute('aria-pressed'), hash).toBe('true');
        expect(root.querySelector('.piece > p')!.textContent!.length, hash).toBeGreaterThan(10);
        check(`${lang} ${hash} ${slot.title}`, lang);
        pieces++;
      }
    }
  }
  expect(pieces).toBeGreaterThan(3000);
  setLang('de');
}, 60_000);

it('scrollt am Handy zur Beschreibung', async () => {
  await startApp('de');
  await open('#totem/Ausr%C3%BCstung');
  const piece = root.querySelector('.piece')!;
  let scrolled = 0;
  piece.getBoundingClientRect = () => ({ top: 5000 }) as DOMRect;
  piece.scrollIntoView = () => { scrolled++; };
  await act(() => root.querySelectorAll<HTMLElement>('.outfit button')[3].click());
  expect(scrolled).toBe(1);
});

it('übersetzt Gegenstandstexte und lässt Unbekanntes unverändert', () => {
  const de = (text: string) => itemTextDE(text, items);
  expect(de('Bonded: 10% increased Armour and Evasion')).toBe('Verbunden: 10% erhöhte Rüstung und Ausweichen');
  expect(de('  Sockets: S S  ')).toBe('  Fassungen: S S  ');
  expect(de('Has 1 Charm Slot')).toBe('Hat 1 Phiolen-Platz');
  expect(de('Has 2 Charm Slot')).toBe('Hat 2 Phiolen-Plätze');
  expect(de('Adds 1 to 2 Cold damage')).toBe('Fügt 1 bis 2 Kälteschaden hinzu');
  expect(de('Adds 1 to 2 Fire damage to Attacks')).toBe('Fügt Angriffen 1 bis 2 Feuerschaden hinzu');
  expect(de('Grants Skill: Nirgendwo')).toBe('Gewährt Fertigkeit: Nirgendwo');
  expect(de('Grants Skill: Level 3 Nirgendwo')).toBe('Gewährt Fertigkeit: Nirgendwo (Stufe 3)');
  expect(de('Ganz unbekannt')).toBe('Ganz unbekannt');
});

it('lässt den Kopf aus PoB weg', () => {
  const gear = { slot: 'Ring 1', base: 'Ruby Ring', text: 'Rarity: RARE\nStorm Path\nRuby Ring\nItem Level: 80\nImplicits: 1\n+30 to maximum Life' };
  expect(itemLines(gear)).toEqual(['+30 to maximum Life']);
  expect(itemLines(gear, items)).toEqual(['+30 zu maximalem Leben']);
});

it('zeigt Verluste als Verlust', () => {
  expect(deltaRows({ Life: -12, FireResist: 5, Mana: 0.01 })).toEqual([['Leben', '-12', 'bad'], ['Feuerwiderstand', '+5 %', 'good']]);
});
