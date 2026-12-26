import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vi } from 'vitest';

/** Alles, was jsdom fehlt. Abrufe liefern die echten Dateien aus `public/`. */
export const publicFile = (path: string) => join(process.cwd(), 'public', path);

vi.stubGlobal('fetch', async (path: string) => {
  const file = publicFile(path);
  const found = existsSync(file);
  return {
    ok: found,
    status: found ? 200 : 404,
    json: async () => JSON.parse(readFileSync(file, 'utf8')),
    text: async () => readFileSync(file, 'utf8'),
  };
});

Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));

export const observers: MockIntersectionObserver[] = [];
export class MockIntersectionObserver {
  targets = new Set<Element>();
  constructor(readonly callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
    observers.push(this);
  }
  observe(el: Element) { this.targets.add(el); }
  unobserve(el: Element) { this.targets.delete(el); }
  disconnect() { this.targets.clear(); }
  show(el: Element, ratio: number) {
    this.callback([{ target: el, isIntersecting: ratio > 0, intersectionRatio: ratio }]);
  }
}
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });

HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};
HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
HTMLMediaElement.prototype.pause = function () {};
HTMLMediaElement.prototype.load = function () {};
HTMLCanvasElement.prototype.getContext = (() => null) as never;
Element.prototype.scrollIntoView = () => {};
window.scrollTo = () => {};
