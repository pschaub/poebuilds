import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { damageLabel, damageValue, defaultSkill, overviewTiles, partsFor, skillNote, statsFor, strongestDefence, usualEnemy } from '../src/build/values';
import { closestLevel } from '../src/build/BuildPage';
import { slotName } from '../src/build/GearView';
import { mergeFilters } from '../src/build/lootMerge';
import { gradeText, reason, whyPicked } from '../src/catalog/ratings';
import { countResults, fold, parseFilter } from '../src/catalog/search';
import { lootTips } from '../src/content/guide';
import { TOP_PICKS } from '../src/content/goals';
import { atlas, itemName, itemUrl, loadBuild, loadCore, mainSkill, skillImage, skillName, styleById } from '../src/data/store';
import type { BuildFile, Plan, PlanSkill, Stats, Style } from '../src/data/types';
import { num, percent, setLang, signed } from '../src/i18n';
import { navigate, replace, route, startRouter } from '../src/router';
import { hasStyle } from '../src/data/store';

const stats = (values: object) => values as Stats;
const skill = (values: object) => ({ id: 'Test', ...values }) as PlanSkill;

beforeAll(loadCore);
afterEach(() => {
  setLang('de');
  vi.restoreAllMocks();
});

describe('Werte', () => {
  it('benennt und wählt den passenden Schadenswert', () => {
    const cases: [object, string, number][] = [
      [{ minion: true, CombinedDPS: 5 }, 'Schaden/s je Kreatur', 5],
      [{ displayDot: true, TotalDotDPS: 7 }, 'Schaden über Zeit/s', 7],
      [{ displayDot: true }, 'Schaden über Zeit/s', 0],
      [{ hitOnly: true, AverageDamage: 9 }, 'Ø Treffer', 9],
      [{ displayHit: true }, 'Ø Treffer', 0],
      [{ CombinedDPS: 3 }, 'Schaden/s', 3],
    ];
    for (const [values, label, value] of cases) {
      expect(damageLabel(stats(values))).toBe(label);
      expect(damageValue(stats(values))).toBe(value);
    }
  });

  it('erklärt jede Art von Wert', () => {
    const note = (values: object) => skillNote(skill({}), stats(values));
    expect(note({})).toMatch(/keinen direkten Schaden/);
    expect(note({ minion: true, CombinedDPS: 1 })).toMatch(/einzelne Kreatur/);
    expect(note({ displayDot: true, TotalDotDPS: 1 })).toMatch(/während der Wirkung/);
    expect(note({ hitOnly: true, AverageDamage: 1 })).toMatch(/einzelnen Treffer/);
    expect(note({ displayHit: true, AverageDamage: 1 })).toMatch(/einzelnen Treffer/);
    expect(note({ CombinedDPS: 1 })).toMatch(/durchgehender Anwendung/);
  });

  it('nimmt sinnvolle Vorgaben, wenn Angaben fehlen', () => {
    const plan = (skills: object[]) => ({ skills: skills.map(skill) }) as Plan;
    const life = { Boss: { Life: 10, Mana: 5, SpiritUnreserved: 4 } };
    expect(defaultSkill(plan([{ id: 'a', stats: life }, { id: 'b', stats: life }])).id).toBe('a');
    expect(defaultSkill(plan([{ id: 'Dark_Effigy', main: true, stats: life }])).id).toBe('Dark_Effigy');
    expect(defaultSkill(plan([{ id: 'Dark_Effigy', main: true, stats: life }, { id: 'Essence_Drain', stats: life }])).id).toBe('Essence_Drain');
    expect(mainSkill(plan([{ id: 'a' }, { id: 'b' }])).id).toBe('a');
    expect(usualEnemy(skill({ stats: { Pinnacle: {} } }))).toBe('Pinnacle');
    expect(overviewTiles(plan([{ stats: life }]))[0]).toEqual(['Wille frei', '4']);
    expect(strongestDefence(stats({}))).toEqual(['Rüstung', '0']);
    expect(strongestDefence(stats({ Evasion: 8, Armour: 2 }))).toEqual(['Ausweichwert', '8']);
  });

  it('nutzt Rauschwerte nur, wenn es sie gibt', () => {
    const angry = skill({ stats: { Boss: { a: 1 } }, rage: { 48: { Boss: { a: 2 } } }, parts: { Boss: ['x'], 'Boss@48': ['y'] } });
    expect(statsFor(angry, 'Boss', 48)).toEqual({ a: 2 });
    expect(statsFor(angry, 'Boss', 0)).toEqual({ a: 1 });
    expect(partsFor(angry, 'Boss')).toEqual(['x']);
    expect(partsFor(angry, 'Boss', 48)).toEqual(['y']);
    expect(partsFor(skill({ stats: {} }), 'Boss')).toEqual([]);
    expect(statsFor(skill({}), 'Boss')).toBeUndefined();
  });

  it('schreibt Zahlen in beiden Sprachen', () => {
    expect([num(undefined), num(Infinity), num(1234.5, 1), signed(3), signed(-3), percent(5)]).toEqual(['–', '–', '1.234,5', '+3', '-3', '5 %']);
    setLang('en');
    expect([num(1234.5, 1), percent(5)]).toEqual(['1,234.5', '5%']);
  });
});

describe('Bewertung', () => {
  it('begründet jede Note', () => {
    const style = { ...atlas.styles[0], s: '0123210' } as Style;
    expect([0, 1, 2, 3].map((goal) => gradeText(style, goal))).toEqual(['Kein Fokus', 'Anspruchsvoll', 'Gut', 'Sehr gut']);
    expect(gradeText(style, 5)).toBe('Gering');
    expect(reason(style, 0)).toMatch(/Nebenstärke/);
    expect(reason(style, 2)).toMatch(/\S/);
    expect(whyPicked(style, 0)).toContain('. ');
    const top = TOP_PICKS[4];
    expect(whyPicked(styleById(top.id)!, 4)).toBe(top.why[0]);
  });

  it('zählt Treffer je Bereich', () => {
    const all = { q: '', sort: 0, facets: {} };
    expect([countResults('stile', all, []), countResults('klassen', all, [])]).toEqual([85, Object.keys(atlas.classes).length]);
    expect(countResults('klassen', { ...all, facets: { a: [atlas.classes.Witch.asc[0].en] } }, [])).toBe(1);
    expect(countResults('stile', { ...all, facets: { x: ['video', 'fav'], s: ['1', '4'] } }, atlas.styles.map((s) => s.id))).toBeGreaterThan(0);
    expect(fold('Größe & Maß')).toBe('grosse mass');
  });

  it('übergeht unbekannte Angaben in der Adresse', () => {
    expect(parseFilter('stile', 'sort=9&c=Pirat')).toEqual({ q: '', sort: 0, facets: {} });
  });
});

describe('Unbekanntes', () => {
  it('fällt auf lesbare Namen zurück', () => {
    expect(skillName('Neue_Gemme')).toBe('Neue Gemme');
    expect(skillImage('Neue_Gemme')).toBeUndefined();
    expect(itemName('Neuer Helm')).toBe('Neuer Helm');
    expect(itemUrl('Neuer Helm')).toBe('https://poe2db.tw/de/Neuer_Helm');
    expect(slotName('Neuer Platz')).toBe('Neuer Platz');
  });

  it('nimmt die nächstkleinere Stufe, sonst die kleinste', () => {
    const file = { plans: { 30: {}, 60: {} } } as unknown as BuildFile;
    expect([6, 45, 90, undefined].map((level) => closestLevel(file, level))).toEqual([30, 30, 60, 60]);
  });

  it('erklärt Vorräte im Lootfilter', async () => {
    const style = styleById('totem')!;
    const file = await loadBuild('totem');
    const tip = (name: string) => lootTips(style, { ...file, samples: [['', '', name]] } as unknown as BuildFile, 0)[2];
    expect(tip('Thawing Charm')).toMatch(/Einfrieren/);
    expect(tip('Mind Rune')).toMatch(/Manaraub/);
    expect(tip('Body Rune')).toMatch(/Fassung aufheben/);
    expect(tip('Etwas')).toBe('Für später aufheben.');
  });
});

describe('Eigene Filter', () => {
  const build = '# BUILDPFADE-BEGIN x\nShow\n# BUILDPFADE-END\n# BUILDPFADE-PRE x\nShow\n# BUILDPFADE-PRE-END\n';
  const own = 'Show # $type->endgame->flasks\nWaystoneTier 1\n"Talismans"\n"Sanguar Oil"\nHide\n';
  it('kommt ohne Wegpunkte aus', () => {
    const { text, first } = mergeFilters(own, build);
    expect(first).toBe(true);
    expect(text.indexOf('PRE x')).toBeLessThan(text.indexOf('BEGIN x'));
  });
  it('meldet kaputte Buildfilter', () => {
    expect(() => mergeFilters(own, 'leer')).toThrow('Could not load the markers');
  });
});

describe('Speicher und Abrufe', () => {
  it('richtet sich ohne eigene Wahl nach dem Browser', async () => {
    const start = async (language: string, saved?: string) => {
      localStorage.clear();
      if (saved) localStorage.setItem('buildpfade-lang', saved);
      vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
      vi.resetModules();
      return (await import('../src/i18n')).lang.value;
    };
    expect([await start('de-AT'), await start('fr'), await start('fr', 'de')]).toEqual(['de', 'en', 'de']);
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('kommt ohne Speicherzugriff und mit kaputten Einträgen aus', async () => {
    localStorage.setItem('buildpfade-marked', '{kaputt');
    localStorage.setItem('buildpfade-steps', '{"kein":"Feld"}');
    localStorage.setItem('buildpfade-recent', '["#totem", 5]');
    localStorage.setItem('buildpfade-lang', 'en');
    vi.resetModules();
    const prefs = await import('../src/prefs');
    expect([prefs.savedStyles.value, prefs.finishedSteps.value, prefs.recentBuilds.value]).toEqual([[], [], ['#totem']]);
    expect((await import('../src/i18n')).lang.value).toBe('en');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('gesperrt'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('gesperrt'); });
    expect(prefs.readPref('lang')).toBeNull();
    expect(() => prefs.writePref('lang', 'de')).not.toThrow();
    localStorage.clear();
  });

  it('versucht fehlgeschlagene Abrufe beim nächsten Mal erneut', async () => {
    await expect(loadBuild('gibtsnicht')).rejects.toThrow('404');
    const real = fetch;
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ plans: {} }) }));
    await expect(loadBuild('gibtsnicht')).resolves.toEqual({ plans: {} });
    vi.stubGlobal('fetch', real);
  });
});

describe('Verlauf und Scrollposition', () => {
  const scroll = vi.fn();
  const frame = () => new Promise<number>((done) => requestAnimationFrame(done));
  const at = (y: number) => Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  beforeAll(() => {
    startRouter(hasStyle);
    window.scrollTo = scroll as never;
  });
  afterEach(() => {
    at(0);
    scroll.mockClear();
    document.body.replaceChildren();
  });
  const link = (html: string, init: MouseEventInit = {}) => {
    document.body.innerHTML = html;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    // Den Rest erledigt sonst jsdom und wechselt die Adresse später von selbst.
    let caught = false;
    window.addEventListener('click', () => { caught = event.defaultPrevented; event.preventDefault(); }, { once: true });
    document.body.firstElementChild!.dispatchEvent(event);
    return caught;
  };

  it('fängt nur einfache Klicks auf eigene Links ab', () => {
    expect(link('<a href="#totem">x</a>')).toBe(true);
    expect(route.value).toMatchObject({ page: 'build', id: 'totem' });
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) expect(link('<a href="#alle">x</a>', init)).toBe(false);
    expect(link('<a href="#alle" download>x</a>')).toBe(false);
    expect(link('<p>x</p>')).toBe(false);
    expect(route.value).toMatchObject({ page: 'build' });
  });

  it('springt beim Zielwechsel nicht und lässt die Leiste eines Builds stehen', () => {
    navigate('#alle');
    scroll.mockClear();
    navigate('#alle');
    navigate('#alle/stile/sort=3');
    expect(scroll).not.toHaveBeenCalled();
    navigate('#totem');
    expect(scroll).toHaveBeenLastCalledWith(0, 0);
    scroll.mockClear();

    at(900);
    document.body.innerHTML = '<div class="top"></div><div class="build-main"></div>';
    document.querySelector('.build-main')!.getBoundingClientRect = () => ({ top: -500 }) as DOMRect;
    navigate('#totem/Fertigkeiten');
    expect(scroll).toHaveBeenLastCalledWith(0, 400);
    document.querySelector('.top')!.remove();
    navigate('#totem/Werte');
    expect(scroll).toHaveBeenLastCalledWith(0, 336);
    document.body.replaceChildren();
    navigate('#totem/Leveln');
    expect(scroll).toHaveBeenLastCalledWith(0, 0);
    at(0);
    scroll.mockClear();
    navigate('#totem/Fertigkeiten');
    expect(scroll).not.toHaveBeenCalled();
  });

  it('kehrt beim Zurückgehen an die alte Stelle zurück', async () => {
    navigate('#alle/klassen');
    at(700);
    await frame();
    navigate('#cyclone');
    at(0);
    const back = new Promise((done) => window.addEventListener('popstate', done, { once: true }));
    history.back();
    await back;
    // Der Router stellt die Position nach zwei Bildern wieder her.
    await frame();
    await frame();
    expect(route.value).toMatchObject({ panel: 'klassen' });
    expect(scroll).toHaveBeenLastCalledWith(0, 700);
    scroll.mockClear();
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    window.dispatchEvent(new PopStateEvent('popstate', { state: { entry: 5 } }));
    await frame();
    await frame();
    expect(scroll).toHaveBeenLastCalledWith(0, 0);
  });

  it('ersetzt die Adresse beim Tippen ohne neuen Eintrag', () => {
    replace('#alle/stile/q=b');
    const { length } = history;
    replace('#alle/stile/q=ba');
    replace('#alle/stile/q=ba');
    expect(history.length).toBe(length);
    expect(route.value).toMatchObject({ query: 'q=ba' });
  });
});
