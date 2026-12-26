import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { route } from '../router';

const DELAY = 180;
const GAP = 10;

interface Shown {
  /** Element, an dem das Fenster hängt */
  anchor: Element;
  body: () => ComponentChildren;
}

const shown = signal<Shown | null>(null);
let timer = 0;

const hideTip = () => {
  window.clearTimeout(timer);
  shown.value = null;
};

/**
 * Hinweisfenster beim Zeigen mit der Maus oder beim Ansteuern per Tastatur.
 * Am Handy gibt es keins, dort öffnet ein Tipp die Einzelheiten.
 */
export const withTip = (body: () => ComponentChildren) => ({
  onPointerEnter: (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const anchor = event.currentTarget as Element;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { shown.value = { anchor, body }; }, DELAY);
  },
  onPointerLeave: hideTip,
  onFocus: (event: FocusEvent) => {
    const anchor = event.currentTarget as Element;
    if (anchor.matches(':focus-visible')) shown.value = { anchor, body };
  },
  onBlur: hideTip,
});

/** Über dem Element, wenn dort Platz ist, sonst darunter. Nie außerhalb des Fensters. */
export function placeTip(anchor: DOMRect, width: number, height: number, view: { width: number; height: number }) {
  const left = Math.max(GAP, Math.min(anchor.left + anchor.width / 2 - width / 2, view.width - width - GAP));
  const above = anchor.top - height - GAP;
  return { left, top: above >= GAP ? above : Math.max(GAP, Math.min(anchor.bottom + GAP, view.height - height - GAP)) };
}

export function TipHost() {
  const box = useRef<HTMLDivElement>(null);
  const current = shown.value;
  const address = route.value;

  useEffect(hideTip, [address]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && hideTip();
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', hideTip);
    document.addEventListener('scroll', hideTip, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', hideTip);
      document.removeEventListener('scroll', hideTip, true);
    };
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !current) return;
    // Als Popover liegt das Fenster auch über einem offenen Dialog.
    if (!el.matches(':popover-open')) el.showPopover();
    const { left, top } = placeTip(current.anchor.getBoundingClientRect(), el.offsetWidth, el.offsetHeight, { width: document.documentElement.clientWidth, height: window.innerHeight });
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [current]);

  if (!current) return null;
  return <div class="tip" popover="manual" role="tooltip" ref={box}>{current.body()}</div>;
}
