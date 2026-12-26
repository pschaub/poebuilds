import { effect, signal } from '@preact/signals';

const PREFIX = 'buildpfade-';

export function readPref(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Ohne Speicherzugriff gilt die Einstellung nur für diesen Besuch.
  }
}

function readList(key: string): string[] {
  try {
    const value: unknown = JSON.parse(readPref(key) ?? '[]');
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function listPref(key: string) {
  const list = signal<string[]>(readList(key));
  effect(() => writePref(key, JSON.stringify(list.value)));
  return list;
}

export const savedStyles = listPref('marked');
export const finishedSteps = listPref('steps');
/** Adressen der zuletzt geöffneten Builds, neueste zuerst. */
export const recentBuilds = listPref('recent');
export const comparedStyles = signal<string[]>([]);
export const COMPARE_LIMIT = 3;

export function toggle(list: { value: string[] }, item: string): void {
  list.value = list.value.includes(item) ? list.value.filter((x) => x !== item) : [...list.value, item];
}
