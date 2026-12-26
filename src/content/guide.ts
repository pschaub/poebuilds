import { clipsFor, type Clip, type YouTubeCut } from '../clips/library';
import { ascendancyName, className, mainSkill, planLevels, skillName, skillVideo } from '../data/store';
import type { BuildFile, Gear, Style } from '../data/types';
import { levelText, pick, t, type Pair } from '../i18n';
import { guides } from './guides';

interface RoadStep {
  title: string;
  text: string;
  skills: string[];
  /** Stufe eines vorhandenen Plans, auf den der Schritt verweist */
  plan?: number;
}

/** Die drei wichtigsten Handgriffe. Fehlt eine Fertigkeit, reicht die Beschriftung. */
export const comboFor = (style: Style): { skill?: string; text: string }[] =>
  (guides[style.id]?.combo ?? []).map(({ skill, text }) => ({ skill, text: pick(text) }));

/** Ausschnitt aus dem Beispielvideo, falls es einen eigenen gibt. */
export const exampleCut = (id: string): YouTubeCut | undefined => {
  const video = guides[id]?.video;
  return video?.cut ? { id: video.id, start: video.start, duration: 15, by: 'YouTube' } : undefined;
};

export function buildClips(style: Style): Clip[] {
  const clips = clipsFor(style);
  const guide = guides[style.id];
  if (!guide?.clips) return clips;
  const list = guide.clips.flatMap((skill): Clip[] => {
    const known = clips.find((clip) => clip.skill === skill);
    const src = skillVideo(skill);
    return known ? [known] : src ? [{ skill, src }] : [];
  });
  const cut = exampleCut(style.id);
  return cut ? [...list, { skill: guide.clips[0], yt: cut, title: guide.video!.title }] : list;
}

export function tipFor(style: Style, file: BuildFile): string {
  const tip = file.tips?.how ?? guides[style.id]?.tip;
  return tip ? pick(tip) : '';
}

const covers = (file: BuildFile, slot: string) => file.tips?.slots.some((s) => slot.startsWith(s)) ?? false;

/** Hinweis zu einer Waffe oder Nebenhand: der eigene Tipp des Builds, sonst einer passend zum Grundtyp. */
function handTip(style: Style, file: BuildFile, base: string): string {
  const offHand = /Buckler|Shield|Focus|Sceptre|Quiver/.test(base);
  if (!file.tips) return pick(guides[style.id].gear);
  if (covers(file, offHand ? 'Weapon 2' : 'Weapon 1')) return pick(file.tips.gear);
  if (/Buckler/.test(base)) return t('Mit dem Faustschild kannst du gegnerische Treffer parieren. Achte auf Ausweichwert und Leben.', 'Use the buckler to parry incoming hits. Look for evasion and life.');
  if (/Focus/.test(base)) return t('Zauberstufen, Energieschild und Zaubertempo auf dem Fokus.', 'Look for extra spell levels, energy shield and cast speed on your focus.');
  if (/Sceptre/.test(base)) return t('Zuerst Wille, dann Boni für Kreaturen und nahe Verbündete.', 'Spirit first, then bonuses for minions and nearby allies.');
  if (/Quiver/.test(base)) return t('Angriffstempo und Schaden für deine Bogenangriffe.', 'Look for attack speed and damage for your bow attacks.');
  if (/Wand/.test(base)) {
    return Object.values(file.plans).some((plan) => plan.gear.some((g) => g.base.endsWith('Sceptre')))
      ? t('Das Zepter ist wichtiger. Am Zauberstab helfen Mana und Zaubertempo.', 'Your sceptre matters more. Mana and cast speed are useful on the wand.')
      : t('Zauberstufen, Zauberschaden und Zaubertempo.', 'Look for extra spell levels, spell damage and cast speed.');
  }
  return t('Hoher Waffenschaden zuerst. Vergleiche danach die Boni für deine Hauptfertigkeit.', 'High weapon damage first. Then compare bonuses for your main skill.');
}

/** Antwort auf „Welche Waffe suche ich?“ */
export function weaponTip(style: Style, file: BuildFile): string {
  if (file.tips && covers(file, 'Weapon 2')) return pick(file.tips.gear);
  const levels = planLevels(file);
  const weaponAt = (level: number) => file.plans[level].gear.find((g) => g.slot === 'Weapon 1');
  const text = handTip(style, file, weaponAt(levels[0])!.base);
  return weaponAt(levels.at(-1)!) ? text : `${text} ${t('Für die Tränke bleibt die Haupthand später leer.', 'Later, leave your main hand empty for the concoctions.')}`;
}

export function roadFor(style: Style, file: BuildFile): RoadStep[] {
  const levels = planLevels(file);
  const guide = guides[style.id];
  if (guide) {
    return guide.road.map((step) => ('skill' in step
      ? { title: `${levelText(step.level)} · ${skillName(step.skill)}`, text: pick(step.text), skills: [step.skill], plan: levels.includes(step.level) ? step.level : undefined }
      : { title: pick(step.title), text: pick(step.text), skills: [], plan: step.plan }));
  }
  const { how, boss, gear } = file.tips!;
  const texts = [
    `${t('Starte als ', 'Start as ')}${className(style.c)}. ${t('Nimm diese Fertigkeit mit deinem ersten passenden Fund.', 'Pick up this skill with your first suitable drop.')}`,
    pick(how),
    `${t('Wähle nach den Prüfungen ', 'After your trials choose ')}${ascendancyName(style)}. ${pick(boss)}`,
    pick(gear),
  ];
  return levels.map((level, i) => {
    const plan = file.plans[level];
    const before = new Set(i ? file.plans[levels[i - 1]].skills.map((s) => s.id) : []);
    return {
      title: `${levelText(level)} · ${skillName(mainSkill(plan).id)}`,
      text: texts[i],
      skills: plan.skills.map((s) => s.id).filter((id) => !before.has(id)),
      plan: level,
    };
  });
}

const FORMS: Record<string, Pair> = { bear: ['Bär', 'Bear'], wolf: ['Wolf', 'Wolf'], wyvern: ['Lindwurm', 'Wyvern'] };

export function gearTip(style: Style, file: BuildFile, { slot, base }: Gear, level: number): string {
  const form = guides[style.id]?.form;
  const caster = form === 'human';
  if (slot === 'Weapon 1' && form) {
    if (caster) return t('Zauberstufen, Zaubertempo und Manaregeneration.', 'Look for extra spell levels, cast speed and mana regeneration.');
    const shape = pick(FORMS[form]);
    return t(
      `Talisman auf ${shape} stellen. Hoher Grundschaden, Angriffstempo und Nahkampfstufen.`,
      `Set your talisman to ${shape}. Look for high base damage, attack speed and extra melee skill levels.`,
    );
  }
  if (slot === 'Weapon 2' && caster) return t('Zauberstufen, Energieschild und Zaubertempo auf dem Fokus.', 'Look for extra spell levels, energy shield and cast speed on your focus.');
  if (slot.startsWith('Weapon')) return handTip(style, file, base);
  if (covers(file, slot)) return pick(file.tips!.gear);
  if (slot.startsWith('Flask')) return t('Regelmäßig durch ein stärkeres Fläschchen ersetzen. Im Modell ist es inaktiv.', 'Replace with stronger flasks regularly. Inactive in this model.');
  if (slot.startsWith('Charm')) {
    const effect = { 'Charm 1': t('Gegen Einfrieren.', 'Protects against freezing.'), 'Charm 2': t('Gegen Blutung.', 'Protects against bleeding.') }[slot] ?? t('Gegen Schock.', 'Protects against shock.');
    return `${effect} ${t('Die vorübergehende Wirkung ist nicht eingerechnet.', 'The calculation leaves out this temporary effect.')}`;
  }
  const spellGear = style.t.includes('s') && !style.t.includes('n');
  if (slot.startsWith('Ring')) {
    if (spellGear) return t('Leben und fehlende Widerstände zuerst. Vergleiche dann Zaubertempo und Manaregeneration.', 'Prioritise life and missing resistances. Then compare cast speed and mana regeneration.');
    return t('Fehlende Widerstände ausgleichen. Dazu Leben und Manaregeneration.', 'Fill gaps in your resistances. Also look for life and mana regeneration.');
  }
  switch (slot) {
    case 'Boots':
      return t('Bewegungstempo zuerst, am Ende 30 %. Dann Leben und fehlende Widerstände.', 'Movement speed first, aiming for 30%. Then life and missing resistances.');
    case 'Gloves':
      return form && !caster
        ? t('Nahkampfstufen und Angriffstempo vor zusätzlichem Trefferschaden.', 'Prioritise extra melee skill levels and attack speed before extra damage per hit.')
        : t('Prüfe zuerst Leben und Widerstände. Vergleiche danach die Boni für deine Hauptfertigkeit.', 'Check life and resistances first, then compare bonuses for your main skill.');
    case 'Amulet':
      if (form === 'bear' && level === 90) return t('Achte auf Wille. Reicht er nicht, entferne zuerst „Vitalität I“, dann „Präzision II“.', 'Look for Spirit. If you’re short, remove Vitality I first, then Precision II.');
      if (spellGear) return t('Prüfe zuerst Wille und Attribute. Vergleiche dann Zauberstufen, Zauberschaden und Zaubertempo.', 'Check Spirit and attributes first. Then compare spell levels, spell damage and cast speed.');
      return t('Fertigkeitsstufen und Wille sind stark. Gleiche fehlende Attribute und Widerstände aus.', 'Skill levels and Spirit are strong. Fill missing attributes and resistances.');
    case 'Belt':
      return t('Leben, fehlende Widerstände und Plätze für Phiolen.', 'Look for life, missing resistances and charm slots.');
    case 'Body Armour':
      return caster
        ? t('Viel Energieschild. Danach Leben und Widerstände.', 'Aim for high energy shield first, then life and resistances.')
        : t('Der größte Einzelposten deiner Verteidigung. Hoher Grundwert, dann Leben und Widerstände.', 'Your biggest single source of defence. High base values first, then life and resistances.');
    default:
      return t('Mehr Leben und fehlende Widerstände zuerst. Der genaue Grundtyp ist austauschbar.', 'Prioritize life and missing resistances. The exact base is optional.');
  }
}

export function lootTips(style: Style, file: BuildFile, stage: number): [string, string, string] {
  const loot = guides[style.id]?.loot;
  const supply = file.samples[stage][2];
  const supplyTip = supply.endsWith('Charm')
    ? t('Hilft gegen Einfrieren.', 'Helps prevent freezing.')
    : supply.includes('Mind')
      ? t('Rune für eine passende freie Fassung, in Angriffswaffen für Manaraub.', 'Rune for a suitable open socket. Adds mana leech in attack weapons.')
      : supply.includes('Rune')
        ? t('Rune für eine passende freie Fassung aufheben.', 'Save this rune for a suitable open socket.')
        : t('Für später aufheben.', 'Save for later.');
  return [
    loot ? pick(loot[stage]) : handTip(style, file, file.samples[stage][0]),
    t('Leben und fehlende Widerstände prüfen.', 'Look for life and missing resistances.'),
    supplyTip,
  ];
}
