import type { Pair } from '../i18n';

export type ClassId =
  | 'Witch' | 'Ranger' | 'Duelist' | 'Shadow' | 'Warrior'
  | 'Sorceress' | 'Huntress' | 'Mercenary' | 'Monk' | 'Druid';

export interface Ascendancy {
  de: string;
  en: string;
  desc: Pair;
  url: string;
  durl: string;
}

interface CharClass extends Ascendancy {
  img: string;
  asc: Ascendancy[];
  note?: Pair;
}

export interface Style {
  id: string;
  /** Klasse und Index der Aszendenz */
  c: ClassId;
  a: number;
  /** Bewertung 0–3 je Ziel, in der Reihenfolge von GOALS */
  s: string;
  /** Kürzel aus STYLE_TYPES */
  t: string;
  /** Name, Erklärung, Nachteil */
  n: Pair;
  e: Pair;
  b: Pair;
  /** Passende Fertigkeiten, wichtigste zuerst */
  g: string[];
}

type SkillEntry = [
  de: string, en: string, kind: number, level: number,
  classes: ClassId[], tagsDe: string, tagsEn: string, img: string,
];

export interface Atlas {
  classes: Record<ClassId, CharClass>;
  styles: Style[];
  skills: Record<string, SkillEntry>;
  videos: Record<string, string>;
  weapons: Record<ClassId, Pair>;
}

export interface Item {
  de?: string;
  slug: string;
  img?: string;
}
export type Items = Record<string, Item>;

export type Enemy = 'Normal' | 'Boss' | 'Pinnacle';
export type StatKey =
  | 'CombinedDPS' | 'AverageDamage' | 'TotalDotDPS' | 'Speed' | 'HitChance' | 'CritChance'
  | 'ManaCost' | 'ManaPerSecondCost' | 'ManaRegenRecovery' | 'ManaLeechGainRate' | 'LifeLeechGainRate'
  | 'Life' | 'Mana' | 'Armour' | 'EnergyShield' | 'Evasion' | 'Spirit' | 'SpiritUnreserved' | 'LifeRegenRecovery'
  | 'FireResist' | 'ColdResist' | 'LightningResist' | 'ChaosResist'
  | 'PhysicalMaximumHitTaken' | 'FireMaximumHitTaken' | 'ColdMaximumHitTaken'
  | 'LightningMaximumHitTaken' | 'ChaosMaximumHitTaken'
  | 'Str' | 'Dex' | 'Int' | 'ReqStr' | 'ReqDex' | 'ReqInt' | 'Rage' | 'level';

export type Stats = Partial<Record<StatKey, number>> & {
  hitOnly?: boolean;
  displayHit?: boolean;
  displayDot?: boolean;
  minion?: boolean;
};
type EnemyStats = Partial<Record<Enemy, Stats>>;

export interface PlanSkill {
  id: string;
  level: number;
  quality?: number;
  main?: boolean;
  buff?: boolean;
  supports?: string[];
  /** Fertigkeiten, die in dieser Meta-Gemme stecken */
  inset?: string[];
  stats?: EnemyStats;
  /** Abweichende Werte je Rauschmenge */
  rage?: Record<string, EnemyStats>;
  /** Weitere Treffer der Fertigkeit, Schlüssel „Boss“ oder „Boss@48“ (Rausch) */
  parts?: Record<string, { label: string; hit: number }[]>;
}

export interface Gear {
  slot: string;
  base: string;
  /** Stufe, Stärke, Geschick, Intelligenz */
  req?: [number, number, number, number];
  runes?: string[];
  text: string;
  weapon?: { dps: number; physical: number; rate: number };
  defence?: Record<string, number>;
  delta?: Record<string, number>;
  /** Vergleich ohne Affixe („mods“) oder mit dem unveränderten Grundtyp („plain“) */
  basis?: 'mods' | 'plain';
  /** Ohne die Boni fehlen Anforderungen. Bekannte Lücken stehen darin. */
  short?: Record<string, number>;
}

export interface Plan {
  level: number;
  char: ClassId;
  ascendancy?: string;
  root: number;
  seq?: number[];
  asc?: number[];
  /** Bereits erhaltene Questbelohnungen kosten keine Passivpunkte. */
  quests?: number[];
  attr?: Record<string, 'str' | 'dex' | 'int'>;
  variants?: Record<string, number>;
  xml: string;
  code: string;
  later?: string[];
  skills: PlanSkill[];
  gear: Gear[];
}

export interface BuildFile {
  id: string;
  /** `slots`: Plätze, für die der Tipp `gear` gilt. „Weapon“ meint beide Hände. */
  tips?: { how: Pair; boss: Pair; gear: Pair; slots: string[] };
  /** Beispielfunde je Gebietsstufe: Waffe, Ausrüstung, Vorrat */
  samples: [string, string, string][];
  plans: Record<string, Plan>;
}

/** x, y, Art, Symbol, Name, Wirkung, Aszendenz („U“ = freischaltbar) */
type TreeNode = [number, number, number, number, number, number, string];
type Rect = [number, number, number, number];

export interface TreeData {
  char: ClassId;
  art: string;
  base: { root: number; x: number; y: number; rect: Rect };
  ascendancies: Record<string, { root: number; x: number; y: number; rect: Rect }>;
  requires: Record<string, number[]>;
  /** Auswahlknoten → [Platz, Variante] */
  variants: Record<string, [number, number]>;
  nodes: Record<string, TreeNode>;
  edges: [number, number, number][];
  icons: Rect[];
  /** Ab diesem Index stammen die Symbole aus quest-rewards.webp. */
  questIconStart: number;
  strings: string[];
  frames: Record<string, Rect>;
  attrs: Record<string, number>;
}

export interface TreeTexts {
  names: Record<string, string>;
  effects: Record<string, string>;
}
