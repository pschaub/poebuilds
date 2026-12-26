import { ClipPlayer } from '../clips/ClipPlayer';
import { clipsFor } from '../clips/library';
import { ascendancyName, atlas, classArt, className, localName, styleArt, styleName } from '../data/store';
import type { ClassId, Style } from '../data/types';
import { pick } from '../i18n';
import { buildHref, catalogHref } from '../router';
import { CompareButton, InfoButton, SaveButton } from './actions';

/** Die ganze Karte führt zum Build. Alles Weitere steckt hinter den drei Symbolen. */
export function StyleCard({ style }: { style: Style }) {
  return (
    <article class="card" data-class={style.c}>
      <ClipPlayer clips={clipsFor(style)} backdrop={styleArt(style)} bare />
      <div class="card-body">
        <h3><a class="card-link" href={buildHref(style.id)}>{styleName(style)}</a></h3>
        <p>{pick(style.e)}</p>
        <div class="card-actions">
          <span class="eyebrow">{className(style.c)} · {ascendancyName(style)}</span>
          <span class="spacer" />
          <InfoButton style={style} />
          <CompareButton style={style} />
          <SaveButton style={style} />
        </div>
      </div>
    </article>
  );
}

export function ClassCard({ id }: { id: ClassId }) {
  const c = atlas.classes[id];
  const builds = (a?: number) => atlas.styles.filter((style) => style.c === id && (a === undefined || style.a === a)).length;
  return (
    <article class="class-card" data-class={id}>
      <a class="class-art" href={catalogHref('stile', `c=${id}`)}>
        <img src={classArt(id)} alt="" loading="lazy" width="760" height="760" />
        <span>
          <strong>{className(id)}</strong>
          <small>{pick(atlas.weapons[id])} · {builds()} Builds</small>
        </span>
      </a>
      <p>{pick(c.desc)}</p>
      <ul>
        {c.asc.map((a, i) => (
          <li key={a.en}>
            <a href={catalogHref('stile', new URLSearchParams({ a: a.en }).toString())}>
              <img src={styleArt({ c: id, a: i })} alt="" loading="lazy" width="60" height="60" />
              <span>
                <strong>{localName(a)} <small>{builds(i)} {builds(i) === 1 ? 'Build' : 'Builds'}</small></strong>
                <small>{pick(a.desc)}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {c.note && <p class="note">{pick(c.note)}</p>}
    </article>
  );
}
