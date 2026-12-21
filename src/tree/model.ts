import type { ClassId, Plan, TreeData } from '../data/types';

export type TreeSide = 'main' | 'ascendancy';

export const KIND = { small: 0, notable: 1, keystone: 2, socket: 3, start: 4, mastery: 5, ascendancy: 6 } as const;

/** Dieser Knoten der Blutmagierin kostet keinen Punkt. */
const FREE_NODE = 8415;

export interface TreeModel {
  root: number;
  /** Startknoten und danach jeder vergebene Punkt in Reihenfolge */
  path: Record<TreeSide, number[]>;
  /** Sichtbare Knoten */
  ids: Record<TreeSide, number[]>;
  links: Record<TreeSide, [number, number, number][]>;
}

/** Liefert undefined, wenn der Plan nicht zu den Baumdaten passt. */
export function buildModel(data: TreeData, plan: Plan): TreeModel | undefined {
  const { nodes, edges, requires, variants, ascendancies, base } = data;
  const path = [plan.root, ...(plan.seq ?? [])];
  const inBase = (id: number) => nodes[id] && nodes[id][2] !== KIND.mastery && (!nodes[id][6] || nodes[id][6] === 'U');
  if (data.char !== plan.char || plan.root !== base.root || !path.every(inBase)) return undefined;

  const asc = plan.asc ?? [];
  const tag = plan.ascendancy ?? '';
  if (asc.length && (asc[0] !== ascendancies[tag]?.root || !asc.every((id) => nodes[id]?.[6] === tag))) return undefined;

  // Auf manchen Plätzen liegen mehrere Varianten. Sichtbar ist nur die gewählte.
  const chosen = new Map(Object.entries(plan.variants ?? {}).map(([slot, v]) => [Number(slot), v]));
  for (const id of asc) if (variants[id] && !chosen.has(variants[id][0])) chosen.set(...variants[id]);

  const planned = new Set(path);
  const main: number[] = [];
  const side: number[] = [];
  for (const key of Object.keys(nodes)) {
    const id = Number(key);
    const owner = nodes[id][6];
    if (!owner || (owner === 'U' && (planned.has(id) || requires[id].every((r) => planned.has(r))))) main.push(id);
    else if (asc.length && owner === tag && (!variants[id] || (chosen.get(variants[id][0]) ?? 0) === variants[id][1])) side.push(id);
  }
  const between = (ids: number[]) => {
    const set = new Set(ids);
    return edges.filter(([a, b]) => set.has(a) && set.has(b));
  };
  return {
    root: plan.root,
    path: { main: path, ascendancy: asc },
    ids: { main, ascendancy: side },
    links: { main: between(main), ascendancy: between(side) },
  };
}

/** Vergebene Punkte bei einer Position im Pfad. */
export const pointsAt = (path: number[], position: number) =>
  position - (path.slice(0, position + 1).includes(FREE_NODE) ? 1 : 0);

export function nodeTexts(data: TreeData, plan: Plan, german: { names: Record<string, string>; effects: Record<string, string> } | undefined) {
  const attributes = german
    ? { str: 'Stärke', dex: 'Geschick', int: 'Intelligenz' }
    : { str: 'Strength', dex: 'Dexterity', int: 'Intelligence' };
  const char: ClassId = data.char;
  const word = (field: 'names' | 'effects', id: number, column: 4 | 5) =>
    german?.[field][`${char}:${id}`] ?? german?.[field][id] ?? data.strings[data.nodes[id][column]] ?? '';
  const attribute = (id: number) => plan.attr?.[id] && attributes[plan.attr[id]];
  return {
    title: (id: number) => attribute(id) || word('names', id, 4),
    effect: (id: number) => (attribute(id) ? `+5 ${attribute(id)}` : word('effects', id, 5)),
  };
}
