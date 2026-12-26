import type { ComponentChildren } from 'preact';
import { clipsFor, watchUrl } from '../clips/library';
import { openDialog } from '../components/Dialog';
import { ExternalLink } from '../components/ui';
import { guides } from '../content/guides';
import { GAME_VERSION, NEVERSINK_VERSION, POB_REF, POB_VERSION } from '../content/version';
import { dbUrl, skillName, styleName } from '../data/store';
import type { Style } from '../data/types';
import { pick, t } from '../i18n';
import { FILTERBLADE, FILTERBLADE_DATA, NEVERSINK } from './Loot';
import { POB_RELEASE } from './parts';

const TREE_DATA = `https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/tree/${POB_REF}/src/TreeData/1_0`;
const REPO = 'https://github.com/pschaub/poebuilds';
const PATCH = 'https://pathofexile2.com/community/post/24252';

type Source = [label: string, url: string];
const SourceList = ({ sources }: { sources: Source[] }) => (
  <ul class="sources">
    {sources.map(([label, url]) => <li key={label + url}><ExternalLink href={url}>{label}</ExternalLink></li>)}
  </ul>
);

const Legal = (): ComponentChildren => (
  <p class="note">
    {t('Inoffizieller Fanguide. Spielgrafiken und Clips © Grinding Gear Games, eingebunden über PoE2DB und PoB2.', 'Unofficial fan guide. Game art and clips © Grinding Gear Games, embedded via PoE2DB and PoB2.')}
  </p>
);

const tools = (): Source[] => [
  [`Path of Building 2 · ${POB_VERSION}`, POB_RELEASE],
  [t(`Passivbaum · Spieldaten ${GAME_VERSION}`, `Passive tree · ${GAME_VERSION} data`), TREE_DATA],
  [`GGG · Path of Exile 2 · ${GAME_VERSION}`, PATCH],
  [`NeverSink ${NEVERSINK_VERSION} (MIT)`, NEVERSINK],
  ['FilterBlade', FILTERBLADE],
  [t('FilterBlade · Daten', 'FilterBlade · data'), FILTERBLADE_DATA],
  [t('Quellcode und Lizenzen', 'Source code and licences'), REPO],
];

export function openBuildSources(style: Style): void {
  openDialog(
    () => t('Quellen und Rechenweg', 'Sources and method'),
    () => {
      const own: Source[] = [
        ...(guides[style.id]?.links ?? []).map(({ label, url }): Source => [pick(label), typeof url === 'string' ? url : pick(url)]),
        ...clipsFor(style).flatMap((clip): Source[] => (clip.yt ? [[`${clip.yt.by} · ${skillName(clip.skill)}`, watchUrl(clip.yt)]] : [])),
      ];
      return (
        <>
          <h3>{styleName(style)}</h3>
          <p>{t('Die Pläne sind eigene Beispiele. Anleitungen und Videos zeigen verwandte Spielweisen. Die Werte stammen aus PoB2, die Bilder und kurzen Fertigkeitsclips von PoE2DB.', 'The plans are original examples. Linked guides and videos show related playstyles. Numbers come from PoB2, images and short skill clips from PoE2DB.')}</p>
          <SourceList sources={[...own, ...tools()]} />
          <h3>{t('So sind die Werte entstanden', 'How the numbers were made')}</h3>
          <p>{t('Jeder Wert gilt für eine Fertigkeit gegen ein Ziel bei durchgehendem Kontakt. Weitere Angriffe werden nicht addiert. Auslöser, Kreaturen und Komboeffekte werden einzeln betrachtet. Bei den Bären sind 34 Rausch voreingestellt.', 'Each value covers one skill against one target with constant contact. Other attacks are not added. Triggers, minions and combo effects are considered separately. Bear builds assume 34 Rage by default.')}</p>
          <p>{t('Die Pläne wurden erneut in PoB2 geladen und geprüft: Baumverbindungen, Gemmen, Attribute und freier Wille. Ein eigener Test im Spiel steht aus.', 'Plans were loaded back into PoB2 and checked: tree connections, gems, attributes and free Spirit. They have not been tested in game.')}</p>
          <Legal />
        </>
      );
    },
  );
}

export function openSources(): void {
  openDialog(
    () => t('Quellen und Bewertung', 'Sources and ratings'),
    () => (
      <>
        <p>{t('Die Übersicht ordnet die frei kombinierbaren Fertigkeiten von PoE 2 in 85 Spielweisen ein. Die Klassen sind Empfehlungen. Auch andere Klassen können viele dieser Gemmen verwenden.', 'This guide groups the skills of PoE 2 into 85 playstyles. Suggested classes are starting points. Many skills work on other classes too.')}</p>
        <h3>{t('Wie wird bewertet?', 'How do ratings work?')}</h3>
        <p>{t('Lernaufwand, Tasten, Ausrüstung, Flächenschaden, Bosse, Schutz und Gruppenhilfe haben je vier Stufen. Dein gewähltes Ziel entscheidet zuerst. Bei Gleichstand zählen die übrigen Bewertungen. Das ist eine Einschätzung für den Start, keine gemessene Rangliste.', 'Learning curve, buttons, gear, area damage, bosses, defence and party support are each rated on four levels. Your chosen goal comes first. The other ratings resolve ties. These are starter recommendations, not measured rankings.')}</p>
        <p>{t('Alle 85 Spielstile haben einen eigenen Build mit PoB2-Berechnungen. Die Videos zeigen einzelne Fertigkeiten oder verwandte Spielweisen. Ausrüstung und Werte sind Beispiele.', 'All 85 playstyles have a full guide with PoB2 calculations. Videos show individual skills or related gameplay. Gear and stats are examples.')}</p>
        <SourceList
          sources={[
            ...tools(),
            [t('GGG · Unterstützungsgemmen', 'GGG · Support gems'), t('https://pathofexile2.com/de/edict', 'https://pathofexile2.com/en/edict')],
            [t('GGG · Gemmen und Bezeichnungen', 'GGG · Gems and terminology'), t('https://de.pathofexile.com/forum/view-thread/3788158', 'https://www.pathofexile.com/forum/view-thread/3788158')],
            [t('PoE2DB · Aszendenzen', 'PoE2DB · Ascendancies'), dbUrl('Ascendancy_class')],
            [t('PoE2DB · Gemmen', 'PoE2DB · Gems'), dbUrl('Gem')],
            [t('Mobalytics · Flüche und Gruppenhilfe', 'Mobalytics · Party support'), 'https://mobalytics.gg/poe-2/profile/paintmaster/builds/80-block-aura-support-chronomancer'],
            [t('Mobalytics · Giftdolche', 'Mobalytics · Poison daggers'), 'https://mobalytics.gg/poe-2/builds/spud-the-king-shadow-league-starter'],
            ['Mobalytics · Chaos', 'https://mobalytics.gg/poe-2/builds/chaos-dot-lich-starter-deadrabbit'],
          ]}
        />
        <Legal />
      </>
    ),
  );
}
