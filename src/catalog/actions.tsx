import { Icon } from '../components/Icon';
import { styleName } from '../data/store';
import type { Style } from '../data/types';
import { t } from '../i18n';
import { openIntro } from './dialogs';
import { COMPARE_LIMIT, comparedStyles, savedStyles, toggle } from '../prefs';

export function SaveButton({ style }: { style: Style }) {
  const saved = savedStyles.value.includes(style.id);
  return (
    <button
      type="button" class="icon-button save" aria-pressed={saved} title={t('Merken', 'Save')}
      aria-label={`${t('Merken', 'Save')} · ${styleName(style)}`} onClick={() => toggle(savedStyles, style.id)}
    >
      <Icon name="star" />
    </button>
  );
}

export function CompareButton({ style }: { style: Style }) {
  const chosen = comparedStyles.value.includes(style.id);
  const full = !chosen && comparedStyles.value.length >= COMPARE_LIMIT;
  const label = full ? t('Höchstens drei Spielstile vergleichen', 'Compare up to three playstyles') : t('Vergleichen', 'Compare');
  return (
    <button
      type="button" class="icon-button compare-button" aria-pressed={chosen} disabled={full} title={label}
      aria-label={`${label} · ${styleName(style)}`} onClick={() => toggle(comparedStyles, style.id)}
    >
      <Icon name={chosen ? 'check' : 'compare'} />
    </button>
  );
}

export function InfoButton({ style }: { style: Style }) {
  const label = t('Stärken und Schwächen', 'Strengths and weaknesses');
  return (
    <button type="button" class="icon-button info" title={label} aria-label={`${label} · ${styleName(style)}`} onClick={() => openIntro(style)}>i</button>
  );
}
