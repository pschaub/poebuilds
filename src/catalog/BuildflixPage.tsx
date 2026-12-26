import { Banner } from '../components/Banner';
import { Icon } from '../components/Icon';
import { GOALS } from '../content/goals';
import { atlas, classArt, className, hasStyle, styleArt, styleById, styleName } from '../data/store';
import type { ClassId } from '../data/types';
import { pick, t } from '../i18n';
import { recentBuilds, savedStyles } from '../prefs';
import { buildHref, catalogHref, parseRoute } from '../router';
import { InfoButton } from './actions';
import { Row, StyleTile } from './Reel';
import { findStyles } from './search';

const ROW_LENGTH = 12;
/** So viele Kacheln sind ohne Blättern zu sehen. */
const IN_VIEW = 5;

/** Stöbern in Reihen statt suchen und filtern. */
export function BuildflixPage() {
  const best = (goal: number) => findStyles({ q: '', sort: goal, facets: {} });
  const top = best(0);
  // Gute Builds passen zu vielen Zielen. Was weiter oben schon vorn stand, rückt in seiner Reihe nach hinten.
  const seen = new Set(top.slice(0, IN_VIEW));
  const fresh = (goal: number) => {
    const row = best(goal).slice(0, ROW_LENGTH);
    const sorted = [...row.filter((style) => !seen.has(style)), ...row.filter((style) => seen.has(style))];
    sorted.slice(0, IN_VIEW).forEach((style) => seen.add(style));
    return sorted;
  };
  const recent = recentBuilds.value.flatMap((hash) => {
    const r = parseRoute(hash, hasStyle);
    return r.page === 'build' ? [{ hash, style: styleById(r.id)! }] : [];
  });
  const saved = savedStyles.value.filter(hasStyle);
  return (
    <main class="buildflix">
      <Banner art={styleArt(top[0])} of={top[0].c}>
        <h1>{styleName(top[0])}</h1>
        <p>{pick(top[0].e)}</p>
        <div class="row">
          <a class="button primary" href={buildHref(top[0].id)}><Icon name="play" /> {t('Build ansehen', 'View build')}</a>
          <InfoButton style={top[0]} />
        </div>
      </Banner>
      {recent.length > 0 && (
        <Row title={t('Weitermachen', 'Continue')}>
          {recent.map(({ hash, style }) => <StyleTile key={hash} style={style} href={hash} />)}
        </Row>
      )}
      {saved.length > 0 && (
        <Row title={t('Gemerkt', 'Saved')} href={catalogHref('stile', 'x=fav')}>
          {saved.map((id) => <StyleTile key={id} style={styleById(id)!} />)}
        </Row>
      )}
      <Row title={t('Top 10 für Einsteiger', 'Top 10 for beginners')} href={catalogHref()}>
        {top.slice(0, 10).map((style, i) => <StyleTile key={style.id} style={style} rank={i + 1} />)}
      </Row>
      <Row title={t('Klassen', 'Classes')} href={catalogHref('klassen')}>
        {(Object.keys(atlas.classes) as ClassId[]).map((id) => (
          <li key={id} class="tall" data-class={id}>
            <article class="tile">
              <img src={classArt(id)} alt="" loading="lazy" width="200" height="280" />
              <a class="card-link" href={catalogHref('stile', `c=${id}`)}>{className(id)}</a>
            </article>
          </li>
        ))}
      </Row>
      {GOALS.map((name, goal) => goal > 0 && (
        <Row key={goal} title={pick(name)} href={catalogHref('stile', `sort=${goal}`)}>
          {fresh(goal).map((style) => <StyleTile key={style.id} style={style} />)}
        </Row>
      ))}
    </main>
  );
}
