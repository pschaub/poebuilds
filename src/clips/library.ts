import { skillVideo } from '../data/store';
import type { Style } from '../data/types';
import type { Pair } from '../i18n';

export interface YouTubeCut {
  id: string;
  start: number;
  duration: number;
  by: string;
}

export interface Clip {
  skill: string;
  src?: string;
  yt?: YouTubeCut;
  title?: Pair;
}

type Cut = [skill: string, id: string, start: number, by: string, duration?: number];

// Ausschnitte für Fertigkeiten ohne eigenen Clip. Totem und Lava zeigen das Totem in Bärenform.
const CUTS: Record<string, Cut[]> = {
  'sand-and-wind-blades': [['Sand_Scour', 'WMo3RYyr4vY', 95, 'GGG'], ['Slicing_Winds', '9Uge4VCA2QY', 374, 'cArn_']],
  'flask-concoctions': [['Explosive_Concoction', '2cgJz0x2h7E', 0, 'NickZiri']],
  'dodge-triggers': [['Cast_on_Dodge', '8hg5DgqZfnI', 768, '욱디'], ['Reapers_Invocation', 'cUTOtcN2Y6Y', 439, 'mas0ny1']],
  knife: [['Whirling_Blades', '8maaoJmkG3k', 59, 'KaidGames2'], ['Viper_Strike', 'JqgNy7ijo3A', 932, 'Moxsy'], ['Cobra_Lash', 'cLHB9WDfkhE', 224, 'Moxsy']],
  'poison-daggers': [['Viper_Strike', 'JqgNy7ijo3A', 932, 'Moxsy'], ['Cobra_Lash', 'cLHB9WDfkhE', 224, 'Moxsy']],
  'ethereal-knives': [['Ethereal_Knives', 'fzvPz29UOCs', 604, 'ZiggyD'], ['Blade_Vortex', 'p9WM7maHHlo', 696, 'Ky']],
  'ambush-and-shades': [['Shadow_Assault', 'NFAXOcs_6qE', 393, 'Scorpius'], ['Blade_of_Night', 'NFAXOcs_6qE', 290, 'Scorpius']],
  'control-traps': [['Freezing_Trap', 'fzvPz29UOCs', 203, 'ZiggyD'], ['Concussive_Trap', 'fzvPz29UOCs', 1512, 'ZiggyD']],
  'poison-and-fire-traps': [['Fire_Trap', '5f_bnXEENf4', 671, 'ZiggyD']],
  'trap-chains': [['Weavers_Trap', 's_wNRrr9zoo', 290, 'Palsteron']],
  totem: [['Shockwave_Totem', '9TggUs5PEO0', 14135, 'P4wnyhof', 11]],
  lava: [['Shockwave_Totem', '9TggUs5PEO0', 14135, 'P4wnyhof', 11]],
};

/** Fertigkeit, deren Clip zuerst läuft. Sonst gilt die Reihenfolge des Builds. */
const FIRST: Record<string, string> = { totem: 'Furious_Slam', lava: 'Fury_of_the_Mountain', twin: 'Cyclone' };

export const watchUrl = (cut: YouTubeCut) => `https://www.youtube.com/watch?v=${cut.id}&t=${cut.start}s`;

export function clipsFor(style: Style): Clip[] {
  const clips: Clip[] = (CUTS[style.id] ?? []).map(([skill, id, start, by, duration = 15]) => ({
    skill,
    yt: { id, start, by, duration },
    title: by === 'P4wnyhof' ? ['Bär setzt ein Schockwellen-Totem', 'Bear placing a Shockwave Totem'] : undefined,
  }));
  for (const skill of style.g) {
    const src = skillVideo(skill);
    if (src) clips.push({ skill, src });
  }
  const first = FIRST[style.id];
  return first ? clips.sort((a, b) => Number(b.skill === first) - Number(a.skill === first)) : clips;
}
