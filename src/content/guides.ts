import type { Pair } from '../i18n';

export interface Guide {
  tip: Pair;
  /** Worauf es bei der Waffe ankommt */
  gear: Pair;
  combo: { skill?: string; text: Pair }[];
  /** Entweder eine Fertigkeit ab einer Stufe oder ein Schritt mit eigenem Titel */
  road: ({ level: number; skill: string; text: Pair } | { title: Pair; text: Pair; plan?: number })[];
  form?: 'bear' | 'wolf' | 'wyvern' | 'human';
  ascendancy?: Pair;
  /** Hinweis zur Waffe je Gebietsstufe */
  loot?: Pair[];
  /** Fertigkeiten, deren Clips in dieser Reihenfolge laufen */
  clips?: string[];
  video?: { title: Pair; id: string; start: number; cut: boolean };
  faq?: { q: Pair; a: Pair }[];
  links?: { label: Pair; url: string | Pair }[];
}

const bearGear: Pair = ['Talisman mit hohem Angriffsschaden, dann Leben, Rüstung und Widerstände.', 'Start with a talisman that deals high attack damage. Then look for life, armour and resistances.'];
const majiBear: Pair = ['„Weisheit der Maji“ schaltet die „Verbunden“-Boni deiner Runen frei.', 'Wisdom of the Maji unlocks the Bonded bonuses on your runes.'];
const shapeGear: Pair = ['Ersetze deinen Talisman regelmäßig. Achte auf Angriffsschaden, Leben und Widerstände.', 'Upgrade your talisman regularly. Look for attack damage, life and resistances.'];
const majiOther: Pair = ['Nimm „Weisheit der Maji“ für Runenboni, danach „Reaktiver Wuchs“ für deine Verteidigung.', 'Take Wisdom of the Maji for rune bonuses, then Reactive Growth for defence.'];
const casterGear: Pair = ['Trage Zauberstab und Fokus. Suche Zauberstufen, Manaregeneration, Energieschild und Widerstände.', 'Use a wand and a focus. Look for extra spell levels, mana regeneration, energy shield and resistances.'];

/** Ausführliche Hinweise. Alle anderen Builds bringen kurze Tipps in ihren Daten mit. */
export const guides: Record<string, Guide> = {
  totem: {
    form: 'bear',
    tip: ['Ab Stufe 6 mit einem Totem starten. Jeder Totemschlag kostet Mana.', 'Start with one totem at level 6. Each time it slams, you spend mana.'],
    gear: bearGear,
    ascendancy: majiBear,
    combo: [
      { skill: 'Maul', text: ['Rausch sammeln', 'Build up Rage'] },
      { skill: 'Furious_Slam', text: ['Mit 10 Rausch zuschlagen', 'Slam at 10 Rage'] },
      { skill: 'Shockwave_Totem', text: ['Als Bär Totem setzen', 'Place a totem in bear form'] },
    ],
    road: [
      { level: 1, skill: 'Maul', text: ['Bären-Talisman anlegen. Mit „Prankenschlag“ Rausch sammeln.', 'Equip a talisman set to Bear. Use Maul to build up Rage.'] },
      { level: 1, skill: 'Furious_Slam', text: ['Bei 10 Rausch zuschlagen, um zerklüfteten Boden zu erzeugen.', 'At 10 Rage, slam to create Jagged Ground.'] },
      { level: 6, skill: 'Shockwave_Totem', text: ['Mit einer Fertigkeitengemme der Stufe 3 freischalten. Als Bär direkt auf den zerklüfteten Boden setzen.', 'Unlock it with a level 3 Uncut Skill Gem. In bear form, place the totem directly on the Jagged Ground.'] },
      { level: 22, skill: 'Ferocious_Roar', text: ['Nahe bei Gegnern brüllen, um wieder Rausch zu bekommen.', 'Roar near enemies to get Rage back.'] },
      { level: 41, skill: 'Rampage', text: ['Durch Gegnergruppen hindurchrennen.', 'Charge through packs of enemies.'] },
    ],
    loot: [
      ['Stell den Talisman auf Bär.', 'Set your talisman to Bear.'],
      ['Physischer Schaden und Manaraub helfen beim Totemspiel.', 'Physical damage and mana leech help when using totems.'],
      ['Achte auf Manaraub und Nahkampfstufen.', 'Look for mana leech and extra melee skill levels.'],
      ['Vergleiche Nahkampfstufen, Schaden und Angriffstempo.', 'Compare melee skill levels, damage and attack speed.'],
    ],
    links: [
      { label: ['P4wnyhof · Anleitung', 'P4wnyhof · guide'], url: 'https://mobalytics.gg/poe-2/builds/p4wnyhof-totem-druid' },
    ],
  },
  lava: {
    form: 'bear',
    tip: ['Lege ab Stufe 14 Lavarisse unter den Boss. Zieht er weiter, lege neue Risse in Reichweite des Totems.', 'From level 14, lay molten fissures under the boss. If it moves, create fresh fissures within reach of your totem.'],
    gear: bearGear,
    ascendancy: ['„Nicht benanntes Kernholz“ gibt dir ein weiteres Totem und senkt die Manakosten.', 'Take Unnamed Heartwood for an extra totem and lower mana costs.'],
    combo: [
      { skill: 'Maul', text: ['Rausch aufbauen', 'Build up Rage'] },
      { skill: 'Fury_of_the_Mountain', text: ['Lavarisse ziehen', 'Create lava fissures'] },
      { skill: 'Shockwave_Totem', text: ['Als Bär Totem setzen', 'Place a totem in bear form'] },
    ],
    road: [
      { level: 1, skill: 'Maul', text: ['Bären-Talisman anlegen und Rausch sammeln.', 'Equip a talisman set to Bear and build up Rage.'] },
      { level: 1, skill: 'Furious_Slam', text: ['Mit 10 Rausch zuschlagen, um zerklüfteten Boden zu erzeugen.', 'At 10 Rage, slam to create Jagged Ground.'] },
      { level: 6, skill: 'Shockwave_Totem', text: ['Als Bär im Waffenset mit dem Talisman auf den zerklüfteten Boden setzen.', 'Use the weapon set with your talisman. Stay in bear form and place the totem on the Jagged Ground.'] },
      { level: 14, skill: 'Fury_of_the_Mountain', text: ['Lass die Risse vor dir überlappen. Trifft dein Totem einen Riss, breitet sich das Nachbeben auf alle Risse aus, die ihn kreuzen.', 'Overlap the fissures in front of you. When your totem slams one, the aftershock spreads to intersecting fissures.'] },
    ],
    loot: [
      ['Früh sind Talismane mit Feuerschaden interessant.', 'Look for talismans with fire damage early on.'],
      ['Vergleiche Feuerschaden und Angriffstempo.', 'Compare fire damage and attack speed.'],
      ['Auch Glutrinden-Talismane prüfen.', 'Check Cinderbark Talismans too.'],
      ['Für die Lavarisse zählen Schaden und Angriffstempo.', 'Damage and attack speed matter for your lava fissures.'],
    ],
    links: [
      { label: ['P4wnyhof · Anleitung', 'P4wnyhof · guide'], url: 'https://mobalytics.gg/poe-2/builds/p4wnyhof-totem-druid' },
    ],
  },
  baer: {
    form: 'bear',
    tip: ['Sammle auch bei vollem Rausch weiter. Mit 50 Ruhm startet „Wandelnde Katastrophe“.', 'Keep generating Rage even when it’s full. At 50 Glory, you can use Walking Calamity.'],
    gear: bearGear,
    ascendancy: majiBear,
    combo: [
      { skill: 'Maul', text: ['Rausch sammeln', 'Build up Rage'] },
      { skill: 'Rampage', text: ['Durch Gegner rennen', 'Charge through enemies'] },
      { skill: 'Walking_Calamity', text: ['Meteore rufen', 'Call down meteors'] },
    ],
    road: [
      { level: 1, skill: 'Maul', text: ['Bären-Talisman anlegen und kostenlos angreifen.', 'Equip a talisman set to Bear and attack without spending mana.'] },
      { level: 1, skill: 'Furious_Slam', text: ['Gegen Gruppen mit 10 Rausch zuschlagen.', 'Against groups, slam when you have 10 Rage.'] },
      { level: 22, skill: 'Ferocious_Roar', text: ['Nahe bei Gegnern Rausch aufbauen.', 'Build up Rage close to enemies.'] },
      { level: 41, skill: 'Rampage', text: ['Damit läufst du durch die Karten.', 'Use it to charge through maps.'] },
      { level: 52, skill: 'Walking_Calamity', text: ['Bei vollem Rausch 50 Ruhm ansammeln und Meteore rufen.', 'Once your Rage is full, build up 50 Glory and call down meteors.'] },
    ],
    loot: [
      ['Ersetze deine Waffe regelmäßig.', 'Upgrade your weapon regularly.'],
      ['Achte auch auf Talismane mit mehr maximalem Rausch.', 'Also look for talismans that raise your maximum Rage.'],
      ['Such eine schnelle Waffe mit hohem Schaden.', 'Look for a fast weapon with high damage.'],
      ['Auch Maji-Talismane für mehr maximalen Rausch prüfen.', 'Check Maji Talismans for extra maximum Rage too.'],
    ],
  },
  wolf: {
    form: 'wolf',
    tip: ['Erledige markierte Gegner, um Wölfe zu rufen. „Zerfetzen“ spart Mana.', 'Kill marked enemies to summon wolves. Use Shred to save mana.'],
    gear: shapeGear,
    ascendancy: majiOther,
    combo: [
      { skill: 'Pounce', text: ['Anspringen und markieren', 'Pounce and mark'] },
      { skill: 'Lunar_Assault', text: ['Einfrieren', 'Freeze enemies'] },
      { skill: 'Cross_Slash', text: ['Splitter sprengen', 'Detonate ice shards'] },
    ],
    road: [
      { level: 1, skill: 'Shred', text: ['Wolf am Talisman auswählen. Auf eingefrorene Gegner schlagen.', 'Select Wolf on your talisman. Strike frozen enemies.'] },
      { level: 1, skill: 'Lunar_Assault', text: ['Gegner mit Eisbögen einfrieren.', 'Freeze enemies with arcs of ice.'] },
      { level: 6, skill: 'Pounce', text: ['Mit dem Sprung markieren. Stirbt der markierte Gegner, kommt Verstärkung.', 'Leap onto an enemy to mark it. When it dies, wolves come to help.'] },
      { level: 22, skill: 'Cross_Slash', text: ['Beide Spuren kreuzen, um das Mal auszulösen und Splitter zu sprengen.', 'Cross both trails on the enemy to trigger the mark and make the ice shards explode.'] },
      { level: 52, skill: 'Lunar_Blessing', text: ['Mehr Kälteschaden für dich und dein Rudel.', 'Boost cold damage for you and your pack.'] },
    ],
    loot: [
      ['Stell den Talisman auf Wolf.', 'Set your talisman to Wolf.'],
      ['Schaden und Tempo für deine Klauen prüfen.', 'Check the damage and attack speed of your claw attacks.'],
      ['Achte auf physischen Schaden und zusätzlichen Kälteschaden.', 'Look for physical damage and added cold damage.'],
      ['Ein Fangzahn-Talisman kann auch deine Wölfe stärken.', 'A Fang Talisman can also strengthen your wolves.'],
    ],
  },
  wyvern: {
    form: 'wyvern',
    tip: ['„Verschlingen“ gibt es ab Stufe 14. Ohne Leichen helfen die normalen Angriffe von „Reißen“.', 'Use Devour from level 14. If there are no corpses, use Rend’s normal attacks.'],
    gear: shapeGear,
    ascendancy: majiOther,
    combo: [
      { skill: 'Devour', text: ['Ladung holen', 'Gain a Power Charge'] },
      { skill: 'Rend', text: ['Blitzhiebe verteilen', 'Strike with lightning'] },
      { skill: 'Flame_Breath', text: ['Feuer speien', 'Breathe fire'] },
    ],
    road: [
      { level: 1, skill: 'Rend', text: ['Lindwurm am Talisman auswählen. Mit kostenlosen Klauenhieben starten.', 'Select Wyvern. Start with claw attacks that cost no mana.'] },
      { level: 6, skill: 'Rolling_Magma', text: ['Vor Gruppen zielen, damit das Geschoss hindurchspringt.', 'Aim just in front of a group so the projectile bounces through it.'] },
      { level: 14, skill: 'Devour', text: ['Leichen verschlingen und mit der Ladung „Reißen“ verstärken.', 'Devour a corpse and use the Power Charge to boost Rend.'] },
      { level: 52, skill: 'Flame_Breath', text: ['Fliegen und Feuer speien. Rausch verlängert die Dauer.', 'Take flight and breathe fire. Rage makes it last longer.'] },
    ],
    loot: [
      ['Stell den Talisman auf Lindwurm.', 'Set your talisman to Wyvern.'],
      ['Feuer- und Blitzschaden vergleichen.', 'Compare fire and lightning damage.'],
      ['Nimm eine Waffe mit hohem Angriffsschaden.', 'Use a weapon with high attack damage.'],
      ['Achte auf Angriffstempo sowie Feuer- und Blitzschaden.', 'Look for attack speed, fire damage and lightning damage.'],
    ],
  },
  ranken: {
    form: 'human',
    tip: ['„Umschlingung“ geht ab Stufe 1. Ab Stufe 14 lässt du es direkt über den Pflanzen regnen.', 'Use Entangle from level 1. At level 14, make it rain directly over your plants.'],
    gear: casterGear,
    ascendancy: majiOther,
    combo: [
      { skill: 'Entangle', text: ['Ranken legen', 'Grow vines'] },
      { skill: 'Thunderstorm', text: ['Regen rufen', 'Call down rain'] },
      { skill: 'Thrashing_Vines', text: ['Pflanzen angreifen lassen', 'Let your plants attack'] },
    ],
    road: [
      { level: 1, skill: 'Entangle', text: ['Als Mensch Ranken unter Gegnern wachsen lassen.', 'In human form, grow vines under enemies.'] },
      { level: 14, skill: 'Thunderstorm', text: ['Über den Ranken regnen lassen, um sie zu verstärken.', 'Make it rain over your vines to strengthen them.'] },
      { level: 31, skill: 'Thrashing_Vines', text: ['Gegen zähe Gegner zusätzliche Ranken einsetzen.', 'Use extra vines against tough enemies.'] },
      { level: 41, skill: 'Tornado', text: ['Gegner auf einem Fleck halten.', 'Keep enemies in one place.'] },
    ],
    loot: [
      ['Zauberstab und Fokus zusammen tragen.', 'Equip a wand and a focus together.'],
      ['Suche Stufen für physische Zauber.', 'Look for bonuses to physical spell levels.'],
      ['Zauberstufen und Manaregeneration prüfen.', 'Check spell levels and mana regeneration.'],
      ['Physische Zauberstufen und Zaubertempo vergleichen.', 'Compare physical spell levels and cast speed.'],
    ],
  },
  sturm: {
    form: 'human',
    tip: ['Bleib in Bewegung und setze das Gewitter neu, wenn der Boss weiterzieht.', 'Keep moving and cast Thunderstorm again when the boss moves away.'],
    gear: casterGear,
    ascendancy: majiOther,
    combo: [
      { skill: 'Orb_of_Storms', text: ['Gewittersphäre setzen', 'Place the orb'] },
      { skill: 'Thunderstorm', text: ['Gewitter rufen', 'Cast Thunderstorm'] },
      { skill: 'Arc', text: ['Blitze verketten', 'Chain lightning between enemies'] },
    ],
    road: [
      { level: 1, skill: 'Entangle', text: ['Mit Ranken starten und Abstand halten.', 'Start with vines and keep your distance.'] },
      { level: 14, skill: 'Thunderstorm', text: ['Den Bereich über einer Gegnergruppe abdecken.', 'Cast the storm over a group of enemies.'] },
      { level: 14, skill: 'Orb_of_Storms', text: ['Mit 28 Intelligenz „Gewittersphäre“ ergänzen.', 'Add Orb of Storms once you have 28 Intelligence.'] },
      { level: 14, skill: 'Arc', text: ['In der Nähe der Sphäre Kettenblitze zaubern.', 'Cast Arc near the orb to chain lightning between enemies.'] },
    ],
    loot: [
      ['Zauberstab und Fokus zusammen tragen.', 'Equip a wand and a focus together.'],
      ['Suche Stufen für Blitzzauber.', 'Look for bonuses to lightning spell levels.'],
      ['Zauberstufen und Manaregeneration prüfen.', 'Check spell levels and mana regeneration.'],
      ['Blitzzauberstufen und Zaubertempo vergleichen.', 'Compare lightning spell levels and cast speed.'],
    ],
  },
  cyclone: {
    tip: ['Wirble in kurzen Schüben durch die Gruppe. Lass zum Ausweichen los und nutze die Pausen, um Mana zu regenerieren.', 'Spin through the pack in short bursts. Release to dodge and let your mana recover between spins.'],
    gear: ['Ein Zweihandschwert für beide Hände. Mehr physischer Schaden pro Sekunde hat Vorrang.', 'A two-handed sword fills both hands. Prioritize higher physical damage per second.'],
    clips: ['Cyclone', 'Charged_Slash', 'Bloodied_Blade'],
    video: { title: ['Zweihänder · Karten', 'Two-hander · maps'], id: 'XDE9YQS4Lcg', start: 302, cut: true },
    combo: [
      { text: ['Zweihänder anlegen', 'Equip a two-hander'] },
      { text: ['Wirbelsturm halten', 'Hold Cyclone'] },
      { text: ['Durch Gruppen lenken', 'Steer through packs'] },
    ],
    road: [
      { title: ['Duellant ab Stufe 1', 'Level 1 Duelist'], text: ['Lege dein erstes Schwert an und wechsle zum Zweihandschwert, sobald du eins findest. Halte „Blutige Klinge“ nach dem Hieb und tippe „Geladener Schlag“ an.', 'Equip your first sword and switch to a two-handed sword when you find one. Keep holding Bloodied Blade after the swing and tap Charged Slash.'], plan: 1 },
      { title: ['Einzelziele ab Stufe 14', 'Single targets at 14'], text: ['Lerne „Perforieren“. Halte „Blutige Klinge“ und drücke dann „Perforieren“ für einen kräftigen Stich.', 'Learn Perforate. Hold Bloodied Blade, then press Perforate for a heavy thrust.'] },
      { title: ['Wirbelsturm ab Stufe 22', 'Cyclone at level 22'], text: ['Schneide „Wirbelsturm“ aus einer Fertigkeitengemme der Stufe 7. Du brauchst ein Zweihandschwert und je 24 Stärke und Geschick. Halte die Taste beim Laufen.', 'Equip a two-handed sword and reach 24 Strength and 24 Dexterity. Cut Cyclone from a level 7 Uncut Skill Gem and hold it while moving.'], plan: 22 },
      { title: ['Am Boss', 'At a boss'], text: ['Wähle nach der ersten Prüfung Ritter. Wirble am Boss entlang. Bei einer großen Attacke loslassen und ausweichen.', 'Choose Knight after your first trial. Spin along the boss’s side. Release and dodge a big attack.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Suche ein Zweihandschwert mit höherem physischem Schaden und Rüstung mit Leben und Elementarwiderständen.', 'Upgrade the physical damage on your two-handed sword first. Look for life and elemental resistances on armour.'], plan: 60 },
    ],
    faq: [
      { q: ['Taste bleibt grau', 'Grey skill'], a: ['Ein Zweihandschwert im aktiven Waffenset anlegen. Prüfe je 24 Stärke und Geschick für die erste Gemme.', 'Equip a two-handed sword in the active set. Check for 24 Strength and 24 Dexterity for the first gem.'] },
      { q: ['Stufe 22, kein Wirbel', 'Level 22, no spin'], a: ['Du brauchst auch eine ungeschnittene Fertigkeitengemme ab Stufe 7. Spiele bis dahin die Startkombo.', 'You also need an Uncut Skill Gem of level 7 or higher. Keep using the opening combo until it drops.'] },
      { q: ['Mana leer', 'Out of mana'], a: ['Mehr Angriffstempo erhöht auch den Manaverbrauch. Wirble kürzer und nutze bei Bedarf dein Manafläschchen.', 'Attack speed also raises the mana cost. Use shorter spins and drink from your mana flask when needed.'] },
    ],
    links: [
      { label: ['Wirbelsturm', 'Cyclone'], url: ['https://poe2db.tw/de/Cyclone', 'https://poe2db.tw/us/Cyclone'] },
      { label: ['Kriegsbanner und Ruhm', 'War Banner and Glory'], url: ['https://poe2db.tw/de/War_Banner', 'https://poe2db.tw/us/War_Banner'] },
      { label: ['Fervors Ritter mit Standarte der Vaal', 'Fervor’s Vaal Standard Knight'], url: 'https://mobalytics.gg/poe-2/builds/fervor-cyclone-knight-leveling' },
      { label: ['Ronarray · Cyclone', 'Ronarray · Cyclone'], url: 'https://mobalytics.gg/poe-2/builds/cyclone-duelist-build-leveling-starter' },
      { label: ['GGG · Cyclone', 'GGG · Cyclone'], url: 'https://pathofexile2.com/community/post/11223' },
    ],
  },
  twin: {
    tip: ['Für den Konter musst du den Angriff abfangen und denselben Gegner treffen.', 'You need to catch the incoming hit and strike the same enemy right away.'],
    gear: ['Zwei Einhandschwerter im selben Set. Verbessere zuerst das schwächere.', 'Equip two one-handed swords in one set. Upgrade the weaker one first.'],
    clips: ['Cyclone', 'Bloodied_Blade', 'Charged_Slash'],
    video: { title: ['Zwei Schwerter · andere Spezialisierung', 'Dual swords · different ascendancy'], id: 'FgMy3weVUtA', start: 0, cut: false },
    combo: [
      { text: ['Hieb parieren', 'Parry a swing'] },
      { text: ['Blutige Klinge halten', 'Hold Bloodied Blade'] },
      { text: ['Wirbelsturm halten', 'Hold Cyclone'] },
    ],
    road: [
      { title: ['Duellant ab Stufe 1', 'Level 1 Duelist'], text: ['Lege dein erstes Einhandschwert an, dann ein zweites in die Nebenhand. Halte „Blutige Klinge“ nach dem Hieb und tippe „Geladener Schlag“ an.', 'Equip one sword, then a second one-handed sword in your off hand. Keep holding Bloodied Blade after the swing and tap Charged Slash.'], plan: 1 },
      { title: ['Parieren üben', 'Practise parrying'], text: ['Halte „Parieren“ kurz vor einem normalen Hieb. Ab Stufe 14 kannst du „Blutige Klinge“ halten und mit „Perforieren“ direkt zustechen.', 'Hold Parry just before a normal swing. From level 14, hold Bloodied Blade and press Perforate to skip straight to its final stab.'] },
      { title: ['Wirbelsturm ab Stufe 22', 'Cyclone at level 22'], text: ['Für „Wirbelsturm“ brauchst du eine Fertigkeitengemme der Stufe 7 und je 24 Stärke und Geschick. Halte die Taste mit beiden Schwertern ausgerüstet gedrückt.', 'Cut Cyclone from a level 7 Uncut Skill Gem. With both swords equipped, 24 Strength and 24 Dexterity, hold Cyclone as you move.'], plan: 22 },
      { title: ['Am Boss kontern', 'Counter the boss'], text: ['Wähle nach der ersten Prüfung Ritter. Pariere einen Hieb, halte „Blutige Klinge“ auf den Angreifer und starte in Bluthaltung sofort „Wirbelsturm“.', 'Choose Knight after your first trial. Parry a swing, hold Bloodied Blade against the attacker, then start Cyclone as soon as you enter Blood Stance.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Ersetze das schwächere Schwert zuerst. Prüfe vor jedem Wechsel die Angriffsgeschwindigkeit und den physischen Schaden.', 'Replace the weaker sword first. Check attack speed and physical damage before swapping.'], plan: 60 },
    ],
    faq: [
      { q: ['Parieren fehlt', 'Parry missing'], a: ['Trage beide Einhandschwerter gleichzeitig im selben Waffenset.', 'Equip both one-handed swords together in the same weapon set.'] },
      { q: ['Nur Bereitschaft', 'Only Ready Stance'], a: ['Triff mit „Blutige Klinge“ sofort den Gegner, dessen Schlag du gerade pariert hast.', 'Use Bloodied Blade on the enemy whose hit you just parried, before the effect expires.'] },
      { q: ['Blutwellen enden', 'Blood waves stop'], a: ['Erneuere nach sechs Sekunden die Bluthaltung und starte den Wirbel erneut.', 'After six seconds, enter Blood Stance again and restart Cyclone.'] },
    ],
    links: [
      { label: ['Schwerter und Parieren', 'Swords and Parry'], url: ['https://poe2db.tw/de/Swords', 'https://poe2db.tw/us/Swords'] },
      { label: ['Kampfkunst des Gladiators', 'Gladiator’s Prowess'], url: ['https://poe2db.tw/de/Gladiators_Prowess', 'https://poe2db.tw/us/Gladiators_Prowess'] },
      { label: ['Wirbelsturm mit zwei Schwertern', 'Dual-wield Cyclone'], url: ['https://poe2db.tw/de/Cyclone', 'https://poe2db.tw/us/Cyclone'] },
      { label: ['Ronarray · Cyclone', 'Ronarray · Cyclone'], url: 'https://mobalytics.gg/poe-2/builds/cyclone-duelist-build-leveling-starter' },
      { label: ['GGG · Cyclone', 'GGG · Cyclone'], url: 'https://pathofexile2.com/community/post/11223' },
    ],
  },
  charge: {
    tip: ['Vor jeder Drehung musst du erneut in die Bereitschaftshaltung wechseln.', 'You need to enter Ready Stance again for every spin.'],
    gear: ['Zwei schnelle Einhandschwerter. Achte auf zusätzlichen Blitzschaden.', 'Use two fast one-handed swords. Look for added lightning damage.'],
    clips: ['Charged_Slash', 'Bloodied_Blade', 'Cyclone'],
    video: { title: ['Geladener Schlag · Akt 2', 'Charged Slash · Act 2'], id: 'sBVcfb3hH_k', start: 550, cut: true },
    combo: [
      { text: ['Blutige Klinge halten', 'Hold Bloodied Blade'] },
      { text: ['Geladener Schlag antippen', 'Tap Charged Slash'] },
      { text: ['Beide Tasten lösen', 'Release both buttons'] },
    ],
    road: [
      { title: ['Duellant ab Stufe 1', 'Level 1 Duelist'], text: ['Nimm dein erstes Einhandschwert und nutze „Blutige Klinge“. Lege das zweite Schwert in die Nebenhand, sobald du es findest.', 'Equip your first sword and attack with Bloodied Blade. Put a second one-handed sword in your off hand as soon as you find one.'], plan: 1 },
      { title: ['Bereitschaft ab Stufe 1', 'Ready at level 1'], text: ['Lerne „Geladener Schlag“ mit der nächsten Fertigkeitengemme. Lege beide Angriffe auf Tasten, die du gleichzeitig drücken kannst.', 'Learn Charged Slash with your next Skill Gem. Bind the attacks to two buttons you can press together.'] },
      { title: ['Drehung auslösen', 'Trigger the spin'], text: ['Halte „Blutige Klinge“ über den Hieb hinaus gedrückt. Tippe in der Bereitschaft „Geladener Schlag“ an und lass danach beide Tasten los.', 'Keep holding Bloodied Blade after the swing. Tap Charged Slash once you enter Ready Stance, then release both buttons.'], plan: 22 },
      { title: ['Boss ab Stufe 14', 'Bosses from level 14'], text: ['Lerne „Perforieren“. Halte „Blutige Klinge“ und drücke „Perforieren“ für den letzten Stich mit Blutung. Wähle nach der ersten Prüfung Ritter.', 'Learn Perforate. Hold Bloodied Blade, then press Perforate for the final stab that causes bleeding. Choose Knight after your first trial.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Verbessere „Geladener Schlag“ und suche zwei schnelle Schwerter mit zusätzlichem Blitzschaden. Trage das stärkere in der Haupthand.', 'Upgrade Charged Slash and look for two fast swords with added lightning damage. Put the stronger sword in your main hand.'], plan: 60 },
    ],
    faq: [
      { q: ['Nur gerader Hieb', 'Only a forward slash'], a: ['Warte mit der zweiten Taste, bis der erste Angriff beendet ist und du in Bereitschaft stehst.', 'Wait until the first swing finishes and Ready Stance starts before pressing the second button.'] },
      { q: ['Zweite Drehung fehlt', 'No second spin'], a: ['Lass „Blutige Klinge“ los und halte sie vor der nächsten Drehung neu gedrückt.', 'Release Bloodied Blade and hold it again before each spin.'] },
      { q: ['Drehung schockt nicht', 'Spin cannot shock'], a: ['Nutze „Geladener Schlag“ einmal ohne Bereitschaft, wenn du den Gegner schocken willst.', 'Use Charged Slash once outside Ready Stance if you want to shock an enemy.'] },
    ],
    links: [
      { label: ['Blutige Klinge und Bereitschaft', 'Bloodied Blade and Ready Stance'], url: ['https://poe2db.tw/de/Bloodied_Blade', 'https://poe2db.tw/us/Bloodied_Blade'] },
      { label: ['Geladener Schlag', 'Charged Slash'], url: ['https://poe2db.tw/de/Charged_Slash', 'https://poe2db.tw/us/Charged_Slash'] },
      { label: ['Perforieren', 'Perforate'], url: ['https://poe2db.tw/de/Perforate', 'https://poe2db.tw/us/Perforate'] },
    ],
  },
  spear: {
    tip: ['Verlässt du den Kreis zu früh, fällt der Wirbel in sich zusammen.', 'Stepping out of the circle too early makes the whirlwind collapse.'],
    gear: ['Nimm einen Speer mit physischem Schaden und Treffgenauigkeit.', 'Use a spear with physical damage and accuracy.'],
    clips: ['Whirling_Slash', 'Twister', 'Disengage'],
    combo: [
      { text: ['Wirbelnder Schlag 1–3×', 'Whirling Slash 1–3 times'] },
      { text: ['Windhose im Kreis', 'Twister inside the circle'] },
      { text: ['Rückzug bei Gefahr', 'Disengage if needed'] },
    ],
    road: [
      { title: ['Jägerin ab Stufe 1', 'Level 1 Huntress'], text: ['Lege einen Speer und einen Faustschild (Buckler) an. Stelle dich neben die Gegner und drücke einmal „Wirbelnder Schlag“.', 'Equip a spear and a buckler. Stand next to a group and use Whirling Slash once.'], plan: 1 },
      { title: ['Drei frühe Gemmen', 'Three early gems'], text: ['Lerne ab Stufe 1 mit den nächsten Gemmen „Windhose“ und „Rückzug“. Wähle nach der ersten Prüfung Amazone.', 'From level 1, use your next gems for Twister and Disengage. Choose Amazon after your first trial.'] },
      { title: ['Windhose auslösen', 'Launch Twister'], text: ['Bleib im Kreis, ziele durch die Gruppe und drücke „Windhose“. Nutze erst danach bei Gefahr „Rückzug“.', 'Stay inside the circle, aim through the pack and use Twister. Use Disengage afterwards if you need space.'], plan: 22 },
      { title: ['Wirbel am Boss', 'Build up against bosses'], text: ['Warte den Angriff des Bosses ab. Nutze im selben Kreis bis zu dreimal „Wirbelnder Schlag“ und ziele mit „Windhose“ durch den Boss.', 'Wait for the boss to finish attacking. Use Whirling Slash up to three times in place, then aim Twister through the boss.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Verbessere zuerst „Windhose“. Suche einen Speer mit höherem physischem Schaden und Ausrüstung mit Treffgenauigkeit.', 'Upgrade Twister first. Look for a spear with higher physical damage and gear with accuracy.'], plan: 60 },
    ],
    faq: [
      { q: ['Nur eine Windhose', 'Only one twister'], a: ['Bleib nach dem Schlag im Kreis und feuere die Windhose vor dem Rücksprung ab.', 'Stay in the circle after your slash and fire Twister before jumping back.'] },
      { q: ['Boss läuft weg', 'Boss keeps moving'], a: ['Nutze nur einen Schlag und ziele dorthin, wohin sich der Boss bewegt.', 'Slash just once and aim where the boss is heading.'] },
      { q: ['Kein Platz hinten', 'Back against a wall'], a: ['Stell dich vor dem Rücksprung so hin, dass hinter dir Platz ist.', 'Move so that you face the enemy with open ground behind you before using Disengage.'] },
    ],
    links: [
      { label: ['Wirbelnder Schlag und Stufen', 'Whirling Slash and stages'], url: ['https://poe2db.tw/de/Whirling_Slash', 'https://poe2db.tw/us/Whirling_Slash'] },
      { label: ['Windhose', 'Twister'], url: ['https://poe2db.tw/de/Twister', 'https://poe2db.tw/us/Twister'] },
      { label: ['Rückzug', 'Disengage'], url: ['https://poe2db.tw/de/Disengage', 'https://poe2db.tw/us/Disengage'] },
    ],
  },
  staff: {
    tip: ['Später Einstieg und hohe Manakosten. Für einzelne Gegner reicht oft der Schlaghagel.', 'Late start and high mana cost. Flurry often handles single targets.'],
    gear: ['Kampfstab mit physischem Schaden und Angriffstempo. Achte auf Geschick und Intelligenz.', 'Take a quarterstaff with physical damage and attack speed. Check Dexterity and Intelligence.'],
    clips: ['Whirling_Assault', 'Tempest_Bell', 'Tempest_Flurry'],
    video: { title: ['Stab und Glocke · andere Spezialisierung', 'Staff and bell · different ascendancy'], id: 'hNdXoMseTHE', start: 63, cut: true },
    combo: [
      { text: ['Kombo auf 4 bringen', 'Build 4 Combo'] },
      { text: ['Sturmglocke setzen', 'Drop Tempest Bell'] },
      { text: ['Durch die Glocke wirbeln', 'Spin through the bell'] },
    ],
    road: [
      { title: ['Mönch ab Stufe 1', 'Level 1 Monk'], text: ['Lege einen Kampfstab an. Schwäche Gegner mit „Donnergrollen“. Töte markierte Ziele mit „Tödliche Hand“ und nutze die Energie-Ladungen für das nächste Donnergrollen.', 'Equip a quarterstaff. Weaken enemies with Falling Thunder, finish highlighted targets with Killing Palm, then spend the Power Charges on Falling Thunder.'], plan: 1 },
      { title: ['Stufe 6 und 14', 'Levels 6 and 14'], text: ['Lerne ab Stufe 6 „Sturmglocke“, ab Stufe 14 „Stürmischer Schlaghagel“. Wähle nach der ersten Prüfung Heraufbeschwörer (Invoker).', 'Learn Tempest Bell at level 6 and Tempest Flurry at level 14. Choose Invoker after your first trial.'] },
      { title: ['Wechsel ab Stufe 41', 'Switch at level 41'], text: ['Schneide „Wirbelnder Angriff“ aus einer Fertigkeitengemme der Stufe 11. Trage einen Kampfstab, erreiche je 41 Geschick und Intelligenz und ziele durch die Gruppe.', 'Cut Whirling Assault from a level 11 Uncut Skill Gem. Equip a quarterstaff, reach 41 Dexterity and 41 Intelligence, then aim through packs.'], plan: 41 },
      { title: ['Glocke am Boss', 'Bell beside the boss'], text: ['Triff mit dem Schlaghagel, bis die Kombo 4 zeigt. Setze die Sturmglocke direkt neben den Boss und wirble durch beide.', 'Hit with Tempest Flurry until the Combo counter reads 4. Drop Tempest Bell beside the boss and spin through both.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Suche einen schnellen Kampfstab mit hohem physischem Schaden und verbessere dein Manafläschchen für längere Kämpfe.', 'Look for a fast quarterstaff with high physical damage and upgrade your mana flask for longer fights.'], plan: 60 },
    ],
    faq: [
      { q: ['Keine Energie-Ladung', 'No Power Charge'], a: ['Nutze „Tödliche Hand“ erst, wenn der geschwächte Gegner markiert ist.', 'Use Killing Palm when a weakened enemy becomes highlighted.'] },
      { q: ['Glocke bleibt grau', 'Bell unavailable'], a: ['Nutze vor Stufe 14 normale Stabschläge, um die Kombo auf 4 zu bringen.', 'Before level 14, use basic quarterstaff strikes to build 4 Combo.'] },
      { q: ['Wirbel kostet zu viel', 'Spin costs too much'], a: ['Nutze den Schlaghagel für einzelne Gegner und hebe den Wirbel für Gruppen auf.', 'Use Tempest Flurry for lone enemies and save Whirling Assault for groups.'] },
    ],
    links: [
      { label: ['Fertigkeiten für Kampfstäbe', 'Quarterstaff skills'], url: ['https://poe2db.tw/de/Quarterstaves', 'https://poe2db.tw/us/Quarterstaves'] },
      { label: ['Sturmglocke und Kombo', 'Tempest Bell and Combo'], url: ['https://poe2db.tw/de/Tempest_Bell', 'https://poe2db.tw/us/Tempest_Bell'] },
      { label: ['Wirbelnder Angriff', 'Whirling Assault'], url: ['https://poe2db.tw/de/Whirling_Assault', 'https://poe2db.tw/us/Whirling_Assault'] },
    ],
  },
  knife: {
    tip: ['Jede Drehung bewegt dich nach vorn und kann dich mitten in einen Angriff tragen.', 'Each spin moves you forward and can carry you into an incoming attack.'],
    gear: ['Zwei Dolche im selben Waffenset. Physischer Schaden hilft beim Aufspießen.', 'Two daggers in one set. Physical damage helps Impale.'],
    clips: ['Whirling_Blades', 'Viper_Strike', 'Cobra_Lash'],
    video: { title: ['Dolche · Spion', 'Daggers · Infiltrator'], id: 'RZ63Htg5UqY', start: 0, cut: true },
    combo: [
      { text: ['Angriff abwarten', 'Wait out a swing'] },
      { text: ['Wirbelnde Klingen einsetzen', 'Use Whirling Blades'] },
      { text: ['Vipernschlag nachsetzen', 'Follow with Viper Strike'] },
    ],
    road: [
      { title: ['Schatten ab Stufe 1', 'Level 1 Shadow'], text: ['Rüste einen Dolch aus, später einen zweiten in der Nebenhand. Nutze „Vipernschlag“ aus ein paar Schritten Entfernung, um das Ziel anzuspringen und zu vergiften.', 'Equip a dagger and put a second in your off hand when you find one. Use Viper Strike from a few steps away to dash in and poison.'], plan: 1 },
      { title: ['Kobraschlag ab Stufe 14', 'Level 14 Cobra Lash'], text: ['Vergifte einen Gegner mit „Vipernschlag“. Ziele mit „Kobraschlag“ auf ihn, damit das Geschoss sein Gift in der Gruppe verteilt. Wähle nach der ersten Prüfung Assassine.', 'Poison an enemy with Viper Strike. Aim Cobra Lash at it so the projectile chains through the pack, spreading the poison. Choose Assassin after your first trial.'] },
      { title: ['Wechsel ab Stufe 22', 'Switch at level 22'], text: ['Schneide „Wirbelnde Klingen“ aus einer Fertigkeitengemme der Stufe 7. Trage beide Dolche gleichzeitig, erreiche je 24 Geschick und Intelligenz und ziele durch die Gruppe.', 'Cut Whirling Blades from a level 7 Uncut Skill Gem. Equip both daggers, reach 24 Dexterity and 24 Intelligence, then aim through the pack.'], plan: 22 },
      { title: ['Nah am Boss', 'Stay close to bosses'], text: ['Warte einen Hieb ab und wirble dicht am Boss vorbei. Die Messer spießen ihn auf. Löse den gespeicherten Schaden mit „Vipernschlag“ aus.', 'Wait out a swing, then spin right past the boss. The knives inflict Impale. Follow with Viper Strike to release the stored damage.'] },
      { title: ['Ab Stufe 60', 'From level 60'], text: ['Verbessere den physischen Schaden beider Dolche, da sich die Messer auf beide Waffen verteilen.', 'Upgrade the physical damage on both daggers since the knives are split between them.'], plan: 60 },
    ],
    faq: [
      { q: ['Kein Gift am Einzelziel', 'No poison on a lone target'], a: ['„Kobraschlag“ überträgt normales Gift auf weitere Gegner. Erneuere das Gift am Boss mit „Vipernschlag“.', 'Cobra Lash spreads regular poison to other enemies. Use Viper Strike to reapply poison to the boss.'] },
      { q: ['Wenige Messer treffen', 'Few knives connect'], a: ['Starte näher am Gegner, damit mehrere Messer ihn treffen können.', 'Begin your spin closer so several knives can hit the same enemy.'] },
      { q: ['Drehung endet gefährlich', 'Unsafe landing'], a: ['Ziele am Rand der Gruppe entlang, sodass du auf freier Fläche landest.', 'Aim along the edge of the pack so you finish on open ground.'] },
    ],
    links: [
      { label: ['Vipernschlag', 'Viper Strike'], url: ['https://poe2db.tw/de/Viper_Strike', 'https://poe2db.tw/us/Viper_Strike'] },
      { label: ['Kobraschlag', 'Cobra Lash'], url: ['https://poe2db.tw/de/Cobra_Lash', 'https://poe2db.tw/us/Cobra_Lash'] },
      { label: ['Wirbelnde Klingen und Aufspießen', 'Whirling Blades and Impale'], url: ['https://poe2db.tw/de/Whirling_Blades', 'https://poe2db.tw/us/Whirling_Blades'] },
    ],
  },
};
