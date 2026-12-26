import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { observers } from './setup';

/** Jeder Test lädt das Modul frisch, damit die YouTube-Schnittstelle neu angefragt wird. */
let stage: typeof import('../src/clips/stage');
let leave: (() => void)[] = [];
const mount = () => document.body.appendChild(document.createElement('div'));
const show = (p: { el: HTMLElement }, ratio: number) => observers.at(-1)!.show(p.el, ratio);
const settle = () => new Promise((done) => setTimeout(done));

function youtube(id: string) {
  const onChange = vi.fn();
  const player = new stage.YouTubePlayer(mount(), { id, start: 5, duration: 10, by: 'x' }, id, onChange);
  leave.push(stage.register(player));
  return player;
}
function native(play = () => Promise.resolve()) {
  const video = document.createElement('video');
  video.play = vi.fn(play);
  const player = new stage.NativePlayer(mount(), video, 'clip.webm', vi.fn());
  leave.push(stage.register(player));
  return { player, video };
}

interface Handle { mute: () => void; destroy: () => void; getCurrentTime: () => number; loadVideoById: (o: object) => void }
type Events = Record<'onReady' | 'onStateChange' | 'onError', (e: { data: number; target: Handle }) => void>;
let made: { handle: Handle; events: Events }[];
let time = 0;
const api = () => ({
  Player: function (_: unknown, { events }: { events: Events }) {
    const handle = { mute: vi.fn(), destroy: vi.fn(), getCurrentTime: () => time, loadVideoById: vi.fn() };
    made.push({ handle, events });
    return handle;
  },
}) as never;
const send = (i: number, name: keyof Events, data = 0) => made[i].events[name]({ data, target: made[i].handle });

beforeEach(async () => {
  vi.resetModules();
  stage = await import('../src/clips/stage');
  made = [];
  time = 0;
  window.YT = api();
});
afterEach(() => {
  leave.splice(0).forEach((run) => run());
  document.body.replaceChildren();
  document.head.replaceChildren();
  delete window.YT;
});

describe('YouTube-Ausschnitte', () => {
  it('lädt die Schnittstelle nur einmal und schaltet stumm', async () => {
    delete window.YT;
    const a = youtube('a');
    show(a, 1);
    show(a, 0);
    show(a, 1);
    expect(document.head.querySelectorAll('script')).toHaveLength(1);
    window.YT = api();
    window.onYouTubeIframeAPIReady!();
    await settle();
    // Der erste Rahmen ist schon wieder weg und bekommt keine Steuerung mehr.
    expect(made).toHaveLength(1);
    send(0, 'onReady');
    expect(made[0].handle.mute).toHaveBeenCalled();
  });

  it('bleibt ohne Schnittstelle von Hand bedienbar und versucht es später erneut', async () => {
    delete window.YT;
    const a = youtube('a');
    show(a, 1);
    document.head.querySelector('script')!.onerror!(new Event('error'));
    await settle();
    expect(a.active).toBe(true);
    expect(document.querySelectorAll('iframe')).toHaveLength(1);
    show(a, 0);
    show(a, 1);
    expect(document.head.querySelectorAll('script')).toHaveLength(2);
  });

  it('spielt nach dem Ende den nächsten sichtbaren, sonst denselben', async () => {
    const a = youtube('a');
    show(a, 1);
    a.start();
    await settle();
    send(0, 'onStateChange', 0);
    expect(made[0].handle.loadVideoById).toHaveBeenCalledWith({ videoId: 'a', startSeconds: 5, endSeconds: 15 });
    const b = youtube('b');
    show(b, 0.9);
    send(0, 'onStateChange', 0);
    expect([a.active, b.active]).toEqual([false, true]);
    // Meldungen eines schon entfernten Rahmens zählen nicht mehr.
    send(0, 'onReady');
    send(0, 'onStateChange', 0);
    send(0, 'onError');
    expect(b.active).toBe(true);
    expect(a.blocked).toBe(false);
  });

  it('hält am Ende an, wenn alles pausiert ist', async () => {
    const a = youtube('a');
    show(a, 1);
    await settle();
    stage.clipsPaused.value = true;
    send(0, 'onStateChange', 0);
    expect(a.active).toBe(false);
  });

  it('merkt sich eine Pause im Player und gibt den Platz erst außerhalb des Bildes frei', async () => {
    const a = youtube('a');
    show(a, 1);
    await settle();
    time = 14.9;
    send(0, 'onStateChange', 2);
    expect(a.hold).toBe(false);
    time = 8;
    send(0, 'onStateChange', 2);
    expect(a.hold).toBe(true);
    stage.syncPlayers();
    expect(a.active).toBe(true);
    send(0, 'onStateChange', 1);
    expect(a.hold).toBe(false);
    send(0, 'onStateChange', 2);
    show(a, 0.2);
    expect(a.active).toBe(false);
  });

  it('nimmt von mehreren sichtbaren den, der am weitesten im Bild ist', () => {
    const [a, b] = [youtube('a'), youtube('b')];
    a.ratio = 0.6;
    b.ratio = 0.9;
    stage.syncPlayers();
    expect([a.active, b.active]).toEqual([false, true]);
  });

  it('überspringt einen gesperrten Ausschnitt', async () => {
    const [a, b] = [youtube('a'), youtube('b')];
    show(a, 1);
    show(b, 0.9);
    await settle();
    send(0, 'onError');
    expect(a.blocked).toBe(true);
    expect([a.active, b.active]).toEqual([false, true]);
  });

  it('löst beim Start von Hand den laufenden ab', () => {
    const [a, b] = [youtube('a'), youtube('b')];
    show(a, 1);
    b.toggle();
    expect([a.active, b.active]).toEqual([false, true]);
  });
});

describe('Fertigkeitsclips', () => {
  it('zeigt den Startknopf, wenn der Browser die Wiedergabe ablehnt', async () => {
    const { player, video } = native(() => Promise.reject(new Error('nein')));
    show(player, 1);
    await settle();
    expect(player.blocked).toBe(true);
    expect(player.active).toBe(false);
    // Wer vorher wegscrollt, bekommt keine Sperre.
    const other = native(() => Promise.reject(new Error('nein')));
    show(other.player, 1);
    show(other.player, 0);
    await settle();
    expect(other.player.blocked).toBe(false);
    expect(video.getAttribute('src')).toBe('clip.webm');
  });

  it('startet Clips ohne brauchbare Länge am Ende neu', () => {
    const { player, video } = native();
    video.load = vi.fn();
    Object.defineProperty(video, 'duration', { value: 9000, configurable: true });
    video.onloadedmetadata!(new Event('loadedmetadata'));
    expect(video.loop).toBe(false);
    show(player, 1);
    video.onended!(new Event('ended'));
    expect(video.load).toHaveBeenCalledTimes(1);
    expect(video.play).toHaveBeenCalledTimes(2);
    player.hold = true;
    video.onended!(new Event('ended'));
    expect(video.load).toHaveBeenCalledTimes(1);
    Object.defineProperty(video, 'duration', { value: 8 });
    video.onloadedmetadata!(new Event('loadedmetadata'));
    expect(video.loop).toBe(true);
  });

  it('läuft im Vollbild nur dort weiter und pausiert im Hintergrund', () => {
    const [a, b] = [native().player, native().player];
    show(a, 1);
    show(b, 1);
    let full: Element | null = a.el;
    Object.defineProperty(document, 'fullscreenElement', { get: () => full, configurable: true });
    document.dispatchEvent(new Event('fullscreenchange'));
    expect([a.active, b.active]).toEqual([true, false]);
    full = document.body;
    stage.syncPlayers();
    expect(b.active).toBe(true);
    full = b.el.appendChild(document.createElement('i'));
    stage.syncPlayers();
    expect([a.active, b.active]).toEqual([false, true]);
    full = null;
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect([a.active, b.active]).toEqual([false, false]);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    a.el.remove();
    stage.syncPlayers();
    expect(a.active).toBe(false);
  });

  it('ignoriert Meldungen zu abgemeldeten Clips', () => {
    const { player } = native();
    leave.pop()!();
    expect(() => show(player, 1)).not.toThrow();
    expect(player.active).toBe(false);
  });
});
