import { clipsFor } from '../clips/library';
import { GOALS, STYLE_TYPES, TOP_PICKS } from '../content/goals';
import { atlas, className, localName, styleName } from '../data/store';
import type { ClassId, Style } from '../data/types';
import { compareText, pick, t, type Pair } from '../i18n';
import type { Panel } from '../router';
import { rating, score } from './ratings';

const FACETS = ['s', 't', 'c', 'a', 'x'] as const;
export type Facet = (typeof FACETS)[number];
type Facets = Partial<Record<Facet, string[]>>;

export interface Filter {
  q: string;
  /** Index in GOALS oder „az“ */
  sort: number | 'az';
  facets: Facets;
}

export const FACET_NAMES: Record<Facet, Pair> = {
  s: ['Deine Ziele', 'Your goals'],
  t: ['Spielweise', 'Playstyle'],
  c: ['Klasse und Aszendenz', 'Class and ascendancy'],
  a: ['Aszendenz', 'Ascendancy'],
  x: ['Extras', 'Extras'],
};

const classIds = () => Object.keys(atlas.classes) as ClassId[];

export function facetOptions(panel: Panel): Partial<Record<Facet, [value: string, label: string][]>> {
  const classes = classIds().map((id): [string, string] => [id, className(id)]);
  const ascendancies = classIds().flatMap((id) => atlas.classes[id].asc.map((a): [string, string] => [a.en, localName(a)]));
  if (panel === 'klassen') return { c: classes, a: ascendancies };
  return {
    s: GOALS.map((goal, i) => [String(i), pick(goal)]),
    // Gruppenhilfe steht schon bei den Zielen.
    t: Object.entries(STYLE_TYPES).filter(([key]) => key !== 'u').map(([key, label]) => [key, pick(label)]),
    c: classes,
    a: ascendancies,
    x: [['fav', t('Gemerkt', 'Saved')], ['video', t('Mit Clip', 'With clip')]],
  };
}

export function parseFilter(panel: Panel, query: string): Filter {
  const params = new URLSearchParams(query);
  const sort = params.get('sort') ?? '0';
  const facets: Facets = {};
  for (const [key, options] of Object.entries(facetOptions(panel)) as [Facet, [string, string][]][]) {
    const valid = new Set(options.map(([value]) => value));
    const values = [...new Set(params.getAll(key))].filter((value) => valid.has(value));
    if (values.length) facets[key] = values;
  }
  return { q: (params.get('q') ?? '').slice(0, 90), sort: sort === 'az' ? 'az' : /^[0-6]$/.test(sort) ? Number(sort) : 0, facets };
}

export function filterQuery({ q, sort, facets }: Filter): string {
  const params = new URLSearchParams();
  if (sort !== 0) params.set('sort', String(sort));
  if (q) params.set('q', q);
  for (const key of FACETS) facets[key]?.forEach((value) => params.append(key, value));
  // Ein Schrägstrich trennt im Hash die Teile der Adresse.
  return params.toString();
}

export function toggleFacet(facets: Facets, key: Facet, value: string): Facets {
  const values = facets[key] ?? [];
  const next = values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
  const { [key]: _, ...rest } = facets;
  return next.length ? { ...rest, [key]: next } : rest;
}

export const facetCount = (facets: Facets) => Object.values(facets).flat().length;

export const fold = (text: string) =>
  text
    .toLocaleLowerCase('de')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const names = (entry: { de: string; en: string }) => `${entry.de} ${entry.en}`;

// Zusätzliche Suchbegriffe, die in den Texten der Builds nicht vorkommen.
function styleKeywords(style: Style): string[] {
  const words: string[] = [];
  if (rating(style, 5) === 3) words.push('tank tanky robust');
  if (rating(style, 5) === 2) words.push('robust');
  if (style.t.includes('u')) words.push('support aurabot gruppe team');
  if (rating(style, 4) === 3) words.push('boss damage schaden dps');
  if (rating(style, 0) === 3) words.push('anfänger einsteiger beginner');
  if (style.g.includes('Cyclone')) words.push('wirbelwind whirlwind spin');
  return words;
}

type Index = Record<Panel, Map<string, string>>;
let index: Index | undefined;

function searchIndex(): Index {
  if (index) return index;
  const { classes, skills, styles, weapons } = atlas;
  const join = (...parts: (string | readonly string[] | undefined)[]) => fold(parts.flat().filter(Boolean).join(' '));
  index = {
    stile: new Map(styles.map((s) => [s.id, join(
      s.n, s.e, s.g.flatMap((id) => skills[id].slice(0, 2) as string[]), names(classes[s.c]), names(classes[s.c].asc[s.a]),
      weapons[s.c], [...s.t].flatMap((key) => [...STYLE_TYPES[key]]), 'PoB2 PoB 2', styleKeywords(s),
    )])),
    klassen: new Map(classIds().map((id) => {
      const c = classes[id];
      return [id, join(names(c), c.desc, c.asc.flatMap((a) => [names(a), ...a.desc]), c.note)];
    })),
  };
  return index;
}

const finder = (panel: Panel, q: string) => {
  const words = fold(q).split(' ').filter(Boolean);
  const texts = searchIndex()[panel];
  return (id: string) => words.every((word) => texts.get(id)!.includes(word));
};

/** Eine Klasse zählt ganz. Sind Aszendenzen dieser Klasse gewählt, zählen nur diese. */
function classMatches({ c, a }: Facets, id: ClassId, ascendancy?: string): boolean {
  if (!c && !a) return true;
  const own = atlas.classes[id].asc.map((x) => x.en).filter((name) => a?.includes(name));
  return own.length ? !ascendancy || own.includes(ascendancy) : !!c?.includes(id);
}

export function findStyles({ q, sort, facets: f }: Filter, saved: string[] = []): Style[] {
  const found = finder('stile', q);
  const list = atlas.styles.filter(
    (s) =>
      found(s.id) &&
      classMatches(f, s.c, atlas.classes[s.c].asc[s.a].en) &&
      (!f.t || f.t.some((type) => s.t.includes(type))) &&
      (!f.s || f.s.every((goal) => rating(s, Number(goal)) >= 2)) &&
      (!f.x || f.x.every((extra) => (extra === 'fav' ? saved.includes(s.id) : clipsFor(s).length > 0))),
  );
  const byName = (a: Style, b: Style) => compareText(styleName(a), styleName(b));
  if (sort === 'az') return list.sort(byName);
  const top = TOP_PICKS[sort].id;
  const wished = (s: Style) => (f.s ?? []).reduce((sum, goal) => sum + rating(s, Number(goal)), 0);
  return list.sort(
    (a, b) =>
      rating(b, sort) - rating(a, sort) ||
      wished(b) - wished(a) ||
      Number(b.id === top) - Number(a.id === top) ||
      score(b, sort) - score(a, sort) ||
      byName(a, b),
  );
}

export function findClasses({ q, facets: f }: Filter): ClassId[] {
  const found = finder('klassen', q);
  return classIds()
    .filter((id) => found(id) && classMatches(f, id))
    .sort((a, b) => compareText(className(a), className(b)));
}

export function countResults(panel: Panel, filter: Filter, saved: string[]): number {
  if (panel === 'klassen') return findClasses(filter).length;
  return findStyles(filter, saved).length;
}
