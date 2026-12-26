import { skillNotes } from '../content/skillNotes';
import type { Enemy, Plan, PlanSkill, Stats } from '../data/types';
import { num, pick, t } from '../i18n';

const ENEMIES: Enemy[] = ['Normal', 'Boss', 'Pinnacle'];
export const enemyName = (enemy: Enemy) =>
  ({ Normal: t('Normaler Gegner', 'Normal enemy'), Boss: t('Boss', 'Boss'), Pinnacle: t('Spitzenboss', 'Pinnacle boss') })[enemy];

export function damageLabel(v: Stats): string {
  if (v.minion) return t('Schaden/s je Kreatur', 'DPS per minion');
  if (v.displayDot) return t('Schaden über Zeit/s', 'Damage over time/s');
  if (v.hitOnly || v.displayHit) return t('Ø Treffer', 'Avg. hit');
  return t('Schaden/s', 'DPS');
}

export function damageValue(v: Stats): number {
  if (v.displayDot) return v.TotalDotDPS ?? 0;
  return (v.hitOnly || v.displayHit ? v.AverageDamage : v.CombinedDPS) ?? 0;
}

export const measurable = (plan: Plan) => plan.skills.filter((skill) => !skill.buff && skill.stats);

/** Bei „Dunkles Abbild“ rechnet PoB2 nur den auslösenden Zauber. */
export function defaultSkill(plan: Plan): PlanSkill {
  const skills = measurable(plan);
  const main = skills.find((skill) => skill.main) ?? skills[0];
  return main.id === 'Dark_Effigy' ? skills.find((s) => s.id === 'Essence_Drain') ?? main : main;
}

export const enemiesOf = (skill: PlanSkill) => ENEMIES.filter((enemy) => skill.stats?.[enemy]);
export const usualEnemy = (skill: PlanSkill): Enemy => (skill.stats?.Boss ? 'Boss' : enemiesOf(skill)[0]);

/** Rauschstufe, mit der die Grundwerte berechnet sind. */
export const BASE_RAGE = 34;

export function statsFor(skill: PlanSkill, enemy: Enemy, rage = BASE_RAGE): Stats | undefined {
  return (rage === BASE_RAGE ? undefined : skill.rage?.[rage]?.[enemy]) ?? skill.stats?.[enemy];
}

export const partsFor = (skill: PlanSkill, enemy: Enemy, rage = BASE_RAGE) =>
  skill.parts?.[skill.rage?.[rage] && rage !== BASE_RAGE ? `${enemy}@${rage}` : enemy] ?? [];

export function strongestDefence(v: Stats): [string, string] {
  const all: [string, number][] = [
    [t('Rüstung', 'Armour'), v.Armour ?? 0],
    [t('Energieschild', 'Energy shield'), v.EnergyShield ?? 0],
    [t('Ausweichwert', 'Evasion'), v.Evasion ?? 0],
  ];
  const [label, value] = all.sort((a, b) => b[1] - a[1])[0];
  return [label, num(value)];
}

export function overviewTiles(plan: Plan): [string, string][] {
  const skill = defaultSkill(plan);
  const v = skill.stats![usualEnemy(skill)]!;
  const damage = damageValue(v);
  return [
    damage ? [damageLabel(v), num(damage, damage < 1000 ? 1 : 0)] : [t('Wille frei', 'Free Spirit'), num(v.SpiritUnreserved)],
    [t('Leben', 'Life'), num(v.Life)],
    strongestDefence(v),
    ['Mana', num(v.Mana)],
  ];
}

export function skillNote(skill: PlanSkill, v: Stats): string {
  const own = skillNotes[skill.id];
  if (own) return pick(own);
  if (!damageValue(v)) return t('Für diesen Teil der Fertigkeit liefert PoB keinen direkten Schaden. Wähle eine andere Fertigkeit für ihre Werte.', 'PoB reports no direct damage for this component. Select another skill to see its stats.');
  if (v.minion) return t('Wert für eine einzelne Kreatur.', 'Value per minion.');
  if (v.displayDot) return t('Schaden pro Sekunde während der Wirkung.', 'Damage per second while active.');
  if (v.hitOnly || v.displayHit) return t('PoB zeigt hier einen einzelnen Treffer.', 'PoB shows a single hit here.');
  return t('Schaden pro Sekunde bei durchgehender Anwendung.', 'Damage per second during continuous use.');
}
