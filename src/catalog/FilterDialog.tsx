import { signal } from '@preact/signals';
import { closeDialog, openDialog } from '../components/Dialog';
import { atlas, className, localName } from '../data/store';
import type { ClassId } from '../data/types';
import { t, pick } from '../i18n';
import { savedStyles } from '../prefs';
import { catalogHref, navigate, type Panel } from '../router';
import { countResults, FACET_NAMES, facetOptions, filterQuery, toggleFacet, type Facet, type Filter } from './search';

/** Auswahl im offenen Dialog. Erst „Anzeigen“ übernimmt sie in die Adresse. */
const draft = signal<Filter>({ q: '', sort: 0, facets: {} });

const Toggle = ({ facet, value, label }: { facet: Facet; value: string; label: string }) => (
  <button
    type="button" class="toggle" aria-pressed={draft.value.facets[facet]?.includes(value) ?? false}
    onClick={() => { draft.value = { ...draft.value, facets: toggleFacet(draft.value.facets, facet, value) }; }}
  >
    {label}
  </button>
);

/** Jede Klasse steht in einer Zeile mit ihren Aszendenzen. */
const ClassRows = () => (
  <div class="class-rows">
    {(Object.keys(atlas.classes) as ClassId[]).map((id) => (
      <div key={id} class="facet" data-class={id}>
        <Toggle facet="c" value={id} label={className(id)} />
        {atlas.classes[id].asc.map((a) => <Toggle key={a.en} facet="a" value={a.en} label={localName(a)} />)}
      </div>
    ))}
  </div>
);

function FilterForm({ panel }: { panel: Panel }) {
  const count = countResults(panel, draft.value, savedStyles.value);
  const apply = () => {
    const target = catalogHref(panel, filterQuery(draft.value));
    closeDialog();
    navigate(target);
  };
  return (
    <>
      {(Object.entries(facetOptions(panel)) as [Facet, [string, string][]][]).filter(([key]) => key !== 'a').map(([key, options]) => (
        <section key={key} class="facet-group" role="group" aria-label={pick(FACET_NAMES[key])}>
          <h3>{pick(FACET_NAMES[key])}</h3>
          {key === 'c' ? <ClassRows /> : (
            <div class="facet">{options.map(([value, label]) => <Toggle key={value} facet={key} value={value} label={label} />)}</div>
          )}
        </section>
      ))}
      <footer class="dialog-foot">
        <button type="button" class="button" onClick={() => { draft.value = { ...draft.value, facets: {} }; }}>{t('Zurücksetzen', 'Reset')}</button>
        <button type="button" class="button primary" onClick={apply}>{count} {t('anzeigen', 'results')}</button>
      </footer>
    </>
  );
}

export function openFilter(panel: Panel, filter: Filter): void {
  draft.value = filter;
  openDialog(() => t('Filtern', 'Filter'), () => <FilterForm panel={panel} />);
}
