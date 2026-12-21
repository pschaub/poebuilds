import { Banner } from '../components/Banner';
import { Icon } from '../components/Icon';
import { GOALS } from '../content/goals';
import { tabName } from '../content/tabs';
import { hasStyle, styleArt, styleById, styleName } from '../data/store';
import type { Style } from '../data/types';
import { levelText, pick, t } from '../i18n';
import { recentBuilds } from '../prefs';
import { buildHref, catalogHref, parseRoute } from '../router';
import { InfoButton } from './actions';
import { whyPicked } from './ratings';

/** Einstieg: ein Ziel wählen und sofort eine passende Empfehlung sehen. Ein zweiter Klick hebt die Wahl auf. */
export function Welcome({ goal, style }: { goal?: number; style: Style }) {
  return (
    <Banner art={styleArt(style)} of={style.c} class="welcome">
      <h1>{t('Was ist dir wichtig?', 'What matters to you?')}</h1>
      <nav class="goals" aria-label={t('Ziel wählen', 'Choose a goal')}>
        {GOALS.map((name, i) => (
          <a key={i} href={catalogHref('stile', goal === i ? '' : `sort=${i}`)} aria-current={goal === i ? 'true' : undefined} title={goal === i ? t('Auswahl aufheben', 'Clear selection') : undefined}>
            {pick(name)}
          </a>
        ))}
      </nav>
      <section class="pick" aria-live="polite" aria-label={t('Unsere Empfehlung', 'Our pick')}>
        <h2><a href={buildHref(style.id)}>{styleName(style)}</a></h2>
        <p>{goal === undefined ? pick(style.e) : whyPicked(style, goal)}</p>
        <div class="row">
          <a class="button primary" href={buildHref(style.id)}>{t('Build ansehen', 'View build')} <Icon name="right" /></a>
          <InfoButton style={style} />
        </div>
      </section>
    </Banner>
  );
}

/** Führt genau dorthin zurück, wo man zuletzt war. */
export function Recent() {
  const entries = recentBuilds.value.flatMap((hash) => {
    const r = parseRoute(hash, hasStyle);
    return r.page === 'build' ? [{ hash, tab: r.tab, level: r.level, style: styleById(r.id)! }] : [];
  });
  if (!entries.length) return null;
  return (
    <section class="recent">
      <h2>{t('Zuletzt angesehen', 'Recently viewed')}</h2>
      <div>
        {entries.map(({ hash, tab, level, style }) => (
          <a key={hash} href={hash} data-class={style.c}>
            <img src={styleArt(style)} alt="" width="64" height="64" />
            <span>
              <strong>{styleName(style)}</strong>
              <small>{tabName(tab)}{level && tab !== 'Lootfilter' ? ` · ${levelText(level)}` : ''}</small>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
