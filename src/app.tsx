import { useEffect } from 'preact/hooks';
import { BuildPage } from './build/BuildPage';
import { openSources } from './build/Sources';
import { BuildflixPage } from './catalog/BuildflixPage';
import { CatalogPage } from './catalog/CatalogPage';
import { ComparePage, CompareTray } from './catalog/ComparePage';
import { DialogHost } from './components/Dialog';
import { TipHost } from './components/Tip';
import { Icon } from './components/Icon';
import { CHECKED, GAME_VERSION, POB_VERSION } from './content/version';
import { styleById, styleName } from './data/store';
import { lang, pick, setLang, t, type Lang, type Pair } from './i18n';
import { savedStyles } from './prefs';
import { BUILDFLIX, catalogHref, route } from './router';

const REPO = 'https://github.com/pschaub/poebuilds';
const BRAND: Pair = ['Buildpfade', 'Build Paths'];
const LANGS: [Lang, string][] = [['de', 'Deutsch'], ['en', 'English']];

function Header() {
  const r = route.value;
  const current = (on: boolean | undefined) => (on ? 'page' : undefined);
  const panel = r.page === 'catalog' ? r.panel : undefined;
  const saved = savedStyles.value.length;
  return (
    <header class="top">
      <a class="brand" href={catalogHref()} title={t('Startseite', 'Home')}><img src="zeichen.svg" alt="" width="32" height="32" /><span>{pick(BRAND)}<small>{t('Fanseite', 'Fan site')} · PoE 2 {GAME_VERSION}</small></span></a>
      <nav class="main-nav" aria-label={t('Hauptmenü', 'Main menu')}>
        <a href={catalogHref()} aria-current={current(panel === 'stile')}><Icon name="grid" /> Builds</a>
        <a href={BUILDFLIX} aria-current={current(r.page === 'buildflix')}><Icon name="film" /> Buildflix</a>
        <a href={catalogHref('klassen')} aria-current={current(panel === 'klassen')}><Icon name="user" /> {t('Klassen', 'Classes')}</a>
      </nav>
      <a class="saved-link" href={catalogHref('stile', 'x=fav')} title={t('Gemerkte Builds', 'Saved builds')} aria-label={`${t('Gemerkte Builds', 'Saved builds')} · ${saved}`}>
        <Icon name="star" />{saved > 0 && <b class="count">{saved}</b>}
      </a>
      <div class="segments langs" role="group" aria-label={t('Sprache', 'Language')}>
        {LANGS.map(([code, name]) => (
          <button type="button" key={code} lang={code} aria-label={`${code.toUpperCase()} · ${name}`} aria-pressed={lang.value === code} onClick={() => setLang(code)}>{code.toUpperCase()}</button>
        ))}
      </div>
    </header>
  );
}

export function App() {
  const r = route.value;
  const style = r.page === 'build' ? styleById(r.id)! : undefined;
  const title = style ? styleName(style) : r.page === 'compare' ? t('Vergleich', 'Compare') : r.page === 'buildflix' ? 'Buildflix' : '';

  useEffect(() => {
    document.documentElement.lang = lang.value;
    const site = `PoE 2 ${pick(BRAND)}`;
    document.title = title ? `${title} · ${site}` : site;
    if (style) document.documentElement.dataset.class = style.c;
    else delete document.documentElement.dataset.class;
  }, [title, lang.value, style?.c]);

  return (
    <>
      <Header />
      {r.page === 'catalog' && <CatalogPage key={r.panel} panel={r.panel} query={r.query} />}
      {r.page === 'buildflix' && <BuildflixPage />}
      {r.page === 'compare' && <ComparePage ids={r.ids} />}
      {r.page === 'build' && <BuildPage style={style!} tab={r.tab} level={r.level} />}
      <footer class="bottom">
        <p>
          <strong>{t('Inoffizielle Fanseite', 'Unofficial fan site')}</strong>{' '}
          {t('Nicht mit Grinding Gear Games verbunden. Angaben ohne Gewähr, Fehler sind möglich.', 'Not affiliated with Grinding Gear Games. No guarantees, mistakes are possible.')}
          <br />
          {t('Stand der Builds', 'Builds checked')}: PoE 2 {GAME_VERSION} · Path of Building 2 v{POB_VERSION} · {pick(CHECKED)}
        </p>
        <div>
          <button type="button" class="link" onClick={openSources}>{t('Quellen und Bewertung', 'Sources and ratings')}</button>
          <a class="icon-button" href={REPO} target="_blank" rel="noopener" title={t('Quellcode auf GitHub', 'Source code on GitHub')} aria-label={t('Quellcode auf GitHub', 'Source code on GitHub')}>
            <Icon name="github" size={20} />
          </a>
        </div>
      </footer>
      <CompareTray />
      <DialogHost />
      <TipHost />
    </>
  );
}
