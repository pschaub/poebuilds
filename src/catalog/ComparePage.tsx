import type { ComponentChildren } from 'preact';
import { ClipPlayer } from '../clips/ClipPlayer';
import { clipsFor } from '../clips/library';
import { Icon } from '../components/Icon';
import { GOALS } from '../content/goals';
import { ascendancyName, className, styleById, styleName } from '../data/store';
import type { Style } from '../data/types';
import { pick, t } from '../i18n';
import { COMPARE_LIMIT, comparedStyles } from '../prefs';
import { buildHref, catalogHref, compareHref, navigate } from '../router';
import { SkillButton } from './dialogs';
import { bestGoal, gradeText, rating, reason } from './ratings';

export function ComparePage({ ids }: { ids: string[] }) {
  const styles = ids.slice(0, COMPARE_LIMIT).map((id) => styleById(id)!);
  const remove = (id: string) => {
    const rest = ids.filter((other) => other !== id);
    comparedStyles.value = rest;
    navigate(rest.length ? compareHref(rest) : catalogHref());
  };
  const rows: [string, (style: Style) => ComponentChildren][] = [
    [t('Klasse', 'Class'), (s) => `${className(s.c)} · ${ascendancyName(s)}`],
    [t('Vorteil', 'Strength'), (s) => <span class="pro">{reason(s, bestGoal(s))}</span>],
    [t('Nachteil', 'Trade-off'), (s) => <span class="con">{pick(s.b)}</span>],
    ...GOALS.map((goal, i): [string, (style: Style) => ComponentChildren] => [
      pick(goal),
      (s) => (
        <span class={`grade grade-${rating(s, i)}`}>
          <i aria-hidden="true">{[1, 2, 3].map((n) => <b key={n} class={n <= rating(s, i) ? 'on' : ''} />)}</i>
          {gradeText(s, i)}
        </span>
      ),
    ]),
    [t('Hauptfertigkeit', 'Main skill'), (s) => <SkillButton id={s.g[0]} />],
  ];
  return (
    <main class="page">
      <h1>{t('Spielstile vergleichen', 'Compare playstyles')}</h1>
      {styles.length < 2 && <p class="callout">{t('Wähle im Katalog mindestens zwei Spielstile zum Vergleichen.', 'Pick at least two playstyles in the catalog to compare them.')}</p>}
      {styles.length > 0 && (
        <div class="table-scroll" tabIndex={0}>
          <table class="compare">
            <thead>
              <tr>
                <td />
                {styles.map((s) => (
                  <th scope="col" key={s.id}>
                    <ClipPlayer clips={clipsFor(s)} bare />
                    <div class="spread">
                      <a href={buildHref(s.id)}>{styleName(s)}</a>
                      <button type="button" class="icon-button" aria-label={`${t('Entfernen', 'Remove')} · ${styleName(s)}`} onClick={() => remove(s.id)}><Icon name="close" /></button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {styles.map((s) => <td key={s.id}>{cell(s)}</td>)}
                </tr>
              ))}
              <tr>
                <td />
                {styles.map((s) => <td key={s.id}><a class="button primary" href={buildHref(s.id)}>{t('Zum Build', 'Open build')}</a></td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p><a class="button" href={catalogHref()}>{t('Zurück zum Katalog', 'Back to catalog')}</a></p>
    </main>
  );
}

/** Leiste am unteren Rand, solange etwas zum Vergleichen gewählt ist. */
export function CompareTray() {
  const ids = comparedStyles.value;
  if (!ids.length) return null;
  return (
    <aside class="tray" aria-label={t('Dein Vergleich', 'Your comparison')}>
      <strong>{t('Vergleich', 'Compare')} {ids.length}/{COMPARE_LIMIT}</strong>
      {ids.map((id) => (
        <button type="button" class="tag" key={id} aria-label={`${t('Entfernen', 'Remove')} · ${styleName(styleById(id)!)}`} onClick={() => { comparedStyles.value = ids.filter((x) => x !== id); }}>
          {styleName(styleById(id)!)} <Icon name="close" size={12} />
        </button>
      ))}
      <span class="spacer" />
      {ids.length > 1 ? <a class="button primary" href={compareHref(ids)}>{t('Vergleichen', 'Compare')}</a> : <span class="note">{t('Wähle einen zweiten Spielstil.', 'Select a second playstyle.')}</span>}
      <button type="button" class="icon-button" aria-label={t('Vergleich leeren', 'Clear comparison')} onClick={() => { comparedStyles.value = []; }}><Icon name="close" /></button>
    </aside>
  );
}
