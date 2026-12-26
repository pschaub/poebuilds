import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { itemName, items, itemUrl, skillImage } from '../data/store';
import { Icon } from './Icon';

export function ExternalLink({ href, children, plain }: { href: string; children: ComponentChildren; plain?: boolean }) {
  return (
    <a class={plain ? undefined : 'link'} href={href} target="_blank" rel="noopener">
      {children}
      {!plain && <Icon name="external" size={14} />}
    </a>
  );
}

/** Bilder kommen von einem fremden Server. Fehlt eins, bleibt nur die leere Fläche. */
export function Art({ src, class: cls = '', eager }: { src?: string; class?: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span class={`art art-missing ${cls}`} />;
  return <img class={`art ${cls}`} src={src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(true)} />;
}

export const SkillArt = ({ id, class: cls }: { id: string; class?: string }) => <Art key={id} src={skillImage(id)} class={cls} />;
export const ItemArt = ({ name, class: cls }: { name: string; class?: string }) => <Art key={name} src={items[name]?.img} class={cls} />;

export const ItemLink = ({ name }: { name: string }) => (
  <a class="chip" href={itemUrl(name)} target="_blank" rel="noopener">
    <ItemArt name={name} />
    {itemName(name)}
  </a>
);

export function Tiles({ cells }: { cells: [label: string, value: string][] }) {
  return (
    <div class="tiles">
      {cells.map(([label, value]) => (
        <div key={label}>
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

export function Facts({ rows }: { rows: [label: string, value: string, tone?: 'good' | 'bad'][] }) {
  return (
    <dl class="facts">
      {rows.map(([label, value, tone]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd class={tone}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface SegmentsProps<T extends string | number> {
  label: string;
  options: readonly (readonly [value: T, label: ComponentChildren])[];
  value: T;
  onChange: (value: T) => void;
  showLabel?: boolean;
}

export function Segments<T extends string | number>({ label, options, value, onChange, showLabel }: SegmentsProps<T>) {
  return (
    <div class="segments" role="group" aria-label={label}>
      {showLabel && <span class="segments-label">{label}</span>}
      {options.map(([v, text]) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Abschnitt, der offen auf der Seite steht. */
export function Topic({ title, children }: { title: ComponentChildren; children: ComponentChildren }) {
  return (
    <section class="topic">
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

/** Nur für lange oder selten gebrauchte Inhalte, alles andere steht offen in einem Topic. */
export function More({ title, children, open }: { title: ComponentChildren; children: ComponentChildren; open?: boolean }) {
  return (
    <details class="more" open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}
