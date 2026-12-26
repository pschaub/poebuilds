import { afterEach, describe, expect, it, vi } from 'vitest';
import { clipsPaused, NativePlayer, register, syncPlayers, toggleAllClips, YouTubePlayer } from '../src/clips/stage';
import { observers } from './setup';

const cleanups: (() => void)[] = [];
const mount = () => document.body.appendChild(document.createElement('div'));
function native() {
  const el = mount();
  const player = new NativePlayer(el, document.createElement('video'), 'clip.webm', vi.fn());
  cleanups.push(register(player));
  return player;
}
function youtube(id: string) {
  const player = new YouTubePlayer(mount(), { id, start: 5, duration: 10, by: 'x' }, id, vi.fn());
  cleanups.push(register(player));
  return player;
}
const show = (p: { el: HTMLElement }, ratio: number) => observers[0].show(p.el, ratio);

afterEach(() => {
  cleanups.splice(0).forEach((fn) => fn());
  clipsPaused.value = false;
  document.body.replaceChildren();
});

describe('Clips', () => {
  it('spielt sichtbare Fertigkeitsclips gleichzeitig und stoppt unsichtbare', () => {
    const [a, b] = [native(), native()];
    show(a, 0.4);
    show(b, 0.4);
    expect([a.active, b.active]).toEqual([true, true]);
    show(a, 0);
    expect([a.active, b.active]).toEqual([false, true]);
  });

  it('spielt immer nur einen YouTube-Ausschnitt, erst ab halber Sichtbarkeit', () => {
    const [a, b] = [youtube('a'), youtube('b')];
    show(a, 0.4);
    expect(a.active).toBe(false);
    show(a, 0.8);
    show(b, 1);
    expect([a.active, b.active]).toEqual([true, false]);
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
    show(a, 0.1);
    expect([a.active, b.active]).toEqual([false, true]);
  });

  it('beachtet Pausen von Hand und die globale Pause', () => {
    const [a, b] = [native(), native()];
    show(a, 1);
    show(b, 1);
    a.toggle();
    syncPlayers();
    expect([a.active, b.active]).toEqual([false, true]);
    toggleAllClips();
    expect(b.active).toBe(false);
    b.toggle();
    syncPlayers();
    expect(b.active).toBe(true);
    toggleAllClips();
    expect([a.active, b.active]).toEqual([true, true]);
  });

  it('pausiert Clips hinter einem offenen Dialog', () => {
    const a = native();
    show(a, 1);
    const dialog = document.body.appendChild(document.createElement('dialog'));
    dialog.showModal();
    syncPlayers();
    expect(a.active).toBe(false);
    dialog.close();
    syncPlayers();
    expect(a.active).toBe(true);
  });
});
