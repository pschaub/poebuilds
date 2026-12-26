import { act } from 'preact/test-utils';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { gearTip } from '../src/content/guide';
import { clipsFor } from '../src/clips/library';
import { openIntro, openSkill } from '../src/catalog/dialogs';
import { openFilter } from '../src/catalog/FilterDialog';
import { findClasses, findStyles, parseFilter } from '../src/catalog/search';
import { bestGoal, reason, score } from '../src/catalog/ratings';
import { openBuildSources, openSources } from '../src/build/Sources';
import { closeDialog } from '../src/components/Dialog';
import { GOALS } from '../src/content/goals';
import { statNames, longStatNames } from '../src/content/statNames';
import { atlas, loadBuild, styleById } from '../src/data/store';
import type { Gear } from '../src/data/types';
import { setLang } from '../src/i18n';
import { comparedStyles, finishedSteps, savedStyles } from '../src/prefs';
import { buildHref, catalogHref, TABS } from '../src/router';
import { open, root, startApp } from './pages';

/** Inhalt einer Seite in Kurzform: Texte, Ziele und Zustände, ohne Aufbau und Klassen. */
function outline(from: Element): string[] {
  const lines: string[] = [];
  const visit = (el: Element) => {
    const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
    const marks = [
      el.getAttribute('aria-label'), el.getAttribute('href'), el.tagName === 'IMG' && el.getAttribute('src')?.split('/').at(-1),
      ['pressed', 'current'].filter((state) => !['false', null].includes(el.getAttribute(`aria-${state}`))).map(() => '✓')[0],
      (el as HTMLButtonElement).disabled && 'gesperrt',
      el.tagName === 'svg' && el.childElementCount > 0 && 'Symbol',
      ...['good', 'bad', 'done', 'up-next', 'on'].filter((name) => el.classList.contains(name)),
    ].filter(Boolean);
    if (own || marks.length) lines.push([own, ...marks].filter(Boolean).join(' | '));
    for (const child of el.children) visit(child);
  };
  visit(from);
  return lines;
}

beforeAll(() => startApp('de'));
afterEach(() => {
  closeDialog();
  comparedStyles.value = savedStyles.value = finishedSteps.value = [];
});

// Verschiedene Klassen, Waffen und Sonderfälle: Gestalten, Diener, Fläschchen, Fallen
const EXAMPLES = [['totem', 90], ['spectres', 31], ['flask-concoctions', 6], ['bleed-and-finish', 60], ['beast-companion', 1], ['twin', 90]] as const;

describe('Inhalt der Seiten', () => {
  for (const [id, level] of EXAMPLES) {
    it.each(TABS)(`${id} auf Stufe ${level}: %s`, async (tab) => {
      setLang('de');
      await open(buildHref(id, tab, level));
      expect(outline(root.querySelector('main')!)).toMatchSnapshot();
    });
  }
  it.each(TABS)('auf Englisch: %s', async (tab) => {
    setLang('en');
    await open(buildHref('totem', tab, 60));
    expect(outline(root.querySelector('.tab-body')!)).toMatchSnapshot();
  });
  it.each(['#alle', '#alle/stile/sort=3', '#alle/klassen', '#alle/klassen/a=Shaman', '#alle/stile/sort=az&x=video&s=3&c=Witch&t=n', '#alle/stile/q=gibtsnicht', '#alle/stile/x=fav', '#vergleich/totem', '#vergleich/', '#vergleich/totem,spectres,twin', '#buildflix'])('Übersicht %s', async (hash) => {
    setLang('de');
    await open(hash);
    expect(outline(root).slice(0, 170)).toMatchSnapshot();
  });

  it('Gemerktes, Vergleich und erledigte Schritte', async () => {
    setLang('de');
    savedStyles.value = ['totem', 'spectres'];
    comparedStyles.value = ['totem', 'twin'];
    finishedSteps.value = ['totem:0', 'totem:2', 'spectres:1'];
    await open(catalogHref('stile', 'x=fav'));
    expect(outline(root)).toMatchSnapshot('Katalog');
    await open(buildHref('totem', 'Leveln'));
    expect(outline(root.querySelector('.tab-body')!)).toMatchSnapshot('Leveln');
  });
});

describe('Inhalt der Fenster', () => {
  const shown = async (show: () => void) => {
    await open('#alle');
    await act(show);
    return outline(root.querySelector('dialog')!);
  };
  it('Fertigkeiten jeder Art', async () => {
    setLang('de');
    const all = Object.entries(atlas.skills);
    for (const kind of [...new Set(all.map(([, [, , k]]) => k))].sort()) {
      const [id] = all.find(([, [, , k]]) => k === kind)!;
      expect(await shown(() => openSkill(id))).toMatchSnapshot(`Art ${kind}`);
    }
    expect(await shown(() => openSkill('Cyclone'))).toMatchSnapshot('Hauptfertigkeit');
  });
  it('Einschätzung, Filter und Quellen', async () => {
    setLang('de');
    const filter = parseFilter('stile', 'c=Witch&s=1');
    for (const [name, show] of Object.entries({
      Einschätzung: () => openIntro(styleById('totem')!),
      'Filter für Builds': () => openFilter('stile', filter),
      'Filter für Klassen': () => openFilter('klassen', parseFilter('klassen', '')),
      Quellen: () => openSources(),
      'Quellen eines Builds': () => openBuildSources(styleById('totem')!),
    })) expect(await shown(show)).toMatchSnapshot(name);
  });
});

describe('Texte und Reihenfolgen', () => {
  const ids = (query: string) => findStyles(parseFilter('stile', query), ['totem', 'twin']).map((s) => s.id);

  it('Tipps zu jedem Ausrüstungsplatz', async () => {
    const slots = ['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots', 'Amulet', 'Ring 1', 'Belt', 'Flask 1', 'Charm 1', 'Charm 2', 'Charm 3'];
    for (const language of ['de', 'en'] as const) {
      setLang(language);
      const tips: Record<string, string> = {};
      // Bär, Wolf, Mensch und ohne Gestalt
      for (const id of ['totem', 'twin', 'bleed-and-finish', 'spectres', ...atlas.styles.filter((s) => s.c === 'Druid').map((s) => s.id)]) {
        const file = await loadBuild(id);
        for (const slot of slots) for (const level of [60, 90]) {
          const gear = file.plans[90].gear.find((g) => g.slot === slot) ?? { slot, base: '' } as Gear;
          tips[`${id} ${slot} ${level}`] = gearTip(styleById(id)!, file, gear, level);
        }
      }
      const texts = [...new Set(Object.values(tips))];
      expect(texts).toMatchSnapshot(`${language}: Texte`);
      expect(Object.entries(tips).map(([key, tip]) => `${key}: ${texts.indexOf(tip)}`).join('; ')).toMatchSnapshot(`${language}: Zuordnung`);
    }
  });

  it('Suchergebnisse', () => {
    setLang('de');
    const queries = ['tank', 'tanky', 'robust', 'aurabot', 'dps', 'anfänger', 'wirbelwind', 'bär', 'hexe', 'witch', 'pob', 'armbrust', 'feuer ball', 'nekromantin',
      ...GOALS.flatMap((_, i) => [`&sort=${i}`, `&s=${i}`]), '&sort=az', '&s=3&s=5&sort=4', '&t=n', '&t=z&t=n', '&x=fav', '&x=video', '&x=fav&x=video', '&a=Shaman', '&c=Witch&a=Shaman', '&sort=7', '&sort=11'];
    expect(queries.map((q) => `${q}: ${ids(`q=${q}`).join(' ')}`)).toMatchSnapshot();
    expect(['', 'q=hexe', 'q=witch', 'q=blut', 'q=krieger', 'a=Shaman', 'c=Witch&c=Monk', 'q=talisman'].map((q) => `${q}: ${findClasses(parseFilter('klassen', q)).join(' ')}`)).toMatchSnapshot();
    setLang('en');
    expect([ids('sort=az').join(' '), findClasses(parseFilter('klassen', '')).join(' ')]).toMatchSnapshot();
  });

  it('Bewertungen, Clips und Namen der Werte', () => {
    setLang('de');
    expect(atlas.styles.map((s) => `${s.id}: ${GOALS.map((_, i) => score(s, i)).join(' ')} | ${bestGoal(s)}`)).toMatchSnapshot('Punkte');
    expect(GOALS.map((_, i) => [1, 2, 3].map((n) => { const s = atlas.styles.find((x) => Number(x.s[i]) === n); return s && reason(s, i); }))).toMatchSnapshot('Gründe');
    expect(atlas.styles.map((s) => `${s.id}: ${clipsFor(s).map((c) => `${c.skill}${c.yt ? ` ${c.yt.id}@${c.yt.start}+${c.yt.duration} ${c.yt.by} ${c.title?.join('/') ?? ''}` : ''}`).join(', ')}`)).toMatchSnapshot('Clips');
    expect([statNames, longStatNames]).toMatchSnapshot('Werte');
  });
});
