import { useEffect, useRef, useState } from 'preact/hooks';
import { ExternalLink } from '../components/ui';
import { Icon } from '../components/Icon';
import { dbUrl, skillImage, skillName } from '../data/store';
import { pick, t } from '../i18n';
import { watchUrl, type Clip } from './library';
import { NativePlayer, register, YouTubePlayer, type Player } from './stage';

export const clipTitle = (clip: Clip) => (clip.title ? pick(clip.title) : skillName(clip.skill));

function Screen({ clip, backdrop }: { clip: Clip; backdrop?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const player = useRef<Player | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const title = clipTitle(clip);

  useEffect(() => {
    if (failed) return;
    const p = clip.yt
      ? new YouTubePlayer(frame.current!, clip.yt, `${title} · ${clip.yt.by}`, setPlaying)
      : new NativePlayer(frame.current!, video.current!, clip.src!, setPlaying);
    player.current = p;
    return register(p);
  }, [failed]);

  const fullscreen = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    const el = video.current!;
    frame.current!.requestFullscreen?.().catch(() => { el.controls = true; });
  };

  if (failed) {
    return (
      <div class="screen screen-empty">
        <ExternalLink href={dbUrl(clip.skill)}>{t('Clip auf PoE2DB öffnen', 'Open clip on PoE2DB')}</ExternalLink>
      </div>
    );
  }
  const poster = clip.yt ? `https://i.ytimg.com/vi/${clip.yt.id}/hqdefault.jpg` : skillImage(clip.skill);
  return (
    <div class={`screen ${playing ? 'is-playing' : ''} ${clip.yt ? 'is-youtube' : backdrop ? 'has-art' : 'is-ambient'}`} ref={frame} style={clip.yt ? undefined : { backgroundImage: `url(${backdrop ?? poster})` }}>
      <img class="poster" src={poster} alt="" loading="lazy" />
      {clip.src && <video ref={video} preload="none" muted playsInline aria-label={title} onError={() => setFailed(true)} />}
      <button
        type="button"
        class="play"
        aria-label={`${playing ? t('Pausieren', 'Pause') : t('Abspielen', 'Play')} · ${title}`}
        onClick={() => player.current?.toggle()}
      >
        <Icon name={playing ? 'pause' : 'play'} />
      </button>
      {clip.src ? (
        <button type="button" class="fullscreen" aria-label={t('Vollbild', 'Full screen')} onClick={fullscreen}>
          <Icon name="expand" />
        </button>
      ) : (
        <span class="yt-label">YouTube · {clip.yt!.duration} {t('Sek.', 'sec')}</span>
      )}
    </div>
  );
}

interface Props {
  clips: Clip[];
  index?: number;
  onIndex?: (index: number) => void;
  /** Ohne Bildunterschrift, für Karten */
  bare?: boolean;
  /** Bild hinter dem Symbol, solange der Clip noch lädt */
  backdrop?: string;
}

export function ClipPlayer({ clips, index, onIndex, bare, backdrop }: Props) {
  const [own, setOwn] = useState(0);
  const i = Math.min(index ?? own, Math.max(0, clips.length - 1));
  const select = onIndex ?? setOwn;
  const clip = clips[i];
  if (!clip) return <div class="screen screen-empty">{t('Kein Clip verfügbar', 'No clip available')}</div>;
  const step = (by: number) => select((i + by + clips.length) % clips.length);
  return (
    <div class="clip">
      <Screen key={clip.skill + (clip.yt?.id ?? '') + (clip.yt?.start ?? '')} clip={clip} backdrop={backdrop} />
      {!bare && (
        <div class="clip-bar">
          {clips.length > 1 && (
            <button type="button" class="icon-button" aria-label={t('Vorheriger Clip', 'Previous clip')} onClick={() => step(-1)}>
              <Icon name="left" />
            </button>
          )}
          <div>
            <ExternalLink href={clip.yt ? watchUrl(clip.yt) : dbUrl(clip.skill)}>{clipTitle(clip)}</ExternalLink>
            <small>
              {clips.length > 1 && `${i + 1} / ${clips.length} · `}
              {clip.yt ? `${clip.yt.by} · YouTube` : t('Fertigkeitsclip', 'Skill preview')}
            </small>
          </div>
          {clips.length > 1 && (
            <button type="button" class="icon-button" aria-label={t('Nächster Clip', 'Next clip')} onClick={() => step(1)}>
              <Icon name="right" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
