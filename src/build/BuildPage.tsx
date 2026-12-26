import { useEffect, useState } from 'preact/hooks';
import { CompareButton, InfoButton, SaveButton } from '../catalog/actions';
import { Banner } from '../components/Banner';
import { openDialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { SkillArt } from '../components/ui';
import { MAIN_TABS, mainTab, tabIcon, tabName, viewsOf } from '../content/tabs';
import { ascendancyName, atlas, className, loadBuild, planLevels, styleArt, styleName } from '../data/store';
import type { BuildFile, Style } from '../data/types';
import { compareText, levelText, pick, t } from '../i18n';
import { recentBuilds } from '../prefs';
import { buildHref, catalogHref, type Tab } from '../router';
import { PassiveTree } from '../tree/PassiveTree';
import { GearView } from './GearView';
import { Loot } from './Loot';
import { Overview } from './Overview';
import { openPob } from './parts';
import { Road } from './Road';
import { Skills } from './Skills';
import { openBuildSources } from './Sources';
import { StatsView } from './StatsView';

const siblings = (style: Style): Style[] =>
  atlas.styles.filter((s) => s.c === style.c).sort((a, b) => compareText(styleName(a), styleName(b)));

function openSiblings(style: Style, tab: Tab): void {
  openDialog(
    () => `${className(style.c)} · Builds`,
    () => (
      <nav class="siblings">
        {siblings(style).map((s) => (
          <a key={s.id} href={buildHref(s.id, tab)} aria-current={s.id === style.id ? 'page' : undefined}>
            <SkillArt id={s.g[0]} />
            <span><strong>{styleName(s)}</strong><small>{ascendancyName(s)}</small></span>
          </a>
        ))}
      </nav>
    ),
  );
}

const RECENT_LIMIT = 4;

/** Der Lootfilter hat eigene Gebietsstufen. Danach gilt wieder die vorher gewählte Stufe. */
let lastLevel: { id: string; level: number } | undefined;

export function closestLevel(file: BuildFile, wanted: number | undefined): number {
  const levels = planLevels(file);
  return levels.findLast((level) => level <= (wanted ?? 90)) ?? levels[0];
}

function TabBody({ tab, style, file, level, area }: { tab: Tab; style: Style; file: BuildFile; level: number; area?: number }) {
  const props = { style, file, plan: file.plans[level] };
  switch (tab) {
    case 'Überblick': return <Overview key={style.id} {...props} />;
    case 'Leveln': return <Road {...props} />;
    case 'Fertigkeiten': return <Skills {...props} />;
    case 'Ausrüstung': return <GearView {...props} />;
    case 'Passivbaum': return <PassiveTree key={style.id} plan={props.plan} />;
    case 'Werte': return <StatsView key={style.id} {...props} />;
    case 'Lootfilter': return <Loot style={style} file={file} area={area} />;
  }
}

export function BuildPage({ style, tab, level: wanted }: { style: Style; tab: Tab; level?: number }) {
  const [file, setFile] = useState<BuildFile>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loot = tab === 'Lootfilter';

  useEffect(() => {
    let live = true;
    setFailed(false);
    loadBuild(style.id).then((next) => live && setFile(next)).catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [style.id, attempt]);

  useEffect(() => {
    const others = recentBuilds.value.filter((hash) => hash.slice(1).split('/')[0] !== style.id);
    recentBuilds.value = [buildHref(style.id, tab, wanted), ...others].slice(0, RECENT_LIMIT);
  }, [style.id, tab, wanted]);

  if (!loot) lastLevel = { id: style.id, level: wanted ?? 90 };
  // Auf schmalen Bildschirmen läuft die Leiste seitlich aus dem Bild. Der gewählte Bereich soll sichtbar sein.
  useEffect(() => {
    for (const link of document.querySelectorAll<HTMLElement>('.tabs [aria-current]')) {
      const bar = link.parentElement!;
      bar.scrollLeft += link.getBoundingClientRect().left - bar.getBoundingClientRect().left - 60;
    }
  }, [style.id, tab]);

  const remembered = lastLevel?.id === style.id ? lastLevel.level : 90;
  const ready = file?.id === style.id ? file : undefined;
  const level = ready ? closestLevel(ready, remembered) : remembered;

  const main = mainTab(tab);
  const next = MAIN_TABS[MAIN_TABS.indexOf(main) + 1];
  const tabHref = (name: Tab) => buildHref(style.id, name, name === 'Lootfilter' ? undefined : level);

  return (
    <main>
      <Banner art={styleArt(style)} of={style.c}>
        <nav class="crumbs" aria-label={t('Pfad', 'Breadcrumb')}>
          <a href={catalogHref('stile', `c=${style.c}`)}><Icon name="left" size={14} /> {className(style.c)}</a>
          <button type="button" onClick={() => openSiblings(style, tab)}><Icon name="swap" size={16} /> {t('Build wechseln', 'Switch build')}</button>
        </nav>
        <span class="eyebrow">{className(style.c)} · {ascendancyName(style)}</span>
        <h1>{styleName(style)}</h1>
        <p>{pick(style.e)}</p>
        <div class="row wrap">
          <a class="button primary" href={tabHref('Leveln')}><Icon name="flag" /> {t('Ab Stufe 1 leveln', 'Level from 1')}</a>
          <button type="button" class="button" disabled={!ready} onClick={() => openPob(style, ready!, level)}><Icon name="copy" /> PoB 2</button>
          <InfoButton style={style} />
          <CompareButton style={style} />
          <SaveButton style={style} />
        </div>
      </Banner>
      <div class="build-main">
        <div class="subnav">
          <div>
            <nav class="tabs" aria-label={t('Bereiche', 'Sections')}>
              {MAIN_TABS.map((name) => (
                <a key={name} href={tabHref(name)} aria-current={name === main ? 'page' : undefined}><Icon name={tabIcon(name)} size={17} /> {tabName(name)}</a>
              ))}
            </nav>
            {ready && !loot && tab !== 'Leveln' && planLevels(ready).length > 1 && (
              <nav class="levels" aria-label={t('Charakterstufe', 'Character level')}>
                <span>{t('Stufe', 'Level')}</span>
                {planLevels(ready).map((n) => (
                  <a key={n} href={buildHref(style.id, tab, n)} aria-current={n === level ? 'true' : undefined} aria-label={levelText(n)}>{n}</a>
                ))}
              </nav>
            )}
          </div>
        </div>
        <div class="page">
          {viewsOf(tab).length > 0 && (
            <nav class="segments sub-views" aria-label={tabName(main)}>
              {viewsOf(tab).map(([name, label]) => <a key={name} href={tabHref(name)} aria-current={name === tab ? 'page' : undefined}>{pick(label)}</a>)}
            </nav>
          )}
          <h2 class="unseen">{tabName(tab)}</h2>
          <div class="tab-body">
            {failed ? (
              <p class="warning">
                {t('Der Build konnte nicht geladen werden.', 'Could not load this build.')}{' '}
                <button type="button" class="button" onClick={() => setAttempt(attempt + 1)}>{t('Erneut versuchen', 'Try again')}</button>
              </p>
            ) : ready ? (
              <TabBody tab={tab} style={style} file={ready} level={level} area={wanted} />
            ) : (
              <div class="loading" aria-busy="true" />
            )}
          </div>
          <footer class="build-foot">
            <p class="note">
              {t('Rechenmodell mit Beispielausrüstung, kein garantierter Fund.', 'Calculated with sample gear, drops are not guaranteed.')}{' '}
              <button type="button" class="link" onClick={() => openBuildSources(style)}>{t('Quellen und Rechenweg', 'Sources and method')}</button>
            </p>
            {next && <a class="next" href={tabHref(next)}><small>{t('Weiter', 'Next')}</small> {tabName(next)} <Icon name="right" /></a>}
          </footer>
        </div>
      </div>
    </main>
  );
}
