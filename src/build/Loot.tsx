import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { Art, ExternalLink, ItemArt, More } from '../components/ui';
import { lootTips } from '../content/guide';
import { NEVERSINK_REF, NEVERSINK_VERSION } from '../content/version';
import { itemName, skillImage } from '../data/store';
import type { BuildFile, Style } from '../data/types';
import { pick, t, type Pair } from '../i18n';
import { buildHref } from '../router';
import { MergeError, mergeFilters } from './lootMerge';

const AREAS: { level: number; range: string; name: Pair; note: Pair }[] = [
  { level: 1, range: '1–29', name: ['Start', 'Start'], note: ['Auch normale Waffen vergleichen', 'Compare normal weapons too'] },
  { level: 30, range: '30–64', name: ['Kampagne', 'Campaign'], note: ['Waffen und Widerstände prüfen', 'Check weapons and resistances'] },
  { level: 65, range: '65–74', name: ['Erste Karten', 'Early maps'], note: ['Seltene Teile für die ersten Karten', 'Rare gear for your first maps'] },
  { level: 75, range: '75+', name: ['Späte Karten', 'Later maps'], note: ['Gesuchte Grundtypen und seltene Ausrüstung', 'Target bases and rare gear'] },
];

export const FILTERBLADE = 'https://www.filterblade.xyz/?game=Poe2';
export const NEVERSINK = `https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/tree/${NEVERSINK_REF}`;
export const FILTERBLADE_DATA = 'https://github.com/NeverSinkDev/FilterBlade-Public-Assets/tree/main/FbPoe2Configs';
const MAX_BYTES = 3_000_000;

type Merge = { state: 'busy' } | { state: 'failed'; text: Pair } | { state: 'done'; file: string; first: boolean; url: string };

function OwnFilter({ name }: { name: string }) {
  const [merge, setMerge] = useState<Merge>();
  const run = useRef(0);

  useEffect(() => () => { run.current++; }, []);
  useEffect(() => () => { if (merge?.state === 'done') URL.revokeObjectURL(merge.url); }, [merge]);

  const choose = async (file: File | undefined) => {
    const id = ++run.current;
    if (!file) return setMerge(undefined);
    setMerge({ state: 'busy' });
    let next: Merge;
    try {
      if (!/\.filter$/i.test(file.name) || file.size > MAX_BYTES) throw new MergeError(['Bitte eine .filter-Datei bis 3 MB wählen.', 'Please select a .filter file up to 3 MB.']);
      const [own, response] = await Promise.all([file.text(), fetch(`filter/${name}.filter`)]);
      if (!response.ok) throw new MergeError(['Der Buildfilter konnte nicht geladen werden.', 'Could not load the build filter.']);
      const { text, first } = mergeFilters(own, await response.text());
      if (id !== run.current) return;
      next = { state: 'done', file: file.name, first, url: URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })) };
    } catch (error) {
      next = { state: 'failed', text: error instanceof MergeError ? error.text : ['Die Datei konnte nicht gelesen werden.', 'Could not read the file.'] };
    }
    if (id === run.current) setMerge(next);
  };

  return (
    <>
      <div class="row wrap">
        <label class="button file-button">
          {t('Eigene .filter auswählen', 'Select your .filter')}
          <input
            type="file" accept=".filter" aria-label={t('FilterBlade-Export auswählen', 'Select FilterBlade export')}
            onChange={(e) => choose(e.currentTarget.files?.[0])}
          />
        </label>
        {merge?.state === 'done' && (
          <a class="button primary" href={merge.url} download={`${name}-${t('EigeneBasis', 'OwnBase')}.filter`}>
            <Icon name="download" /> {t('Kombination laden', 'Download combined filter')}
          </a>
        )}
      </div>
      <p role="status">
        {merge?.state === 'busy' && t('Wird zusammengefügt …', 'Combining …')}
        {merge?.state === 'failed' && pick(merge.text)}
        {merge?.state === 'done' && `${merge.file} · ${merge.first
          ? t('Die Markierungen stehen vor deinen Regeln und können deren Farben ersetzen.', 'Markers come before your rules and may override their colours.')
          : t('Deine Originaldatei bleibt unverändert.', 'Your original file stays unchanged.')}`}
      </p>
    </>
  );
}

export function Loot({ style, file, area }: { style: Style; file: BuildFile; area?: number }) {
  const index = Math.max(0, AREAS.findLastIndex((a) => a.level <= (area ?? 1)));
  const name = style.id;
  const tips = lootTips(style, file, index);
  const kinds = [
    `${t('Waffe oder Nebenhand', 'Weapon or off-hand')} · ${t('gelbe Raute', 'yellow diamond')}`,
    t('Ausrüstung', 'Gear'),
    t('Vorrat', 'Supplies'),
  ];

  return (
    <>
      <div class="columns loot-columns">
        <section class="panel">
          <div class="row">
            <Art src={skillImage(style.g[0])} class="item" />
            <div>
              <h2>{t('Lootfilter', 'Loot filter')}</h2>
              <small>{t('Für PoE 2 am PC. Passt sich automatisch dem Gebiet an.', 'For PoE 2 on PC. Adapts to each area automatically.')}</small>
            </div>
          </div>
          <a class="button primary wide" href={`filter/${name}.filter`} download={`${name}.filter`}>
            <Icon name="download" /> {t('Filter herunterladen', 'Download filter')}
          </a>
          <p class="note center">{name}.filter</p>
          <h3>{t('So geht’s', 'How to install')}</h3>
          <ol class="plain-steps">
            <li>{t('Öffne in PoE 2 unter „Optionen · Spiel“ den Ordner beim Gegenstandsfilter.', 'In PoE 2, open the item filter folder under “Options · Game”.')}</li>
            <li>{t('Lege die .filter-Datei direkt dort ab.', 'Put the .filter file directly in that folder.')}</li>
            <li>{t(`Aktualisiere die Liste und wähle ${name}.`, `Refresh the list and select ${name}.`)}</li>
          </ol>
          <p class="note">
            {t('Basiert auf ', 'Based on ')}<ExternalLink href={NEVERSINK}>NeverSink {NEVERSINK_VERSION}</ExternalLink>.{' '}
            {t('Automatisch geprüft, aber nicht im Spiel getestet.', 'Checked automatically, but not tested in game.')}
          </p>
        </section>
        <section>
          <h2>{t('Worauf achten?', 'What to look for?')}</h2>
          <nav class="areas" aria-label={t('Gebietsstufe', 'Area level')}>
            {AREAS.map((a, i) => (
              <a key={a.level} href={buildHref(style.id, 'Lootfilter', a.level)} aria-current={i === index ? 'true' : undefined}>
                <strong>{a.range}</strong>
                <span>{pick(a.name)}</span>
              </a>
            ))}
          </nav>
          <p class="note">{pick(AREAS[index].note)}</p>
          <ul class="drops">
            {file.samples[index].map((item, i) => (
              <li key={i} class={`drop-${i}`}>
                <ItemArt name={item} class="item" />
                <div>
                  <span class="drop-label">{itemName(item)}</span>
                  <small>{kinds[i]}</small>
                  <p>{tips[i]}</p>
                </div>
              </li>
            ))}
          </ul>
          <p class="note">{t('Beispiele für die Farben im Spiel. Besondere Funde können anders aussehen.', 'Examples of the colours in game. Special drops may look different.')}</p>
        </section>
      </div>
      <More title={t('Du nutzt schon einen eigenen Filter?', 'Already using your own filter?')}>
        <p>
          {t('Wähle deine .filter-Datei von ', 'Select your .filter file from ')}<ExternalLink href={FILTERBLADE}>FilterBlade</ExternalLink>.{' '}
          {t('Wir ergänzen nur die Markierungen für diesen Build. Die Datei bleibt auf deinem Gerät.', 'We only add the markers for this build. The file stays on your device.')}
        </p>
        <OwnFilter key={name} name={name} />
      </More>
    </>
  );
}
