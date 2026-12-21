import { useState } from 'preact/hooks';
import { Facts, Topic, Segments, SkillArt, Tiles } from '../components/ui';
import { partNames } from '../content/skillNotes';
import { statNames } from '../content/statNames';
import { POB_VERSION } from '../content/version';
import { mainSkill, skillName } from '../data/store';
import type { Enemy, StatKey, Stats } from '../data/types';
import { num, percent, pick, signed, t } from '../i18n';
import type { ViewProps } from './parts';
import {
  BASE_RAGE, damageLabel, damageValue, defaultSkill, enemiesOf, enemyName, measurable, partsFor, skillNote, statsFor, usualEnemy,
} from './values';

const DECIMALS: Partial<Record<StatKey, number>> = {
  Speed: 2, CritChance: 1, ManaCost: 1, ManaLeechGainRate: 1, LifeLeechGainRate: 1, LifeRegenRecovery: 1, ManaRegenRecovery: 1,
};
const show = (v: Stats, key: StatKey) =>
  /Chance$|Resist$/.test(key) ? (key === 'CritChance' ? num(v[key], 1) + t(' %', '%') : percent(v[key])) : num(v[key], DECIMALS[key] ?? 0);

const Rows = ({ v, keys }: { v: Stats; keys: StatKey[] }) => (
  <Facts rows={keys.filter((key) => v[key] !== undefined).map((key) => [pick(statNames[key]), show(v, key)])} />
);

const RESIST_PENALTY: Record<number, number> = { 1: 0, 6: 0, 22: -10, 30: -20, 31: -20, 41: -20, 60: -40, 90: -60 };

export function StatsView({ style, plan }: ViewProps) {
  const skills = measurable(plan);
  const [chosen, setChosen] = useState<string>();
  const [wanted, setWanted] = useState<Enemy>('Boss');
  const [rage, setRage] = useState(BASE_RAGE);

  const skill = skills.find((s) => s.id === chosen) ?? defaultSkill(plan);
  const enemies = enemiesOf(skill);
  const enemy = enemies.includes(wanted) ? wanted : usualEnemy(skill);
  const v = statsFor(skill, enemy, rage)!;
  // Verteidigung und Ressourcen gelten für die Hauptfertigkeit, etwa in Bärenform.
  const main = mainSkill(plan);
  const self = statsFor(main, enemy, rage) ?? v;
  const parts = partsFor(skill, enemy, rage);
  const damage = damageValue(v);
  const cost = v.ManaPerSecondCost ?? 0;
  const balance = (v.ManaRegenRecovery ?? 0) - cost;

  return (
    <>
      <div class="skill-picker" role="group" aria-label={t('Fertigkeit wählen', 'Choose a skill')}>
        {skills.map((s) => (
          <button type="button" key={s.id} aria-pressed={s === skill} onClick={() => setChosen(s.id)}>
            <SkillArt id={s.id} />
            {skillName(s.id)}
          </button>
        ))}
      </div>
      <div class="controls">
        {enemies.length > 1 && <Segments label={t('Gegner', 'Enemy')} options={enemies.map((e) => [e, enemyName(e)] as const)} value={enemy} onChange={setWanted} />}
        {plan.skills.some((s) => s.rage) && (
          <Segments label={t('Rausch', 'Rage')} showLabel options={[0, BASE_RAGE, 48].map((n) => [n, String(n)] as const)} value={rage} onChange={setRage} />
        )}
        {enemies.length === 1 && <span class="note">{enemyName(enemy)}</span>}
      </div>
      <div aria-live="polite">
        <Tiles
          cells={[
            damage ? [damageLabel(v), num(damage, damage < 1000 ? 1 : 0)] : [t('Wille frei', 'Free Spirit'), num(v.SpiritUnreserved)],
            ...(v.TotalDotDPS && !v.displayDot ? [[pick(statNames.TotalDotDPS), num(v.TotalDotDPS)] as [string, string]] : []),
            ...(v.AverageDamage && !v.hitOnly && !v.displayHit ? [[pick(statNames.AverageDamage), num(v.AverageDamage)] as [string, string]] : []),
            [t('Leben', 'Life'), num(self.Life)],
            [t('Max. phys. Treffer', 'Max physical hit'), num(self.PhysicalMaximumHitTaken)],
          ]}
        />
        {parts.length > 0 && (
          <div class="parts">
            {parts.map((part) => (
              <span key={part.label}>
                <b>{num(part.hit)}</b> Ø {pick(partNames[part.label] ?? [part.label, part.label])}
              </span>
            ))}
          </div>
        )}
        <p class="callout">
          <strong>{skillName(skill.id)}</strong> {skillNote(skill, v)}
          {(style.id === 'spectres' || style.id === 'beast-companion') && t(' Das gefangene Ziel wählst du im Spiel. Seine Werte sind offen.', ' You select the captured target in game. Its stats are unknown.')}
        </p>
        <div class="stat-groups">
          <Topic title={<>{t('Angriff und Mana', 'Offence and mana')} <small class={balance < 0 ? 'bad' : 'good'}>{signed(balance, 1)} Mana/s</small></>}>
            <Rows v={v} keys={['HitChance', 'CritChance', 'Speed', 'ManaCost', 'ManaLeechGainRate', 'LifeLeechGainRate']} />
            <p class="note">
              {t('Mana pro Sekunde:', 'Mana per second:')} {num(v.ManaRegenRecovery, 1)} {t('Regeneration', 'recovery')} − {num(cost, 1)} {t('Verbrauch', 'cost')}, {t('ohne Fläschchen oder Manaraub.', 'excluding flasks and leech.')}{' '}
              {balance < 0 ? t('Plane kurze Angriffe mit Pausen ein.', 'Use short bursts with breaks.') : t('Die Regeneration deckt den Bedarf.', 'Regeneration covers this skill.')}
            </p>
          </Topic>
          <Topic title={t('Verteidigung und Widerstände', 'Defences and resistances')}>
            <div class="stat-grid">
              <Rows v={self} keys={['Armour', 'Evasion', 'EnergyShield', 'LifeRegenRecovery', 'Mana']} />
              <Rows v={self} keys={['FireResist', 'ColdResist', 'LightningResist', 'ChaosResist']} />
            </div>
          </Topic>
          <Topic title={t('Größter überlebbarer Treffer', 'Biggest hit you survive')}>
            <Rows v={self} keys={['PhysicalMaximumHitTaken', 'FireMaximumHitTaken', 'ColdMaximumHitTaken', 'LightningMaximumHitTaken', 'ChaosMaximumHitTaken']} />
          </Topic>
          <Topic title={t('Attribute und Wille', 'Attributes and Spirit')}>
            <Facts
              rows={[
                ...(['Str', 'Dex', 'Int'] as const).map((key): [string, string] => [`${pick(statNames[key])} · ${t('vorhanden / benötigt', 'current / required')}`, `${num(self[key])} / ${num(self[`Req${key}`] ?? 0)}`]),
                [`${t('Wille', 'Spirit')} · ${t('frei / gesamt', 'free / total')}`, `${num(self.SpiritUnreserved)} / ${num(self.Spirit)}`],
              ]}
            />
          </Topic>
        <Topic title={t('Annahmen und Grenzen', 'Assumptions and limits')}>
          <p>
            {t(`PoB2 ${POB_VERSION} mit Beispielausrüstung und ohne aktive Fläschchen. Abzug für Elementarwiderstände auf dieser Stufe: `, `PoB2 ${POB_VERSION} with sample gear and no active flasks. Elemental resistance penalty at this level: `)}
            {percent(RESIST_PENALTY[plan.level])}.{' '}
            {t('Weglaufen, Zielen, Pausen und deine eigenen Funde ändern die Praxiswerte. Der größte überlebbare Treffer gilt bei vollem Leben und Energieschild.', 'Movement, aiming, breaks and your actual items change results. The biggest hit assumes full life and energy shield.')}
          </p>
          <p>{t('Weitere Angriffe, Auslöser und Gefährten sind nicht eingerechnet.', 'Other attacks, triggers and companions are not included.')}</p>
        </Topic>
        </div>
      </div>
    </>
  );
}
