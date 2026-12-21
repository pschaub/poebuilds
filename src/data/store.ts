import { isEnglish, pick } from '../i18n';
import type { Atlas, BuildFile, ClassId, Items, Plan, PlanSkill, Style, TreeData, TreeTexts } from './types';

export let atlas: Atlas;
export let items: Items;
let stylesById = new Map<string, Style>();

const cache = new Map<string, Promise<unknown>>();

/** Lädt jede Datei höchstens einmal. Fehlgeschlagene Abrufe dürfen wiederholt werden. */
function load<T>(path: string): Promise<T> {
  let request = cache.get(path) as Promise<T> | undefined;
  if (!request) {
    request = fetch(path).then((response) => {
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      return response.json() as Promise<T>;
    });
    cache.set(path, request);
    request.catch(() => cache.delete(path));
  }
  return request;
}

export async function loadCore(): Promise<void> {
  [atlas, items] = await Promise.all([load<Atlas>('data/atlas.json'), load<Items>('data/items.json')]);
  stylesById = new Map(atlas.styles.map((style) => [style.id, style]));
}

export const loadBuild = (id: string) => load<BuildFile>(`data/builds/${id}.json`);
export const loadTree = (char: ClassId) => load<TreeData>(`data/trees/${char}.json`);
export const loadTreeTexts = () => load<TreeTexts>('data/trees/de.json');

export const styleById = (id: string) => stylesById.get(id);
export const hasStyle = (id: string) => stylesById.has(id);

const local = (entry: { de: string; en: string }) => (isEnglish() ? entry.en : entry.de);
export const classOf = (style: Style) => atlas.classes[style.c];
export const className = (id: ClassId) => local(atlas.classes[id]);
export const ascendancyName = (style: Style) => local(classOf(style).asc[style.a]);
export const localName = local;
export const styleName = (style: Style) => pick(style.n);

export const classArt = (id: ClassId) => `art/${id}.webp`;
export const styleArt = (style: Pick<Style, 'c' | 'a'>) => `art/${style.c}-${style.a}.webp`;

const poe2db = (slug: string) => `https://poe2db.tw/${isEnglish() ? 'us' : 'de'}/${slug}`;
export const dbUrl = poe2db;

export const skillName = (id: string) => atlas.skills[id]?.[isEnglish() ? 1 : 0] ?? id.replaceAll('_', ' ');
export const skillImage = (id: string) => atlas.skills[id]?.[7];
export const skillVideo = (id: string): string | undefined => atlas.videos[id];

export const itemName = (name: string) => (isEnglish() ? name : items[name]?.de ?? name);
/** Bei Gemmen ist das zugleich die Kennung der Fertigkeit. */
export const itemSlug = (name: string) => items[name]?.slug ?? name.replaceAll(' ', '_');
export const itemUrl = (name: string) => poe2db(itemSlug(name));

export const planLevels = (file: BuildFile) => Object.keys(file.plans).map(Number).sort((a, b) => a - b);
export const mainSkill = (plan: Plan): PlanSkill => plan.skills.find((skill) => skill.main) ?? plan.skills[0];
