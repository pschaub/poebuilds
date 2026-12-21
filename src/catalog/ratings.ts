import { GOALS, GOOD_REASONS, TOP_PICKS, TOP_REASONS } from '../content/goals';
import type { Style } from '../data/types';
import { pick, t } from '../i18n';

const TIE_WEIGHTS = [9, 4, 4, 2, 2, 3, 1];

export const rating = (style: Style, goal: number) => Number(style.s[goal]);

/** Das gewählte Ziel entscheidet. Die übrigen Bewertungen lösen Gleichstände auf. */
export const score = (style: Style, goal: number) =>
  GOALS.reduce((sum, _, i) => sum + rating(style, i) * (i === goal ? 120 : TIE_WEIGHTS[i]), 0);

export function gradeText(style: Style, goal: number): string {
  const second = goal <= 2 ? t('Anspruchsvoll', 'Demanding') : t('Gering', 'Low');
  return [t('Kein Fokus', 'Not a focus'), second, t('Gut', 'Good'), t('Sehr gut', 'Very good')][rating(style, goal)];
}

export function reason(style: Style, goal: number): string {
  const value = rating(style, goal);
  if (value === 3) return pick(TOP_REASONS[goal]);
  if (value === 2) return pick(GOOD_REASONS[goal]);
  return t('Hier eher eine Nebenstärke', 'A secondary strength at best');
}

const BY_WEIGHT = [0, 3, 4, 5, 6, 1, 2];
export const bestGoal = (style: Style) => [...BY_WEIGHT].sort((a, b) => rating(style, b) - rating(style, a))[0];

export function whyPicked(style: Style, goal: number): string {
  const top = TOP_PICKS[goal];
  return top.id === style.id ? pick(top.why) : `${reason(style, goal)}. ${pick(style.e)}`;
}
