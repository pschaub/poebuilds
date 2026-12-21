import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ClipPlayer } from '../src/clips/ClipPlayer';
import type { Clip } from '../src/clips/library';
import { exampleCut } from '../src/content/guide';
import { loadCore } from '../src/data/store';
import './setup';

let box: HTMLElement;
const $ = <T extends HTMLElement>(selector: string) => box.querySelector<T>(selector)!;
const label = (text: string) => [...box.querySelectorAll<HTMLElement>('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.includes(text))!;
const click = (el: HTMLElement) => act(async () => el.click());
const clips: Clip[] = [{ skill: 'Rampage', src: 'a.mp4' }, { skill: 'Shockwave_Totem', src: 'b.mp4' }];

beforeAll(loadCore);
beforeEach(() => { box = document.body.appendChild(document.createElement('div')); });
afterEach(async () => {
  await act(() => render(null, box));
  box.remove();
  vi.restoreAllMocks();
});

it('blättert im Kreis und spielt auf Klick', async () => {
  await act(() => render(<ClipPlayer clips={clips} />, box));
  const count = () => $('.clip-bar small').textContent;
  expect(count()).toContain('1 / 2');
  await click(label('Vorheriger'));
  expect(count()).toContain('2 / 2');
  await click(label('Nächster'));
  expect(count()).toContain('1 / 2');
  await click($('.play'));
  await act(() => { $('video').dispatchEvent(new Event('playing')); });
  expect($('.screen').className).toContain('is-playing');
  expect($('.play').getAttribute('aria-label')).toContain('Pausieren');
});

it('öffnet und schließt das Vollbild, sonst helfen die Bedienelemente des Browsers', async () => {
  await act(() => render(<ClipPlayer clips={clips} bare backdrop="art.webp" />, box));
  expect($('.screen').className).toContain('has-art');
  const button = $('.fullscreen');
  await click(button);
  const frame = $('.screen');
  frame.requestFullscreen = vi.fn(async () => { throw new Error('verboten'); });
  await click(button);
  expect($<HTMLVideoElement>('video').controls).toBe(true);
  document.exitFullscreen = vi.fn(async () => {});
  Object.defineProperty(document, 'fullscreenElement', { value: frame, configurable: true });
  await click(button);
  expect(document.exitFullscreen).toHaveBeenCalledOnce();
  Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
});

it('verlinkt kaputte Clips und sagt, wenn es keinen gibt', async () => {
  await act(() => render(<ClipPlayer clips={clips} bare />, box));
  await act(() => { $('video').dispatchEvent(new Event('error')); });
  expect($('.screen-empty a').getAttribute('href')).toContain('Rampage');
  await act(() => render(<ClipPlayer clips={[]} />, box));
  expect(box.textContent).toBe('Kein Clip verfügbar');
});

it('nennt bei YouTube-Ausschnitten Titel und Quelle', async () => {
  const cut = exampleCut('cyclone')!;
  await act(() => render(<ClipPlayer clips={[{ skill: 'Rampage', yt: cut, title: ['Beispiel', 'Example'] }]} />, box));
  expect($('.clip-bar a').textContent).toBe('Beispiel');
  expect(box.textContent).toContain(cut.by);
});
