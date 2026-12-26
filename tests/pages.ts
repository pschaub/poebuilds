import { render } from 'preact';
import { act } from 'preact/test-utils';
import { h } from 'preact';
import { expect } from 'vitest';
import { App } from '../src/app';
import { closeDialog } from '../src/components/Dialog';
import { atlas, hasStyle, loadBuild, loadCore, loadTree, loadTreeTexts, planLevels } from '../src/data/store';
import { setLang, type Lang } from '../src/i18n';
import { buildHref, parseRoute, route, TABS } from '../src/router';
import type { ClassId } from '../src/data/types';

export const root = document.body.appendChild(document.createElement('div'));

export async function startApp(lang: Lang) {
  await loadCore();
  await Promise.all([...(Object.keys(atlas.classes) as ClassId[]).map(loadTree), loadTreeTexts()]);
  setLang(lang);
  await act(() => render(h(App, {}), root));
}

export async function open(hash: string) {
  await act(async () => {
    closeDialog();
    route.value = parseRoute(hash, hasStyle);
  });
  // Zwischengespeicherte Abrufe lösen sich in wenigen Mikrotasks auf.
  await act(async () => { await new Promise((done) => setTimeout(done)); });
}

const BROKEN = /undefined|NaN|\[object|Infinity|null\b/;
// Wörter, die in keinem englischen Text vorkommen dürfen
const GERMAN = /[äöüß]|\b(?:und|oder|nicht|Stufe|Schaden|Ausrüstung|dein|deine|mit|für|eine|einen|wird|sind|Leben|Punkte|Fertigkeit)\b/i;

export function check(where: string, lang: Lang) {
  const text = root.textContent!.replaceAll('(MIT)', '');
  expect(text.match(BROKEN)?.[0], where).toBeUndefined();
  if (lang === 'en') {
    const match = text.match(GERMAN);
    expect(match && text.slice(Math.max(0, match.index! - 40), match.index! + 40), where).toBeNull();
  }
  for (const el of root.querySelectorAll('button, a')) {
    if (!(el.textContent!.trim() || el.getAttribute('aria-label'))) expect.fail(`${where}: ${el.outerHTML.slice(0, 120)} ohne Namen`);
  }
}

/** Öffnet jeden Build einer Teilmenge in jeder Ansicht und Stufe. */
export async function openAll(lang: Lang, part: number, parts: number) {
  await startApp(lang);
  let pages = 0;
  for (const style of atlas.styles.filter((_, i) => i % parts === part)) {
    const levels = planLevels(await loadBuild(style.id));
    for (const tab of TABS) {
      for (const level of tab === 'Lootfilter' ? [1, 30, 65, 75] : levels) {
        const hash = buildHref(style.id, tab, level);
        await open(hash);
        expect(root.querySelector('.tab-body')!.childElementCount, hash).toBeGreaterThan(0);
        expect(root.querySelector('.warning:not(.piece .warning), .loading'), hash).toBeNull();
        check(`${lang} ${hash}`, lang);
        pages++;
      }
    }
  }
  return pages;
}
