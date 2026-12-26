import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { StatsView } from '../src/build/StatsView';
import { clipsPaused } from '../src/clips/stage';
import { placeTip, TipHost } from '../src/components/Tip';
import { Art, ExternalLink } from '../src/components/ui';
import { buildClips, comboFor, tipFor } from '../src/content/guide';
import { atlas, hasStyle, loadBuild, styleById } from '../src/data/store';
import type { BuildFile, Plan, Style } from '../src/data/types';
import { lang, setLang } from '../src/i18n';
import { comparedStyles, finishedSteps, recentBuilds, savedStyles } from '../src/prefs';
import { startRouter } from '../src/router';
import { open, root, startApp } from './pages';
import { observers } from './setup';

const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const $$ = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const button = (text: string) => $$('button, a').find((el) => (el.getAttribute('aria-label') ?? el.textContent)!.trim().startsWith(text))!;
const click = (el: HTMLElement) => act(() => el.click());
const fire = (el: EventTarget, event: Event) => act(() => { el.dispatchEvent(event); });
const pointer = (type: string, pointerType = 'mouse') => Object.assign(new Event(type), { pointerType });
const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeAll(async () => {
  await startApp('de');
  startRouter(hasStyle);
  // Popover kennt jsdom nicht.
  const shown = new WeakSet<Element>();
  const matches = Element.prototype.matches;
  Element.prototype.matches = function (this: Element, selector: string) {
    return selector === ':popover-open' ? shown.has(this) : selector === ':focus-visible' ? this.hasAttribute('data-keyboard') : matches.call(this, selector);
  } as typeof matches;
  HTMLElement.prototype.showPopover = function () { shown.add(this); };
});
beforeEach(() => {
  comparedStyles.value = [];
  savedStyles.value = [];
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Hinweisfenster', () => {
  it('zeigt beim Zeigen auf eine Gemme Clip, Art und Stufe', async () => {
    await open('#totem/Fertigkeiten');
    vi.useFakeTimers();
    const chip = $('.supports .chip, .skills .chip');
    await fire(chip, pointer('pointerenter', 'touch'));
    await wait(300);
    expect(root.querySelector('.tip')).toBeNull();
    await fire(chip, pointer('pointerenter'));
    await wait(300);
    expect($('.tip strong').textContent).toBe(chip.textContent!.trim());
    expect($('.tip small').textContent).toBe('Unterstützungsgemmen');
    // Ein zweites Element übernimmt das offene Fenster.
    const other = $$('.skills .chip')[1];
    await fire(other, pointer('pointerenter'));
    await wait(300);
    expect($('.tip strong').textContent).toBe(other.textContent!.trim());
    await fire(chip, pointer('pointerleave'));
    expect(root.querySelector('.tip')).toBeNull();
  });

  it('zeigt Fertigkeiten mit Clip in beiden Sprachen und schließt mit Escape', async () => {
    await open('#fireballs/Leveln');
    vi.useFakeTimers();
    for (const [code, from] of [['de', 'ab Stufe'], ['en', 'from level']] as const) {
      await act(() => setLang(code));
      await fire($('.step .chip'), pointer('pointerenter'));
      await wait(300);
      expect(root.querySelector('.tip video')).not.toBeNull();
      expect($('.tip').textContent).toContain(from);
      await fire(document, new KeyboardEvent('keydown', { key: 'a' }));
      expect(root.querySelector('.tip')).not.toBeNull();
      await fire(document, new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(root.querySelector('.tip')).toBeNull();
    }
    await act(() => setLang('de'));
  });

  it('zeigt die Werte eines Teils auch bei Tastaturbedienung', async () => {
    await open('#totem/Ausr%C3%BCstung');
    const helmet = $$('.outfit button')[2];
    await fire(helmet, new FocusEvent('focus'));
    expect(root.querySelector('.tip')).toBeNull();
    helmet.dataset.keyboard = '';
    for (const code of ['de', 'en'] as const) {
      await act(() => setLang(code));
      await fire(helmet, new FocusEvent('focus'));
      expect($$('.tip li').length).toBeGreaterThan(1);
      expect($('.tip').textContent).not.toMatch(/Rarity|Seltenheit|Item Level/);
      await fire(helmet, new FocusEvent('blur'));
    }
    await act(() => setLang('de'));
    expect(root.querySelector('.tip')).toBeNull();
  });

  it('hört nach dem Entfernen nicht mehr zu', async () => {
    const box = document.createElement('div');
    const removed = vi.spyOn(document, 'removeEventListener');
    await act(() => render(<TipHost />, box));
    await act(() => render(null, box));
    expect(removed.mock.calls.map(([name]) => name)).toEqual(['keydown', 'click', 'scroll']);
  });

  it('bleibt immer im Bild', () => {
    const at = (left: number, top: number) => ({ left, top, width: 40, height: 40, bottom: top + 40 }) as DOMRect;
    const view = { width: 800, height: 600 };
    expect(placeTip(at(400, 300), 200, 100, view)).toEqual({ left: 320, top: 190 });
    expect(placeTip(at(0, 20), 200, 100, view)).toEqual({ left: 10, top: 70 });
    expect(placeTip(at(780, 300), 200, 400, view)).toEqual({ left: 590, top: 190 });
    expect(placeTip(at(400, 300), 200, 700, view).top).toBe(10);
  });
});

describe('Rahmen der Seite', () => {
  it('wechselt die Sprache', async () => {
    await open('#alle');
    await click(button('EN'));
    expect([lang.value, document.documentElement.lang]).toEqual(['en', 'en']);
    await click(button('DE'));
  });

  it('öffnet die Quellen und schließt per Klick daneben', async () => {
    await open('#alle');
    expect($('.bottom .icon-button').getAttribute('aria-label')).toBe('Quellcode auf GitHub');
    await click($('.bottom button'));
    expect($('dialog h2').textContent).toBe('Quellen und Bewertung');
    await click($('dialog h2'));
    expect($('dialog').hasAttribute('open')).toBe(true);
    await click($('dialog'));
    expect($('dialog').hasAttribute('open')).toBe(false);
  });

  it('kommt mit fehlenden Bildern zurecht', async () => {
    const box = document.createElement('div');
    await act(() => render(<><Art src="weg.webp" eager /><Art /><ExternalLink href="https://example.com" plain>x</ExternalLink></>, box));
    expect(box.querySelector('img')!.getAttribute('loading')).toBe('eager');
    await fire(box.querySelector('img')!, new Event('error'));
    expect(box.querySelectorAll('.art-missing')).toHaveLength(2);
    expect(box.querySelector('a')!.className).toBe('');
  });
});

describe('Katalog', () => {
  const field = () => $<HTMLInputElement>('.catalog input[type=search]');
  const type = (value: string) => act(() => {
    field().value = value;
    field().dispatchEvent(new Event('input', { bubbles: true }));
  });

  it('lädt weitere Karten beim Scrollen nach', async () => {
    await open('#alle/stile/sort=az');
    expect($$('.card')).toHaveLength(60);
    const grow = async (ratio: number) => {
      const end = observers.findLast((o) => [...o.targets].some((el) => el.isConnected && !el.className))!;
      await act(() => end.show([...end.targets][0], ratio));
    };
    await grow(0);
    expect($$('.card')).toHaveLength(60);
    await grow(1);
    expect($$('.card')).toHaveLength(85);
  });

  it('springt mit / in die Suche und zeigt danach wieder den Einstieg', async () => {
    await open('#alle');
    const slash = (init = {}) => new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true, ...init });
    await fire(document.body, slash({ ctrlKey: true }));
    expect(document.activeElement).not.toBe(field());
    await fire(document.body, slash());
    expect(document.activeElement).toBe(field());
    await fire(field(), slash());
    await type('bär');
    await type('bä');
    await type('');
    expect(root.querySelector('.welcome')).toBeNull();
    await act(() => field().blur());
    expect(root.querySelector('.welcome')).not.toBeNull();
  });

  it('sortiert, hält Clips an und erklärt leere Listen', async () => {
    await open('#alle/stile/c=Witch');
    const select = $<HTMLSelectElement>('.catalog select');
    const sort = (value: string) => act(() => {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await sort('az');
    const names = $$('.card h3').map((el) => el.textContent!);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'de')));
    await sort('3');
    expect(location.hash).toContain('sort=3');
    await click(button('Clips anhalten'));
    expect(clipsPaused.value).toBe(true);
    await click(button('Clips abspielen'));
    await open('#alle/stile/x=fav');
    expect(root.textContent).toContain('Noch nichts gemerkt');
    await open('#alle/stile/t=t');
    expect($$('.card').length).toBeGreaterThan(0);
  });

  it('setzt den Filter zurück', async () => {
    await open('#alle/stile/c=Witch');
    await click(button('Filter'));
    await click(button('Zurücksetzen'));
    expect($$('dialog button').at(-1)!.textContent).toBe('85 anzeigen');
  });

  it('spielt Kacheln erst nach kurzem Verweilen ab und blättert mit Pfeilen', async () => {
    await open('#buildflix');
    vi.useFakeTimers();
    const tile = $('.tile');
    await fire(tile, pointer('pointerenter', 'touch'));
    await wait(400);
    expect(tile.querySelector('video')).toBeNull();
    await fire(tile, pointer('pointerenter'));
    await wait(400);
    expect(tile.querySelector('video')).not.toBeNull();
    await fire(tile, pointer('pointerleave'));
    expect(tile.querySelector('video')).toBeNull();

    const list = $('.reel ul');
    const scrollBy = vi.fn();
    Object.defineProperties(list, { clientWidth: { value: 100 }, scrollWidth: { value: 500 }, scrollLeft: { value: 50 }, scrollBy: { value: scrollBy } });
    await fire(list, new Event('scroll'));
    await click($('.reel .back'));
    await click($('.reel .next-page'));
    expect(scrollBy.mock.calls.map(([o]) => o.left)).toEqual([-80, 80]);
  });

  it('übergeht kaputte Einträge bei den zuletzt angesehenen Builds', async () => {
    recentBuilds.value = ['#gibtsnicht', '#totem'];
    for (const [hash, selector] of [['#alle', '.recent a'], ['#buildflix', '.reel:first-of-type .tile a']]) {
      await open(hash);
      expect($$(selector).map((a) => a.getAttribute('href')), hash).toEqual(['#totem']);
    }
  });

  it('vergleicht Builds und räumt wieder auf', async () => {
    await open('#alle/stile/c=Druid');
    const compare = $$('.card-actions button').filter((b) => b.getAttribute('aria-label')!.startsWith('Vergleich'));
    await click(compare[0]);
    expect($('.tray').textContent).toContain('Wähle');
    await click(compare[1]);
    expect(comparedStyles.value).toHaveLength(2);
    await click($('.tray .tag'));
    expect(comparedStyles.value).toHaveLength(1);
    await click(button('Vergleich leeren'));
    expect(comparedStyles.value).toEqual([]);

    await open('#vergleich/totem,lava');
    await click($('main .chip'));
    expect($('dialog').hasAttribute('open')).toBe(true);
    await click(button('Entfernen'));
    expect(location.hash).toBe('#vergleich/lava');
    expect(root.querySelector('.callout')).not.toBeNull();
    await click(button('Entfernen'));
    expect(location.hash).toBe('#alle');
  });
});

describe('Build', () => {
  it('wechselt zu Geschwistern derselben Klasse', async () => {
    for (const [id, title, count] of [['cyclone', 'Duellant · Builds', atlas.styles.filter((s) => s.c === 'Duelist').length], ['totem', 'Druide · Builds', atlas.styles.filter((s) => s.c === 'Druid').length]] as const) {
      await open(`#${id}/Fertigkeiten`);
      await click(button('Build wechseln'));
      expect($('dialog h2').textContent).toBe(title);
      expect($$('dialog .siblings a')).toHaveLength(count);
      expect($('dialog [aria-current]').getAttribute('href')).toBe(`#${id}/Fertigkeiten`);
    }
  });

  it('zeigt Ladefehler und versucht es erneut', async () => {
    const style = { ...atlas.styles[0], id: 'neu' };
    atlas.styles.push(style);
    const real = fetch;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { BuildPage } = await import('../src/build/BuildPage');
    const box = document.createElement('div');
    await act(async () => {
      render(<BuildPage style={style} tab="Leveln" />, box);
    });
    await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
    expect(box.querySelector('.warning')).not.toBeNull();
    vi.stubGlobal('fetch', async () => real('data/builds/totem.json'));
    await act(async () => {
      box.querySelector<HTMLElement>('.warning button')!.click();
    });
    await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
    expect(box.querySelector('.warning')).toBeNull();
    vi.stubGlobal('fetch', real);
    act(() => render(null, box));
    atlas.styles.pop();
  });

  it('spielt den Clip zum gewählten Handgriff', async () => {
    await open('#totem');
    const handles = $$('.how [aria-pressed]');
    await click(handles.at(-1)!);
    expect(handles.at(-1)!.getAttribute('aria-pressed')).toBe('true');
    await click(handles[0]);
    await open(`#${atlas.styles.find((s) => !comboFor(s).length && buildClips(s).length > 1)!.id}`);
    await click($$('.clip-list button')[1]);
    expect($$('.clip-list button')[1].getAttribute('aria-pressed')).toBe('true');
    await open('#totem/Fertigkeiten');
    const clips = $$('.skills .icon-button');
    await click(clips[1]);
    expect(clips[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('hakt Schritte ab', async () => {
    finishedSteps.value = [];
    await open('#totem/Leveln');
    await click($('.road button'));
    expect($$('.road .done, .done')).toHaveLength(1);
    await click($('.road button'));
    expect(finishedSteps.value).toEqual([]);
  });

  it('rechnet mit jeder Fertigkeit und lückenhaften Werten', async () => {
    await open('#totem/Werte');
    await click($$('.skill-picker button').at(-1)!);
    expect($$('.skill-picker button').at(-1)!.getAttribute('aria-pressed')).toBe('true');
    await click($('main .segments button:not([aria-pressed=true])'));

    const skills = [
      { id: 'Maul', main: true, level: 1, stats: { Pinnacle: { CombinedDPS: 5, ManaPerSecondCost: 3 } } },
      { id: 'Furious_Slam', level: 1, stats: { Boss: { ManaPerSecondCost: 3, ManaRegenRecovery: 3 } } },
      { id: 'Rampage', level: 1, stats: { Boss: { SpiritUnreserved: 7 } }, parts: { Boss: [{ label: 'Neu', hit: 3, average: 3, speed: 1, dps: 3 }] } },
    ];
    const box = document.createElement('div');
    const plan = { ...(await loadBuild('totem')).plans[90], skills } as unknown as Plan;
    await act(() => render(<StatsView style={styleById('totem')!} file={{} as BuildFile} plan={plan} />, box));
    expect(box.textContent).toContain('Für die Manabilanz fehlen Werte');
    expect(box.textContent).not.toContain('Weberfalle');
    await click(box.querySelector<HTMLElement>('.skill-picker button:nth-child(2)')!);
    expect(box.querySelector('.stat-groups small.good')).not.toBeNull();
    expect(box.textContent).toContain('Die Regeneration deckt den Bedarf.');
    await click([...box.querySelectorAll<HTMLElement>('.skill-picker button')].at(-1)!);
    expect(box.textContent).toContain('Neu');
    expect(box.textContent).not.toContain('deckt den Bedarf');
  });

  it('kopiert den PoB-Code oder zeigt ihn zum Markieren', async () => {
    await open('#cyclone');
    const writeText = vi.fn(async (_: string) => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await click(button('PoB 2'));
    const copy = async (i: number) => act(async () => { $$('.pob-row button')[i].click(); });
    await copy(0);
    expect(writeText.mock.calls[0][0].length).toBeGreaterThan(100);
    expect($('.pob-row button').textContent).toContain('Kopiert');
    writeText.mockRejectedValueOnce(new Error('verboten'));
    await copy(1);
    expect($<HTMLTextAreaElement>('.code').value.length).toBeGreaterThan(100);
  });

  it('verbindet eigene Lootfilter und erklärt Fehler', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync('tests/fixtures/regular.filter', 'utf8');
    const file = (name: string, body = text, size = 10) => ({ name, size, text: async () => body }) as unknown as File;
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    await open('#totem/Lootfilter');
    const input = $<HTMLInputElement>('input[type=file]');
    const status = () => $('.more [role=status]').textContent;
    const choose = (...files: (File | undefined)[]) => act(async () => {
      for (const one of files) {
        Object.defineProperty(input, 'files', { value: one ? [one] : undefined, configurable: true });
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await new Promise((done) => setTimeout(done, 30));
    });
    await choose(file('mein.filter'));
    expect(status()).toBe('mein.filter · Deine Originaldatei bleibt unverändert.');
    expect($('.more a[download]').getAttribute('href')).toBe('blob:x');
    let read!: (text: string) => void;
    await choose({ name: 'langsam.filter', size: 1, text: () => new Promise<string>((done) => { read = done; }) } as unknown as File);
    expect(status()).toBe('Wird zusammengefügt …');
    read(text);
    await choose(file('erste.filter'), file('zweite.filter'));
    expect(status()).toContain('zweite.filter');
    expect(URL.revokeObjectURL).toHaveBeenCalled();
    await choose(file('schnell.filter', 'Hide\n'), file('zweite.filter'));
    expect(status()).toContain('zweite.filter');
    await choose(file('bild.png'));
    expect(status()).toContain('bis 3 MB');
    await choose(file('gross.filter', text, 9e6));
    expect(status()).toContain('bis 3 MB');
    await choose({ name: 'kaputt.filter', size: 1, text: async () => { throw new Error('x'); } } as unknown as File);
    expect(status()).toContain('nicht gelesen');
    await choose(file('ohne.filter', '#type->endgame->flasks\nShow\nWaystoneTier 1\n"Talismans"\n"Sanguar Oil"\nHide\n'));
    expect(status()).toContain('ohne.filter');
    const real = fetch;
    vi.stubGlobal('fetch', async () => ({ ok: false }));
    await choose(file('mein.filter'));
    expect(status()).toContain('Buildfilter');
    vi.stubGlobal('fetch', real);
    await choose(undefined);
    expect(status()).toBe('');
  });

  it('kommt ohne Tipp und ohne Clip aus', () => {
    expect(tipFor({ id: 'neu' } as Style, {} as BuildFile)).toBe('');
    const cyclone = styleById('cyclone')!;
    const all = buildClips(cyclone).length;
    const { videos } = atlas;
    atlas.videos = {};
    expect(buildClips(cyclone).length).toBeLessThan(all);
    atlas.videos = videos;
  });
});
