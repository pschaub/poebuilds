import { signal } from '@preact/signals';

export const TABS = ['Überblick', 'Leveln', 'Fertigkeiten', 'Ausrüstung', 'Passivbaum', 'Werte', 'Lootfilter'] as const;
export type Tab = (typeof TABS)[number];
const PANELS = ['stile', 'klassen'] as const;
export type Panel = (typeof PANELS)[number];

type Route =
  | { page: 'catalog'; panel: Panel; query: string }
  | { page: 'buildflix' }
  | { page: 'compare'; ids: string[] }
  | { page: 'build'; id: string; tab: Tab; level?: number };

const decode = (part: string) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

export function parseRoute(hash: string, isBuild: (id: string) => boolean): Route {
  const [first = '', second = '', third = ''] = hash.replace(/^#/, '').split('/');
  if (first === 'buildflix') return { page: 'buildflix' };
  if (first === 'vergleich') {
    const ids = [...new Set(decode(second).split(','))].filter(isBuild);
    return { page: 'compare', ids };
  }
  if (isBuild(first)) {
    const tab = TABS.find((name) => name === decode(second)) ?? 'Überblick';
    const level = Number(third);
    return { page: 'build', id: first, tab, level: Number.isInteger(level) && level > 0 ? level : undefined };
  }
  const panel = PANELS.find((name) => name === second) ?? 'stile';
  return { page: 'catalog', panel, query: first === 'alle' ? third : '' };
}

export function catalogHref(panel: Panel = 'stile', query = ''): string {
  if (panel === 'stile' && !query) return '#alle';
  return `#alle/${panel}${query ? '/' + query : ''}`;
}

/** Stufe 90 (bzw. das Startgebiet beim Filter) ist Standard und bleibt aus der Adresse weg. */
export function buildHref(id: string, tab: Tab = 'Überblick', level?: number): string {
  if (tab === 'Überblick' && (level ?? 90) === 90) return `#${id}`;
  const standard = tab === 'Lootfilter' ? 1 : 90;
  return `#${id}/${encodeURIComponent(tab)}${level && level !== standard ? '/' + level : ''}`;
}

export const BUILDFLIX = '#buildflix';
export const compareHref = (ids: string[]) => `#vergleich/${ids.join(',')}`;

export const route = signal<Route>({ page: 'catalog', panel: 'stile', query: '' });

let known!: (id: string) => boolean;
let entry = 0;
const positions = new Map<number, number>();

const read = () => {
  route.value = parseRoute(location.hash, known);
};

const remember = () => positions.set(entry, window.scrollY);

/** Startseite, auf der höchstens ein Ziel gewählt ist */
const onlyGoal = (r: Route) => r.page === 'catalog' && r.panel === 'stile' && /^(sort=[0-6])?$/.test(r.query);

function place(previous: Route): void {
  const next = route.value;
  if (previous.page === 'build' && next.page === 'build' && previous.id === next.id) {
    // Beim Wechsel der Ansicht bleibt die Leiste stehen, statt zum Seitenanfang zu springen.
    // Gemessen wird am Rahmen, denn die Leiste selbst klebt beim Scrollen fest.
    const frame = document.querySelector('.build-main');
    const top = frame ? frame.getBoundingClientRect().top + window.scrollY - (document.querySelector('.top')?.clientHeight ?? 64) : 0;
    if (window.scrollY > top) window.scrollTo(0, Math.max(0, top));
  } else if (!(onlyGoal(previous) && onlyGoal(next))) window.scrollTo(0, 0);
}

export function navigate(hash: string): void {
  if (hash === location.hash) return;
  const previous = route.value;
  remember();
  entry = Date.now();
  history.pushState({ entry }, '', hash);
  read();
  place(previous);
}

/** Ändert die Adresse ohne neuen Eintrag im Verlauf, etwa beim Tippen in der Suche. */
export function replace(hash: string): void {
  if (hash === location.hash) return;
  history.replaceState(history.state, '', hash);
  read();
}

export function startRouter(isBuild: (id: string) => boolean): void {
  known = isBuild;
  history.scrollRestoration = 'manual';
  read();
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.('a[href^="#"]');
    if (!link || link.hasAttribute('download')) return;
    event.preventDefault();
    navigate(link.getAttribute('href')!);
  });
  window.addEventListener('popstate', (event) => {
    remember();
    entry = (event.state as { entry?: number } | null)?.entry ?? 0;
    read();
    const y = positions.get(entry) ?? 0;
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
  });
}
