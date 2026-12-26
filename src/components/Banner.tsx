import type { ComponentChildren } from 'preact';
import type { ClassId } from '../data/types';

/** Kopfbereich über die volle Breite mit dem Gemälde der Klasse oder Aszendenz. */
export function Banner({ art, of, class: cls = '', children }: { art: string; of: ClassId; class?: string; children: ComponentChildren }) {
  return (
    <header class={`banner ${cls}`} data-class={of}>
      <div class="banner-inner">
        <img key={art} class="banner-art" src={art} alt="" width="760" height="760" />
        <div class="banner-text">{children}</div>
      </div>
    </header>
  );
}
