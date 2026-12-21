import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ClipPlayer } from '../clips/ClipPlayer';
import { clipsFor, type Clip } from '../clips/library';
import { dragScroll } from '../components/drag';
import { Icon } from '../components/Icon';
import { styleArt, styleName } from '../data/store';
import type { Style } from '../data/types';
import { t } from '../i18n';
import { buildHref } from '../router';

const HOVER_DELAY = 350;

/** Das Bild steht für sich. Erst wer mit der Maus kurz verweilt, bekommt den Clip zu sehen. */
function Tile({ clip, children }: { clip?: Clip; children: ComponentChildren }) {
  const [preview, setPreview] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const end = () => {
    window.clearTimeout(timer.current);
    setPreview(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <article
      class="tile"
      onPointerEnter={(e) => {
        if (clip && e.pointerType === 'mouse') timer.current = window.setTimeout(() => setPreview(true), HOVER_DELAY);
      }}
      onPointerLeave={end}
    >
      {children}
      {preview && clip && <ClipPlayer clips={[clip]} bare />}
    </article>
  );
}

export function StyleTile({ style, href = buildHref(style.id), rank }: { style: Style; href?: string; rank?: number }) {
  return (
    <li class={rank ? 'ranked' : ''} data-class={style.c}>
      {rank && <b class="rank" aria-hidden="true">{rank}</b>}
      <Tile clip={clipsFor(style)[0]}>
        <img src={styleArt(style)} alt="" loading="lazy" width="300" height="169" />
        <a class="card-link" href={href}>{styleName(style)}</a>
      </Tile>
    </li>
  );
}

export function Row({ title, href, children }: { title: string; href?: string; children: ComponentChildren }) {
  const list = useRef<HTMLUListElement>(null);
  // Pfeile gibt es nur in Richtungen, in denen noch Kacheln folgen.
  const [more, setMore] = useState({ back: false, next: false });
  const measure = () => {
    const { scrollLeft, clientWidth, scrollWidth } = list.current!;
    setMore({ back: scrollLeft > 4, next: scrollLeft + clientWidth < scrollWidth - 4 });
  };
  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list.current!);
    const release = dragScroll(list.current!);
    return () => {
      observer.disconnect();
      release();
    };
  }, []);
  const turn = (by: number) => list.current!.scrollBy({ left: by * list.current!.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section class="reel">
      <h2>{href ? <a href={href}>{title} <Icon name="right" size={16} /></a> : title}</h2>
      <div>
        {more.back && <button type="button" class="turn back" aria-label={`${title} · ${t('zurück', 'back')}`} onClick={() => turn(-1)}><Icon name="left" /></button>}
        <ul ref={list} onScroll={measure}>{children}</ul>
        {more.next && <button type="button" class="turn next-page" aria-label={`${title} · ${t('weiter', 'next')}`} onClick={() => turn(1)}><Icon name="right" /></button>}
      </div>
    </section>
  );
}
