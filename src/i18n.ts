import { signal } from '@preact/signals';
import { readPref, writePref } from './prefs';

export type Lang = 'de' | 'en';
/** Ein Text in beiden Sprachen. */
export type Pair = readonly [de: string, en: string];

const saved = readPref('lang');
/** Ohne eigene Wahl gilt die Sprache des Browsers. */
export const lang = signal<Lang>(saved === 'de' || saved === 'en' ? saved : navigator.language.startsWith('de') ? 'de' : 'en');

export function setLang(next: Lang): void {
  lang.value = next;
  writePref('lang', next);
}

export const isEnglish = () => lang.value === 'en';
export const t = (de: string, en: string) => (isEnglish() ? en : de);
export const pick = (pair: Pair) => pair[isEnglish() ? 1 : 0];

export function num(value: number | undefined, digits = 0): string {
  if (value === undefined || !Number.isFinite(value)) return '–';
  return value.toLocaleString(isEnglish() ? 'en-US' : 'de-DE', { maximumFractionDigits: digits });
}

export const signed = (value: number, digits = 0) => (value > 0 ? '+' : '') + num(value, digits);
export const percent = (value: number | undefined) => num(value) + t(' %', '%');
export const levelText = (level: number | string) => t('Stufe ', 'Level ') + level;
export const compareText = (a: string, b: string) =>
  a.localeCompare(b, lang.value, { sensitivity: 'base', numeric: true });
