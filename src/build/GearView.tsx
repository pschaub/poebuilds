import { useEffect, useRef, useState } from 'preact/hooks';
import { ExternalLink, Facts, ItemArt, ItemLink, More, Topic } from '../components/ui';
import { gearTip as pieceTip } from '../components/tips';
import { gearTip } from '../content/guide';
import { itemLines } from '../content/itemText';
import { longStatNames, statNames } from '../content/statNames';
import { itemName, items, itemUrl } from '../data/store';
import type { Gear } from '../data/types';
import { isEnglish, levelText, num, pick, signed, t, type Pair } from '../i18n';
import type { ViewProps } from './parts';

const SLOTS: Record<string, Pair> = {
  'Weapon 1': ['Waffe', 'Weapon'],
  'Weapon 2': ['Nebenhand', 'Off hand'],
  Helmet: ['Helm', 'Helmet'],
  'Body Armour': ['Brust', 'Body armour'],
  Gloves: ['Handschuhe', 'Gloves'],
  Boots: ['Stiefel', 'Boots'],
  Amulet: ['Amulett', 'Amulet'],
  'Ring 1': ['Ring 1', 'Ring 1'],
  'Ring 2': ['Ring 2', 'Ring 2'],
  Belt: ['Gürtel', 'Belt'],
  'Flask 1': ['Leben', 'Life'],
  'Flask 2': ['Mana', 'Mana'],
  'Charm 1': ['Phiole 1', 'Charm 1'],
  'Charm 2': ['Phiole 2', 'Charm 2'],
  'Charm 3': ['Phiole 3', 'Charm 3'],
};
export const slotName = (slot: string) => pick(SLOTS[slot] ?? [slot, slot]);
const slotArea = (slot: string) => slot.toLowerCase().replaceAll(' ', '-');

function requirement({ req }: Gear): string {
  if (!req) return t('Grundtyp', 'Base item');
  const [level, ...attributes] = req;
  const names = [statNames.Str, statNames.Dex, statNames.Int];
  return [levelText(level), ...attributes.flatMap((n, i) => (n ? [`${n} ${pick(names[i])}`] : []))].join(' · ');
}

export function deltaRows(delta: Record<string, number>): [string, string, 'good' | 'bad'][] {
  return Object.entries(delta)
    .filter(([, value]) => Math.abs(value) >= 0.05)
    .map(([key, value]) => [
      pick(longStatNames[key]),
      signed(value, 1) + (key.includes('Resist') ? t(' %', '%') : ''),
      value > 0 ? 'good' : 'bad',
    ]);
}

function Piece({ gear, tip }: { gear: Gear; tip: string }) {
  const { weapon, defence, delta, short, runes } = gear;
  const facts: [string, string][] = weapon
    ? [
        [t('Waffenschaden/s', 'Weapon DPS'), num(weapon.dps, 1)],
        [t('Davon physisch', 'Physical DPS'), num(weapon.physical, 1)],
        [t('Angriffe/s', 'Attacks/s'), num(weapon.rate, 2)],
      ]
    : Object.entries(defence ?? {}).map(([key, value]) => [pick(longStatNames[key]), num(value)]);
  const rows = deltaRows(delta ?? {});
  const gaps = Object.entries(short ?? {}).map(([key, value]) => `${value} ${key === 'Spirit' ? t('Wille', 'Spirit') : pick(statNames[key])}`);
  return (
    <>
      <div class="row">
        <ItemArt name={gear.base} class="item" />
        <div>
          <span class="eyebrow">{slotName(gear.slot)}</span>
          <h2><ExternalLink href={itemUrl(gear.base)}>{itemName(gear.base)}</ExternalLink></h2>
          <small>{requirement(gear)}</small>
        </div>
      </div>
      <p>{tip}</p>
      {facts.length > 0 && <Facts rows={facts} />}
      {runes && <div class="chips">{runes.map((rune, i) => <ItemLink key={rune + i} name={rune} />)}</div>}
      {rows.length > 0 && (
        <Topic title={t('Was bringt das Teil?', 'What does this item add?')}>
          <Facts rows={rows} />
          <p class="note">
            {gear.basis === 'plain'
              ? t('Vergleich mit demselben Grundtyp und gleicher Qualität, ohne Runen und seltene Modifikatoren.', 'Compared with the same base at the same quality, without runes or rare modifiers.')
              : t('Vergleich ohne die zusätzlichen Affixe gegen den Standardboss. Grundtyp, Qualität und Runen bleiben gleich.', 'Compared without explicit modifiers against the standard boss. Base, quality and runes stay the same.')}
          </p>
          {short && (
            <p class="warning">
              {gaps.length
                ? t(`Ohne die Boni fehlen ${gaps.join(' und ')}. Der Vergleich ist dann nur rechnerisch möglich.`, `Without these bonuses, you’d be short by ${gaps.join(' and ')}. This comparison only works on paper.`)
                : t('Ohne die Boni fehlen dir Attribute für den Build.', 'Without these bonuses, you’d be short on attributes.')}
            </p>
          )}
        </Topic>
      )}
      <More title={t('Alle Gegenstandswerte', 'All item stats')}>
        <pre class="item-text">{itemLines(gear, isEnglish() ? undefined : items).join('\n')}</pre>
        {gear.text.includes('Bonded:') && <p class="note">{t('„Verbunden“-Boni benötigen „Weisheit der Maji“ des Schamanen.', 'Bonded bonuses require the Shaman’s Wisdom of the Maji.')}</p>}
      </More>
    </>
  );
}

export function GearView({ style, file, plan }: ViewProps) {
  const [slot, setSlot] = useState('Weapon 1');
  const detail = useRef<HTMLElement>(null);
  const gear = plan.gear.find((g) => g.slot === slot) ?? plan.gear[0];
  const twoHanded = plan.level > 6 && !plan.gear.some((g) => g.slot === 'Weapon 2');

  useEffect(() => setSlot('Weapon 1'), [style.id]);
  const choose = (next: string) => {
    setSlot(next);
    // Auf schmalen Bildschirmen steht die Beschreibung unter der Ausrüstung.
    const box = detail.current;
    if (box && box.getBoundingClientRect().top > window.innerHeight * 0.65) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  return (
    <div class="columns gear-columns">
      <section>
        <div class="outfit">
          {plan.gear.map((g) => (
            <button
              type="button" key={g.slot} style={{ gridArea: slotArea(g.slot) }} aria-pressed={g.slot === gear.slot}
              aria-label={`${slotName(g.slot)} · ${itemName(g.base)}`} onClick={() => choose(g.slot)} {...pieceTip(g)}
            >
              <ItemArt name={g.base} />
              <span>{slotName(g.slot)}</span>
            </button>
          ))}
          {twoHanded && <div class="empty-slot" style={{ gridArea: 'weapon-2' }}>{t('Zweihändig', 'Two-handed')}</div>}
        </div>
        <p class="note">{t('Tippe auf ein Teil. Ähnliche Funde reichen.', 'Select a piece. Similar drops will do.')}</p>
      </section>
      <section class="panel piece" ref={detail} aria-live="polite">
        <Piece key={gear.slot + plan.level} gear={gear} tip={gearTip(style, file, gear, plan.level)} />
      </section>
    </div>
  );
}
