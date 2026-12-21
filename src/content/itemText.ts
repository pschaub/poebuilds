import type { Gear, Items } from '../data/types';

type Dict = Record<string, string>;

// Nur Anzeigetext. Die englischen PoB-Zeilen bleiben für Berechnungen und Exporte erhalten.
// Hier stehen Glossarlücken.
const fallback: Dict = {
  'Transcendent Life Flask': 'Transzendentes Lebensfläschchen',
  'Transcendent Mana Flask': 'Transzendentes Manafläschchen',
  'Spear Throw': 'Speerwurf',
  'Mana Drain': 'Manaentzug',
  'Parry': 'Parieren',
  'Spirit': 'Wille',
  'Rage': 'Rausch',
  'Glory': 'Ruhm',
  'Life': 'Leben',
  'Armour': 'Rüstung',
  'Energy Shield': 'Energieschild',
  'Evasion Rating': 'Ausweichwert',
  'Dexterity': 'Geschick',
  'Strength': 'Stärke',
  'Intelligence': 'Intelligenz',
  'Accuracy Rating': 'Treffgenauigkeit',
  'Flask': 'Fläschchen',
  'Charm': 'Phiole'
};

function nameDE(name: string, items: Items): string {
  return items[name]?.de ?? fallback[name] ?? name;
}

// # steht jeweils für genau einen unveränderten Zahlenwert der Eingabe.
// „Increased“ und „more“ sind in PoE unterschiedliche Modifikatoren.
const templates: Dict = {
  "+# to Maximum Rage": "+# zu maximalem Rausch",
  "#% increased Armour and Evasion": "#% erhöhte Rüstung und Ausweichen",
  "Allies in your Presence deal #% increased Damage": "Verbündete in Eurer Präsenz verursachen #% erhöhten Schaden",
  "Minions have #% increased maximum Life": "Kreaturen haben #% erhöhtes maximales Leben",
  "+# to Level of all Minion Skills": "+# zur Stufe aller Kreaturen-Fertigkeiten",
  "Allies in your Presence have +#% to all Elemental Resistances": "Verbündete in Eurer Präsenz haben +#% zu allen Elementarwiderständen",
  "#% increased Curse Magnitudes": "#% erhöhte Fluch-Magnituden",
  "+#% to Critical Damage Bonus": "+#% zu Bonus für kritische Treffer",
  "Has # Sockets": "Hat # Fassungen",
  "#% additional Physical Damage Reduction": "#% zusätzliche physische Schadensminderung",
  "Warcries Empower an additional Attack": "Kriegsschreie ermächtigen einen zusätzlichen Angriff",
  "#% increased Accuracy Rating": "#% erhöhte Treffgenauigkeit",
  "#% increased Damage with Bow Skills": "#% erhöhter Schaden mit Bogen-Fertigkeiten",
  "#% increased Critical Hit Chance for Attacks": "#% erhöhte kritische Trefferchance mit Angriffen",
  "Targets can be affected by +# of your Poisons at the same time": "Ziele können von +# Eurer Gifte gleichzeitig betroffen sein",
  "#% increased Critical Hit Chance": "#% erhöhte kritische Trefferchance",
  "#% increased Block chance": "#% erhöhte Blockchance",
  "#% increased Flask Charges gained": "#% erhöhte erhaltene Fläschchenfüllungen",
  "Flasks gain # charges per Second": "Fläschchen erhalten # Füllungen pro Sekunde",
  "#% reduced Flask Charges used": "#% verringerte verbrauchte Fläschchenfüllungen",
  "#% increased Cooldown Recovery Rate for throwing Traps": "#% beschleunigte Abklingzeit-Rate für Fallenwurf",
  "#% reduced Movement Speed Penalty from using Skills while moving": "#% verringerter Malus auf Bewegungsgeschwindigkeit beim Einsatz von Fertigkeiten in Bewegung",
  "+# to Ballista Totem Limit": "+# zu maximalen Ballistentotems",
  "Loads an additional bolt": "Lädt einen zusätzlichen Bolzen",
  "Grenade Skills Fire an additional Projectile": "Granaten-Fertigkeiten feuern ein zusätzliches Projektil",
  'Quality: #': 'Qualität: #',
  'Charm Slots: #': 'Phiolen-Plätze: #',
  'Armour: #': 'Rüstung: #',
  'Energy Shield: #': 'Energieschild: #',
  'Evasion Rating: #': 'Ausweichwert: #',

  '+# to Armour': '+# zu Rüstung',
  '+# to Accuracy Rating': '+# zu Treffgenauigkeit',
  '+# to Dexterity': '+# zu Geschick',
  '+# to Intelligence': '+# zu Intelligenz',
  '+# to Strength': '+# zu Stärke',
  '+# to all Attributes': '+# zu allen Attributen',
  '+# to Spirit': '+# zu Wille',
  '+# to Rage': '+# zu Rausch',
  '+# to Glory': '+# zu Ruhm',
  '+# to maximum Rage': '+# zu maximalem Rausch',
  '+# to maximum Glory': '+# zu maximalem Ruhm',
  '+# to maximum Life': '+# zu maximalem Leben',
  '+# to maximum Mana': '+# zu maximalem Mana',
  '+# to maximum Energy Shield': '+# zu maximalem Energieschild',
  '+# to Level of all Melee Skills': '+# zur Stufe aller Nahkampf-Fertigkeiten',
  '+# to Level of all Spell Skills': '+# zur Stufe aller Zauberfertigkeiten',
  '+# to Level of all Lightning Spell Skills': '+# zur Stufe aller Blitzzauber-Fertigkeiten',
  '+# to Level of all Physical Spell Skills': '+# zur Stufe aller physischen Zauber-Fertigkeiten',
  '+#% to Block chance': '+#% zur Blockchance',
  '+#% to Chaos Resistance': '+#% zu Chaoswiderstand',
  '+#% to Cold Resistance': '+#% zu Kältewiderstand',
  '+#% to Fire Resistance': '+#% zu Feuerwiderstand',
  '+#% to Lightning Resistance': '+#% zu Blitzwiderstand',
  '+#% to all Elemental Resistances': '+#% zu allen Elementarwiderständen',
  '+#% to all Maximum Elemental Resistances': '+#% zu allen maximalen Elementarwiderständen',
  '+#% of Armour also applies to Elemental Damage': '+#% der Rüstung werden auch auf Elementarschaden angewendet',

  '#% increased Armour': '#% erhöhte Rüstung',
  '#% increased Armour and Energy Shield': '#% erhöhte Rüstung und Energieschild',
  '#% increased Armour, Evasion and Energy Shield': '#% erhöhte Rüstung, Ausweichwert und Energieschild',
  '#% increased Energy Shield': '#% erhöhter Energieschild',
  '#% increased Evasion Rating': '#% erhöhter Ausweichwert',
  '#% increased Evasion and Energy Shield': '#% erhöhter Energieschild und Ausweichen',
  '#% increased Spirit': '#% erhöhter Wille',
  '#% increased maximum Energy Shield': '#% erhöhter maximaler Energieschild',
  '#% increased maximum Life': '#% erhöhtes maximales Leben',
  '#% increased maximum Mana': '#% erhöhtes maximales Mana',
  '#% increased Attack Speed': '#% erhöhte Angriffsgeschwindigkeit',
  '#% increased Cast Speed': '#% erhöhte Zaubergeschwindigkeit',
  '#% increased Movement Speed': '#% erhöhte Bewegungsgeschwindigkeit',
  '#% increased Projectile Speed with this Weapon': '#% erhöhte Projektilgeschwindigkeit mit dieser Waffe',
  '#% increased Melee Strike Range with this weapon': '#% erhöhte Nahkampfschlagreichweite mit dieser Waffe',
  '#% increased Critical Hit Chance for Spells': '#% erhöhte kritische Trefferchance von Zaubern',
  '#% increased Physical Damage': '#% erhöhter physischer Schaden',
  '#% increased Lightning Damage': '#% erhöhter Blitzschaden',
  '#% increased Spell Damage': '#% erhöhter Zauberschaden',
  '#% more Spell Damage': '#% mehr Zauberschaden',
  '#% increased Magnitude of Shock you inflict': '#% erhöhte Magnitude von Schock, den Ihr verursacht',
  '#% increased Immobilisation Buildup': '#% erhöhter Immobilisierungsaufbau',
  'Minions deal #% increased Damage': 'Kreaturen verursachen #% erhöhten Schaden',
  'Culling Strike against Unique Enemies': 'Todesstoß gegen einzigartige Gegner',
  'Hits have #% chance to refresh Bleeding Duration': 'Treffer haben #% Chance, die Blutungsdauer zu verlängern',
  'Ready Stance has #% less Movement Speed Penalty': 'Bereitschaftshaltung hat #% weniger Malus auf die Bewegungsgeschwindigkeit',
  'Gain #% of Damage as Extra Lightning Damage': 'Verursacht #% des Schadens als extra Blitzschaden',

  '# Life Regeneration per second': 'Regeneriert # Leben pro Sekunde',
  'Regenerate #% of maximum Life per second': 'Regeneriert #% des maximalen Lebens pro Sekunde',
  '#% increased Mana Regeneration Rate': '#% erhöhte Manaregenerations-Rate',
  'Gain # Life per enemy killed': 'Erhaltet # Leben pro getötetem Gegner',
  'Gain # Rage on Hit': 'Erhaltet # Rausch bei Treffer',
  'Leeches #% of Physical Damage as Life': '#% des physischen Schadens werden als Leben geraubt',
  'Leeches #% of Physical Damage as Mana': '#% des physischen Schadens werden als Mana geraubt',
  '#% of Blood Loss on enemies Leeched as Life on Killing Blow': '#% des Blutverlusts bei Gegnern werden bei tödlichem Schlag als Leben geraubt',
  '#% increased Charges gained': '#% erhöhte erhaltene Füllungen',
  '#% increased Life Recovery from Flasks': '#% erhöhte Lebenswiederherstellung von Fläschchen',
  '#% increased Mana Recovery from Flasks': '#% erhöhte Manawiederherstellung von Fläschchen',
  'Used when you become Frozen': 'Wird benutzt, wenn Ihr eingefroren werdet',
  'Used when you become Shocked': 'Wird benutzt, wenn Ihr geschockt werdet',
  'Used when you start Bleeding': 'Wird benutzt, wenn bei Euch Bluten verursacht wird'
};

const damage: Dict = {
  Cold: 'Kälteschaden', Fire: 'Feuerschaden', Lightning: 'Blitzschaden',
  Physical: 'physischen Schaden', Chaos: 'Chaosschaden'
};

function lineDE(line: string, items: Items): string {
  if (line.startsWith('Bonded: ')) return 'Verbunden: ' + lineDE(line.slice(8), items);
  if (line.startsWith('Rune: ')) return 'Rune: ' + nameDE(line.slice(6), items);
  if (line.startsWith('Sockets: ')) return 'Fassungen: ' + line.slice(9);

  const skill = /^Grants Skill: (?:Level (\d+) )?(.+)$/.exec(line);
  if (skill) {
    const level = skill[1] ? ' (Stufe ' + skill[1] + ')' : '';
    return 'Gewährt Fertigkeit: ' + nameDE(skill[2], items) + level;
  }

  // Beide Schreibweisen kommen vor, darunter auch „Has 2 Charm Slot“.
  const slots = /^Has (\d+) Charm Slots?$/.exec(line);
  if (slots) return 'Hat ' + slots[1] + (slots[1] === '1' ? ' Phiolen-Platz' : ' Phiolen-Plätze');

  const added = /^Adds (\d+(?:[.,]\d+)?) to (\d+(?:[.,]\d+)?) (Cold|Fire|Lightning|Physical|Chaos) [Dd]amage( to Attacks)?$/.exec(line);
  if (added) {
    const [, low, high, type, attacks] = added;
    return (attacks ? 'Fügt Angriffen ' : 'Fügt ') + low + ' bis ' + high + ' ' + damage[type] + ' hinzu';
  }

  const values: string[] = [];
  const key = line.replace(/\d+(?:[.,]\d+)?/g, n => { values.push(n); return '#'; });
  if (Object.hasOwn(templates, key) && !line.includes('#')) {
    let i = 0;
    return templates[key].replace(/#/g, () => values[i++]);
  }
  return line;
}


/** Übersetzt Zeile für Zeile. Einrückung, Leerzeilen und Zeilenenden bleiben gleich. */
export function itemTextDE(raw: string, items: Items): string {
  return raw.replace(/\S[^\r\n]*/g, (row) => {
    const line = row.trimEnd();
    return lineDE(line, items) + row.slice(line.length);
  });
}

/** Eigenschaften eines Teils. Der Kopf mit Seltenheit und erfundenem Namen fällt weg, ebenso Zeilen nur für PoB. */
export function itemLines({ base, text }: Gear, translate?: Items): string[] {
  const lines = text.split('\n');
  const rest = lines.slice(lines.findIndex((line) => line.includes(base)) + 1).filter((line) => !/^(Item Level|Implicits): /.test(line));
  return translate ? rest.map((line) => itemTextDE(line, translate)) : rest;
}
