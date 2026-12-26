import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { clipsPaused, toggleAllClips } from '../clips/stage';
import { Icon } from '../components/Icon';
import { GOALS } from '../content/goals';
import { openSources } from '../build/Sources';
import { atlas, classArt, className } from '../data/store';
import type { ClassId } from '../data/types';
import { pick, t, type Pair } from '../i18n';
import { savedStyles } from '../prefs';
import { catalogHref, replace, type Panel } from '../router';
import { ClassCard, StyleCard } from './Cards';
import { openFilter } from './FilterDialog';
import { Recent, Welcome } from './Welcome';
import {
  facetCount, facetOptions, filterQuery, findClasses, findStyles, parseFilter, toggleFacet,
  type Facet, type Filter,
} from './search';

const PANEL_NAMES: Record<Panel, Pair> = {
  stile: ['Builds', 'Builds'],
  klassen: ['Klassen', 'Classes'],
};
/** So viele Karten kommen beim Scrollen jeweils dazu. */
const BATCH = 60;

export function CatalogPage({ panel, query }: { panel: Panel; query: string }) {
  const filter = useMemo(() => parseFilter(panel, query), [panel, query]);
  const [shown, setShown] = useState(BATCH);
  const search = useRef<HTMLInputElement>(null);
  const saved = savedStyles.value;
  // Wer sucht, braucht den großen Einstieg nicht mehr. Er kommt erst zurück, wenn das Suchfeld verlassen ist.
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (!query && document.activeElement !== search.current) setSearching(false);
  }, [query]);
  const type = (q: string) => {
    if (!searching) {
      setSearching(true);
      window.scrollTo(0, 0);
    }
    replace(href({ q }));
  };

  useEffect(() => setShown(BATCH), [panel, query]);
  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || target.closest?.('input,textarea,select')) return;
      event.preventDefault();
      search.current?.focus();
    };
    document.addEventListener('keydown', focus);
    return () => document.removeEventListener('keydown', focus);
  }, []);

  const href = (next: Partial<Filter>) => catalogHref(panel, filterQuery({ ...filter, ...next }));
  const styles = panel === 'stile' ? findStyles(filter, saved) : [];
  const classes = panel === 'klassen' ? findClasses(filter) : [];
  const chosenGoal = /(^|&)sort=/.test(query);
  const total = styles.length + classes.length;
  // Lange Listen wachsen, kurz bevor das Ende ins Bild kommt.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown(shown + BATCH), { rootMargin: '1200px' });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [shown, total > shown, query]);
  const goal = filter.sort === 'az' ? 0 : filter.sort;
  const chosenClasses = filter.facets.c ?? [];
  const count = facetCount(filter.facets);
  const labels = facetOptions(panel);
  const welcome = panel === 'stile' && !searching && !filter.q && !count && filter.sort !== 'az';
  // Ohne Auswahl geht es ums Stöbern: Builds je Klasse. Mit Ziel, Suche oder Filter zählt die Reihenfolge.
  const grouped = welcome && !chosenGoal;
  const nothing = !total && filter.facets.x?.includes('fav') && !saved.length;

  return (
    <main>
      {welcome && <Welcome goal={chosenGoal ? goal : undefined} style={styles[0]} />}
      <div class="page catalog">
        {welcome && <Recent />}
        {welcome ? <h2 class="section-title">{t('Alle Builds', 'All builds')}</h2> : <h1>{pick(PANEL_NAMES[panel])}</h1>}
        {panel === 'stile' && (
          <nav class="class-row" aria-label={t('Klasse', 'Class')}>
            {(Object.keys(atlas.classes) as ClassId[]).map((id) => (
              <a key={id} href={href({ facets: toggleFacet(filter.facets, 'c', id) })} aria-current={chosenClasses.includes(id) ? 'true' : undefined} data-class={id}>
                <span><img src={classArt(id)} alt="" width="76" height="76" /></span>
                {className(id)}
              </a>
            ))}
          </nav>
        )}
        <div class="toolbar">
          <label class="search">
            <Icon name="search" />
            <input
              ref={search} type="search" value={filter.q} maxLength={90}
              placeholder={panel === 'stile' ? t('Suchen, z. B. Feuerball, Bär, Armbrust', 'Search, e.g. fireball, bear, crossbow') : t('Suchen', 'Search')}
              aria-label={t('Suchen', 'Search')} onInput={(e) => type(e.currentTarget.value)}
              onBlur={(e) => !filter.q && !e.relatedTarget && setSearching(false)}
            />
            <kbd>/</kbd>
          </label>
          <button type="button" class="button" onClick={() => openFilter(panel, filter)}>
            <Icon name="filter" /> {t('Filter', 'Filter')}{count > 0 && <b class="count">{count}</b>}
          </button>
          {panel === 'stile' && !welcome && (
            <label class="sort">
              <span>{t('Beste für', 'Best for')}</span>
              <select aria-label={t('Beste für', 'Best for')} value={String(filter.sort)} onChange={(e) => replace(href({ sort: e.currentTarget.value === 'az' ? 'az' : Number(e.currentTarget.value) }))}>
                {GOALS.map((name, i) => <option key={i} value={i}>{pick(name)}</option>)}
                <option value="az">{t('Name A–Z', 'Name A–Z')}</option>
              </select>
              <Icon name="chevron" />
            </label>
          )}
        </div>

        <div class="result-bar">
          <span role="status">{total} {pick(PANEL_NAMES[panel])}</span>
          {(Object.entries(filter.facets) as [Facet, string[]][]).flatMap(([key, values]) =>
            values.map((value) => {
              const label = labels[key]!.find(([v]) => v === value)![1];
              return (
                <a class="tag" key={key + value} href={href({ facets: toggleFacet(filter.facets, key, value) })} aria-label={`${t('Filter entfernen', 'Remove filter')} · ${label}`}>
                  {label} <Icon name="close" size={12} />
                </a>
              );
            }),
          )}
          {(count > 0 || filter.q) && <a class="link" href={catalogHref(panel)}>{t('Alles zurücksetzen', 'Reset all')}</a>}
          <span class="spacer" />
          {panel === 'stile' && (
            <>
              <button type="button" class="button quiet" aria-pressed={clipsPaused.value} onClick={toggleAllClips}>
                <Icon name={clipsPaused.value ? 'play' : 'pause'} /> {clipsPaused.value ? t('Clips abspielen', 'Play clips') : t('Clips anhalten', 'Pause clips')}
              </button>
              <button type="button" class="button quiet" onClick={openSources}><span class="info">i</span> {t('Bewertung', 'Ratings')}</button>
            </>
          )}
        </div>

      {total === 0 && (
        <div class="empty">
          <h2>{nothing ? t('Noch nichts gemerkt', 'Nothing saved yet') : t('Nichts gefunden', 'Nothing found')}</h2>
          <p>{nothing ? t('Tippe bei einem Spielstil auf den Stern.', 'Tap the star on a playstyle.') : t('Versuch einen kürzeren Begriff oder entferne einen Filter.', 'Try a shorter term or remove a filter.')}</p>
          <a class="button" href={catalogHref(panel)}>{t('Alle anzeigen', 'Show all')}</a>
        </div>
      )}
      {!welcome && total > 0 && <h2 class="unseen">{t('Ergebnisse', 'Results')}</h2>}
      {grouped && (Object.keys(atlas.classes) as ClassId[]).map((id) => {
        const own = styles.filter((style) => style.c === id);
        return (
          <section class="class-group" key={id} data-class={id}>
            <h2>
              <img src={classArt(id)} alt="" loading="lazy" width="40" height="40" />
              <a href={catalogHref('stile', `c=${id}`)}>{className(id)}</a>
              <small>{own.length} Builds</small>
            </h2>
            <div class="cards">{own.map((style) => <StyleCard key={style.id} style={style} />)}</div>
          </section>
        );
      })}
      {!grouped && <div class={panel === 'klassen' ? 'class-cards' : 'cards'}>
        {styles.slice(0, shown).map((style) => <StyleCard key={style.id} style={style} />)}
        {classes.map((id) => <ClassCard key={id} id={id} />)}
      </div>}
      {!grouped && total > shown && <div ref={end} />}
      </div>
    </main>
  );
}
