import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { dragScroll } from '../src/components/drag';

let row: HTMLElement;
let link: HTMLAnchorElement;
let release: () => void;
const opened = vi.fn();
const pointer = (target: EventTarget, type: string, x: number, time: number, init: PointerEventInit = {}) => {
  const event = new MouseEvent(type, { clientX: x, bubbles: true, ...init });
  Object.defineProperties(event, { pointerType: { value: init.pointerType ?? 'mouse' }, timeStamp: { value: time } });
  target.dispatchEvent(event);
};

beforeEach(() => {
  row = document.body.appendChild(document.createElement('ul'));
  link = row.appendChild(document.createElement('a'));
  link.addEventListener('click', opened);
  row.scrollLeft = 100;
  row.scrollBy = vi.fn() as never;
  release = dragScroll(row);
  opened.mockClear();
});
afterEach(() => { release(); row.remove(); });

it('zieht die Reihe mit und öffnet dabei nichts', () => {
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 250, 10);
  expect([row.scrollLeft, row.className]).toEqual([150, 'dragging']);
  pointer(window, 'pointerup', 250, 20);
  expect(row.className).toBe('');
  expect(row.scrollBy).toHaveBeenCalledWith({ left: 600, behavior: 'smooth' });
  link.click();
  expect(opened).not.toHaveBeenCalled();
  link.click();
  expect(opened).toHaveBeenCalledOnce();
});

it('setzt den Fokus erst beim Klick', () => {
  link.href = '#totem';
  const press = (button: number) => {
    const event = new MouseEvent('mousedown', { button, bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect([press(0), press(1)]).toEqual([true, false]);
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 250, 10);
  pointer(window, 'pointerup', 250, 500);
  link.click();
  expect(document.activeElement).not.toBe(link);
  link.click();
  expect(document.activeElement).toBe(link);
  row.click();
  expect(document.activeElement).toBe(link);
});

it('bleibt nach einer Pause ohne Schwung stehen', () => {
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 250, 10);
  pointer(window, 'pointerup', 250, 500);
  expect(row.scrollBy).not.toHaveBeenCalled();
});

it('lässt Klicks, Finger und die rechte Maustaste in Ruhe', () => {
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 297, 10);
  pointer(window, 'pointerup', 297, 20);
  link.click();
  expect(opened).toHaveBeenCalledOnce();
  for (const init of [{ pointerType: 'touch' }, { button: 2 }]) {
    pointer(link, 'pointerdown', 300, 0, init);
    pointer(window, 'pointermove', 100, 10);
    pointer(window, 'pointerup', 100, 20);
  }
  expect(row.scrollLeft).toBe(100);
  const drag = new Event('dragstart', { bubbles: true, cancelable: true });
  link.dispatchEvent(drag);
  expect(drag.defaultPrevented).toBe(true);
});

it('zählt ab 6 Pixeln als Ziehen und rollt je nach Tempo unterschiedlich weit', () => {
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 306, 10);
  expect(row.scrollLeft).toBe(94);
  pointer(window, 'pointermove', 316, 30);
  // 10 Pixel in 20 ms nach rechts
  pointer(window, 'pointerup', 316, 89);
  expect(row.scrollBy).toHaveBeenLastCalledWith({ left: -110, behavior: 'smooth' });
  pointer(link, 'pointerdown', 300, 100);
  pointer(window, 'pointermove', 700, 110);
  pointer(window, 'pointerup', 700, 120);
  expect(row.scrollBy).toHaveBeenLastCalledWith({ left: -600, behavior: 'smooth' });
  pointer(link, 'pointerdown', 300, 200);
  pointer(window, 'pointermove', 200, 210);
  pointer(window, 'pointerup', 200, 270);
  expect(row.scrollBy).toHaveBeenCalledTimes(2);
  // Loslassen ohne vorheriges Drücken bewirkt nichts.
  pointer(window, 'pointerup', 200, 215);
  expect(row.scrollBy).toHaveBeenCalledTimes(2);
});

it('hält den Link beim Ziehen auf und springt beim Fokus nicht', () => {
  link.href = '#totem';
  const focus = vi.spyOn(link, 'focus');
  pointer(link, 'pointerdown', 300, 0);
  pointer(window, 'pointermove', 250, 10);
  pointer(window, 'pointerup', 250, 500);
  const click = () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect([click(), click()]).toEqual([true, false]);
  expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

it('meldet sich vollständig wieder ab', () => {
  const left = new Set<string>();
  for (const target of [row, window]) {
    vi.spyOn(target, 'addEventListener').mockImplementation(((type: string, run: unknown, more = false) => { left.add(`${type} ${more}`); expect(run).toBeTypeOf('function'); }) as never);
    vi.spyOn(target, 'removeEventListener').mockImplementation(((type: string, _: unknown, more = false) => { left.delete(`${type} ${more}`); }) as never);
  }
  const stop = dragScroll(row);
  expect(left.size).toBe(7);
  stop();
  expect([...left]).toEqual([]);
  vi.restoreAllMocks();
});
