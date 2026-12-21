import type { Pair } from '../i18n';

/** Reihenfolge entspricht den Ziffern in `Style.s`. */
export const GOALS: Pair[] = [
  ['Einsteiger', 'Beginners'],
  ['Wenig Tasten', 'Few buttons'],
  ['Günstiger Start', 'Low budget'],
  ['Gegnergruppen', 'Pack clear'],
  ['Boss-Schaden', 'Boss damage'],
  ['Robustheit', 'Survivability'],
  ['Gruppenhilfe', 'Party support'],
];

export const STYLE_TYPES: Record<string, Pair> = {
  m: ['Nahkampf', 'Melee'],
  r: ['Fernkampf', 'Ranged'],
  s: ['Zauber', 'Spells'],
  h: ['Gestaltwandeln', 'Shapeshifting'],
  n: ['Kreaturen', 'Minions'],
  t: ['Totems', 'Totems'],
  x: ['Fallen und Granaten', 'Traps and grenades'],
  a: ['Auslöser', 'Triggers'],
  v: ['Viel Bewegung', 'High mobility'],
  d: ['Schaden über Zeit', 'Damage over time'],
  b: ['Schild oder Parade', 'Shield or parry'],
  u: ['Gruppenhilfe', 'Party support'],
};

export const GEM_KINDS: Pair[] = [
  ['Fertigkeitengemmen', 'Skill gems'],
  ['Wille-Gemmen', 'Spirit gems'],
  ['Unterstützungsgemmen', 'Support gems'],
  ['Weitere Unterstützungen', 'Other supports'],
  ['Gegenstandsfertigkeiten', 'Item skills'],
  ['Weitere Spezialfälle', 'Other special skills'],
];

export const TOP_REASONS: Pair[] = [
  ['Leicht zu lernen', 'Easy to learn'],
  ['Wenige Aktionen', 'Few actions'],
  ['Wenig Ausrüstung nötig', 'Few gear requirements'],
  ['Stark gegen Gruppen', 'Good pack clear'],
  ['Stark gegen einzelne Ziele', 'Strong single-target focus'],
  ['Guter Schutz', 'Good defences'],
  ['Hilft Verbündeten', 'Helps allies'],
];

export const GOOD_REASONS: Pair[] = [
  ['Gut zum Lernen', 'Approachable'],
  ['Überschaubare Kombo', 'Manageable combo'],
  ['Mit normalen Funden spielbar', 'Works with regular drops'],
  ['Solide gegen Gruppen', 'Good in packs'],
  ['Solide gegen Bosse', 'Solid against bosses'],
  ['Mittlerer Schutz', 'Moderate defences'],
  ['Hilft auch Verbündeten', 'Some party utility'],
];

/** Empfehlung je Ziel mit eigener Begründung. */
export const TOP_PICKS: { id: string; why: Pair }[] = [
  { id: 'skeleton-army', why: ['Deine Skelette greifen selbst an. Du kannst erst einmal das Ausweichen lernen.', 'Skeletons attack on their own, giving you room to practise dodging.'] },
  { id: 'cyclone', why: ['Ab Stufe 22 hältst du meist nur Wirbelsturm gedrückt und lenkst.', 'From level 22 you mostly hold Cyclone and steer.'] },
  { id: 'spreading-chaos', why: ['„Verseuchung“ und „Entkräften“ werden mit der Gemmenstufe stärker. Dein Waffenschaden ist zweitrangig.', 'Contagion and Essence Drain scale with gem levels, easing pressure on weapon upgrades.'] },
  { id: 'lightning-arrows', why: ['Mit „Blitzpfeil“ triffst du mehrere Gegner aus sicherer Entfernung.', 'Lightning Arrow can reach several enemies from a safe distance.'] },
  { id: 'poison-daggers', why: ['Gift wirkt weiter, während du den Angriffen eines Bosses ausweichst.', 'Poison keeps working while you dodge a boss’s attacks.'] },
  { id: 'shield-and-armour', why: ['Du kannst viele Treffer mit dem Schild abfangen und Rüstung für den Nahkampf sammeln.', 'Block many hits with a shield and build armour for close combat.'] },
  { id: 'slow-and-party-support', why: ['„Fesseln der Zeit“ bremsen Gegner. Deine Gruppe bekommt mehr Zeit zum Reagieren.', 'Temporal Chains slows enemies, giving your party more time to react.'] },
];
