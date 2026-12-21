import { signal } from '@preact/signals';
import type { YouTubeCut } from './library';

/**
 * Entscheidet zentral, welche Clips laufen: sichtbare Fertigkeitsclips parallel,
 * YouTube-Ausschnitte immer nur einer. Fenster im Hintergrund und Clips hinter
 * einem Dialog pausieren. Eine Pause von Hand gilt nur für den jeweiligen Clip.
 */
export const clipsPaused = signal(matchMedia('(prefers-reduced-motion: reduce)').matches);

export abstract class Player {
  ratio = 0;
  /** Von Hand pausiert */
  hold = false;
  /** Vom Browser abgelehnt oder fehlerhaft */
  blocked = false;
  /** Von Hand gestartet, läuft auch bei globaler Pause */
  explicit = false;
  active = false;
  abstract readonly minRatio: number;

  constructor(
    readonly el: HTMLElement,
    readonly onChange: (playing: boolean) => void,
  ) {}

  abstract start(): void;
  abstract stop(): void;

  toggle(): void {
    if (this.active) {
      this.hold = true;
      this.explicit = false;
      this.stop();
    } else this.request();
  }

  request(): void {
    this.hold = false;
    this.blocked = false;
    this.explicit = true;
    this.start();
  }
}

const players = new Map<Element, Player>();
let observer: IntersectionObserver | undefined;
let current: YouTubePlayer | undefined;

function visible(el: Element): boolean {
  if (document.hidden || !el.isConnected) return false;
  const dialog = document.querySelector('dialog[open]');
  if (dialog && !dialog.contains(el)) return false;
  const full = document.fullscreenElement;
  return !full || full.contains(el) || el.contains(full);
}

const allowed = (p: Player) =>
  visible(p.el) && !p.hold && !p.blocked && (p.explicit || !clipsPaused.value) && p.ratio > p.minRatio;

export function syncPlayers(): void {
  const cuts: YouTubePlayer[] = [];
  for (const player of players.values()) {
    if (player instanceof YouTubePlayer) {
      if (allowed(player)) cuts.push(player);
    } else if (allowed(player)) player.start();
    else if (player.active) player.stop();
  }
  if (current && !cuts.includes(current)) {
    // Ein von Hand pausierter Ausschnitt bleibt stehen, solange er sichtbar ist.
    const keep = current.hold && visible(current.el) && current.ratio > current.minRatio && !cuts.length;
    if (!keep) current.stop();
  }
  if (!current) cuts.sort((a, b) => b.ratio - a.ratio)[0]?.start();
}

export function register(player: Player): () => void {
  players.set(player.el, player);
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const p = players.get(entry.target);
        if (p) p.ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
      }
      syncPlayers();
    },
    { threshold: [0, 0.01, 0.5, 0.51, 0.75, 1] },
  );
  observer.observe(player.el);
  return () => {
    observer?.unobserve(player.el);
    players.delete(player.el);
    player.stop();
  };
}

export function toggleAllClips(): void {
  clipsPaused.value = !clipsPaused.value;
  for (const player of players.values()) player.hold = player.blocked = player.explicit = false;
  syncPlayers();
}

export class NativePlayer extends Player {
  readonly minRatio = 0;

  constructor(el: HTMLElement, readonly video: HTMLVideoElement, readonly src: string, onChange: (playing: boolean) => void) {
    super(el, onChange);
    video.defaultMuted = video.muted = true;
    video.playsInline = true;
    video.loop = true;
    video.onended = () => this.restart();
    // Einige WebM-Dateien melden viele Stunden Länge und springen nicht an den Anfang zurück.
    video.onloadedmetadata = () => {
      video.loop = !(video.duration > 600);
    };
  }

  private restart(): void {
    if (!allowed(this)) return;
    this.active = false;
    this.video.load();
    this.start();
  }

  start(): void {
    if (this.active) return;
    this.active = true;
    if (!this.video.hasAttribute('src')) this.video.src = this.src;
    this.onChange(true);
    this.video.play().catch(() => {
      if (!this.active || !this.video.paused) return;
      this.active = false;
      this.blocked = true;
      this.onChange(false);
    });
  }

  stop(): void {
    this.active = false;
    this.video.pause();
    this.onChange(false);
  }
}

interface YouTubeApi {
  Player: new (frame: HTMLIFrameElement, config: { events: Record<string, (event: YouTubeEvent) => void> }) => YouTubeHandle;
}
interface YouTubeHandle {
  mute(): void;
  destroy(): void;
  getCurrentTime(): number;
  loadVideoById(options: { videoId: string; startSeconds: number; endSeconds: number }): void;
}
interface YouTubeEvent {
  data: number;
  target: YouTubeHandle;
}
declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<YouTubeApi> | undefined;
function youTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      api = undefined;
      reject(new Error('YouTube'));
    };
    document.head.append(script);
  });
  return api;
}

const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;

export class YouTubePlayer extends Player {
  readonly minRatio = 0.5;
  private frame?: HTMLIFrameElement;
  private handle?: YouTubeHandle;

  constructor(el: HTMLElement, readonly cut: YouTubeCut, readonly title: string, onChange: (playing: boolean) => void) {
    super(el, onChange);
  }

  start(): void {
    if (this.active) return;
    current?.stop();
    current = this;
    this.active = true;
    const { id, start, duration } = this.cut;
    const end = start + duration;
    const params = new URLSearchParams({
      start: String(start), end: String(end), enablejsapi: '1', origin: location.origin,
      autoplay: '1', mute: '1', playsinline: '1', rel: '0',
    });
    const frame = document.createElement('iframe');
    frame.title = this.title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?${params}`;
    this.frame = frame;
    this.el.append(frame);
    this.onChange(true);
    const live = () => this.frame === frame;
    youTubeApi().then((yt) => {
      if (!live()) return;
      this.handle = new yt.Player(frame, {
        events: {
          onReady: (e) => live() && e.target.mute(),
          onStateChange: (e) => {
            if (!live()) return;
            if (e.data === ENDED) this.finish(e.target);
            if (e.data === PLAYING) this.hold = this.blocked = false;
            if (e.data === PAUSED && visible(this.el) && e.target.getCurrentTime() < end - 0.2) this.hold = true;
          },
          onError: () => {
            if (!live()) return;
            this.blocked = true;
            this.stop();
            syncPlayers();
          },
        },
      });
    }, () => {
      // Der eingebettete Player lässt sich auch ohne API von Hand bedienen.
    });
  }

  /** Weiter zum nächsten sichtbaren Ausschnitt, sonst denselben wiederholen. */
  private finish(handle: YouTubeHandle): void {
    if (!allowed(this)) return syncPlayers();
    const queue = [...players.values()].filter((p): p is YouTubePlayer => p instanceof YouTubePlayer && allowed(p));
    if (queue.length > 1) {
      const next = queue[(queue.indexOf(this) + 1) % queue.length];
      this.stop();
      next.start();
      return;
    }
    const { id, start, duration } = this.cut;
    handle.loadVideoById({ videoId: id, startSeconds: start, endSeconds: start + duration });
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    // Aktiv ist immer nur der aktuelle Ausschnitt.
    current = undefined;
    const { handle, frame } = this;
    this.handle = this.frame = undefined;
    handle?.destroy();
    frame?.remove();
    this.onChange(false);
  }
}

document.addEventListener('visibilitychange', syncPlayers);
document.addEventListener('fullscreenchange', syncPlayers);
