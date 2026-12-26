import type { RefObject } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fold } from '../catalog/search';
import { Icon } from '../components/Icon';
import { Segments } from '../components/ui';
import { atlas, loadTree, loadTreeTexts, localName } from '../data/store';
import type { Plan, TreeData, TreeTexts } from '../data/types';
import { isEnglish, t } from '../i18n';
import { readPref, writePref } from '../prefs';
import { buildModel, KIND, nodeTexts, pointsAt, type TreeSide } from './model';
import { TreeView, type Camera } from './TreeView';

const MAX_HITS = 8;
const PLAY_STEP = 160;

/** Selbst gewählte Ausschnitte. Sie überstehen den Wechsel von Punkten, Stufe und Sprache. */
type Cameras = Partial<Record<TreeSide, Camera>>;

interface Loaded {
  data: TreeData;
  german?: TreeTexts;
}

const ascendancyLabel = (plan: Plan) => localName(atlas.classes[plan.char].asc.find((a) => a.en === plan.ascendancy)!);

function Tree({ plan, data, german, cameras }: { plan: Plan; cameras: RefObject<Cameras> } & Loaded) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<TreeView | undefined>(undefined);
  const model = useMemo(() => buildModel(data, plan), [data, plan]);
  const texts = useMemo(() => nodeTexts(data, plan, german), [data, plan, german]);
  const [side, setSide] = useState<TreeSide>('main');
  const shownSide = useRef<TreeSide>('main');
  const [position, setPosition] = useState(model ? model.path.main.length - 1 : 0);
  const [picked, setPicked] = useState(0);
  const [query, setQuery] = useState('');
  const [hover, setHover] = useState<{ id: number; x: number; y: number }>();
  const [playing, setPlaying] = useState(false);
  const [large, setLarge] = useState(false);
  const [listed, setListed] = useState(readPref('order') !== '0');
  const order = useRef<HTMLOListElement>(null);
  /** Knoten, zu dem der Baum nach dem nächsten Punktwechsel fährt */
  const target = useRef(0);

  useEffect(() => {
    if (!model) return;
    const tree = new TreeView({
      canvas: canvas.current!, data, model, plan, title: texts.title, onSelect: setPicked,
      onHover: (id, x, y) => setHover(id ? { id, x, y } : undefined),
      onCamera: (camera) => { cameras.current![shownSide.current] = camera; },
    });
    view.current = tree;
    return () => tree.destroy();
  }, [model, texts]);

  useEffect(() => {
    setPicked(0);
    shownSide.current = side;
    view.current?.show(side, position, cameras.current![side]);
    if (target.current) view.current?.select(target.current, true);
    target.current = 0;
  }, [model, texts, side, position]);

  // Lässt den Pfad Punkt für Punkt wachsen.
  const end = model ? model.path[side].length - 1 : 0;
  useEffect(() => {
    if (!playing) return;
    if (position >= end) return setPlaying(false);
    const timer = window.setTimeout(() => setPosition(position + 1), PLAY_STEP);
    return () => window.clearTimeout(timer);
  }, [playing, position, end]);

  // Hält den aktuellen Schritt in der Leiste sichtbar, ohne die Seite zu bewegen.
  useEffect(() => {
    const list = order.current;
    const row = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !row) return;
    const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > list.clientHeight) list.scrollTop += top - list.clientHeight / 3;
  }, [model, side, position, listed, large]);

  const hits = useMemo(() => {
    const words = fold(query).split(' ').filter(Boolean);
    if (!model || fold(query).length < 2) return [];
    return model.ids[side].filter((id) => {
      if (data.nodes[id][2] === KIND.mastery) return false;
      const text = fold(`${texts.title(id)} ${texts.effect(id)}`);
      return words.every((word) => text.includes(word));
    });
  }, [model, texts, side, query]);
  useEffect(() => view.current?.highlight(hits), [hits, model, texts]);

  useEffect(() => {
    if (!large) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setLarge(false);
    document.addEventListener('keydown', close);
    document.documentElement.classList.add('locked');
    return () => {
      document.removeEventListener('keydown', close);
      document.documentElement.classList.remove('locked');
    };
  }, [large]);

  if (!model) return <p class="warning">{t('Der Plan passt nicht zum Passivbaum. Öffne den Plan über PoB 2.', 'This plan does not match the passive tree. Open it in PoB 2.')}</p>;

  const path = model.path[side];
  const last = path.length - 1;
  const current = picked || path[position];
  const at = path.indexOf(current);
  const goTo = (next: number) => {
    setPlaying(false);
    setPosition(next);
  };
  const play = () => {
    if (!playing && position === last) setPosition(0);
    setPlaying(!playing);
  };
  const pointLabel = (id: number) => {
    if (data.nodes[id][3] >= data.questIconStart) {
      return plan.quests?.includes(id) ? t('Questbelohnung im Plan', 'Quest reward in this plan') : t('Weitere Questbelohnung', 'Other quest reward');
    }
    const index = path.indexOf(id);
    return index === 0 ? 'Start' : index > 0 ? `${t('Punkt', 'Point')} ${pointsAt(path, index)}` : t('außerhalb des Pfads', 'not on the path');
  };
  const change = (next: TreeSide) => {
    setPlaying(false);
    setSide(next);
    setPosition(model.path[next].length - 1);
  };
  const jump = (id: number) => {
    setPicked(id);
    view.current?.select(id, true);
  };
  const important = path.filter((id) => [KIND.notable, KIND.keystone].includes(data.nodes[id][2] as 1));
  const reached = important.findLast((id) => path.indexOf(id) <= position);
  const showStep = (id: number) => {
    const index = path.indexOf(id);
    // Am Handy steht die Liste unter dem Baum. Der gewählte Knoten soll trotzdem zu sehen sein.
    const map = canvas.current!;
    if (map.getBoundingClientRect().bottom < window.innerHeight / 3) map.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (index === position) return jump(id);
    target.current = id;
    goTo(index);
  };
  const toggleList = () => {
    writePref('order', listed ? '0' : '1');
    setListed(!listed);
  };
  // Gleichnamige Treffer nur einmal anbieten, Knoten auf dem Pfad zuerst.
  const seen = new Set<string>();
  const offers = [...hits.filter((id) => path.includes(id)), ...hits]
    .filter((id) => !seen.has(texts.title(id)) && seen.add(texts.title(id)))
    .slice(0, MAX_HITS);

  return (
    <div class={`tree ${large ? 'is-large' : ''}`}>
      <div class="controls">
        {model.path.ascendancy.length > 0 && (
          <Segments
            label={t('Ansicht', 'View')} value={side} onChange={change}
            options={[['main', t('Passivbaum', 'Passive tree')], ['ascendancy', ascendancyLabel(plan)]]}
          />
        )}
        <label class="search small">
          <Icon name="search" />
          <input
            type="search" value={query} placeholder={t('Knoten suchen, z. B. Leben', 'Search nodes, e.g. life')}
            aria-label={t('Knoten suchen', 'Search nodes')} onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </label>
        {query && <span class="note" role="status">{hits.length} {t('Treffer', 'matches')}</span>}
        {important.length > 0 && (
          <button type="button" class="button order-toggle" aria-expanded={listed} onClick={toggleList}>
            <Icon name="list" /> {t('Reihenfolge', 'Order')}
          </button>
        )}
      </div>
      {offers.length > 0 && (
        <div class="chips">
          {offers.map((id) => <button type="button" class="chip" key={id} onClick={() => jump(id)}>{texts.title(id)}</button>)}
        </div>
      )}
      <div class={`tree-body ${listed && important.length ? 'with-order' : ''}`}>
        <div class="map">
          <canvas
            ref={canvas} tabIndex={0} role="img"
            aria-label={t('Passivbaum. Zum Zoomen Plus und Minus, zum Verschieben Pfeiltasten verwenden.', 'Passive tree. Use plus and minus to zoom, arrow keys to pan.')}
          />
          {hover && (
            <div
              class={`node-tip ${hover.y < 190 ? 'below' : ''} ${path.includes(hover.id) || plan.quests?.includes(hover.id) ? 'on-path' : ''}`} aria-hidden="true"
              style={{ '--x': `${hover.x}px`, top: `${hover.y}px` }}
            >
              <strong>{texts.title(hover.id)}</strong>
              <p>{texts.effect(hover.id)}</p>
              <small>{pointLabel(hover.id)}</small>
            </div>
          )}
          <div class="map-tools">
            <button type="button" class="icon-button" aria-pressed={large} aria-label={large ? t('Vollbild schließen', 'Exit full screen') : t('Baum vergrößern', 'Enlarge tree')} onClick={() => setLarge(!large)}>
              <Icon name={large ? 'close' : 'expand'} />
            </button>
            <button type="button" class="icon-button" aria-label={t('Einzoomen', 'Zoom in')} onClick={() => view.current?.zoomSmooth(1.5)}><Icon name="plus" /></button>
            <button type="button" class="icon-button" aria-label={t('Auszoomen', 'Zoom out')} onClick={() => view.current?.zoomSmooth(1 / 1.5)}><Icon name="minus" /></button>
            <button type="button" class="icon-button" aria-label={t('Pfad zentrieren', 'Center path')} onClick={() => view.current?.center()}><Icon name="target" /></button>
            <button type="button" class="icon-button" aria-label={t('Gesamter Baum', 'Whole tree')} onClick={() => view.current?.showAll()}><Icon name="globe" /></button>
          </div>
        </div>
        {important.length > 0 && (
          <section class="order" aria-label={t('Wichtige Punkte in Reihenfolge', 'Key nodes in order')}>
            <h3>{t('Der Reihe nach', 'Step by step')}</h3>
            <ol ref={order}>
              {important.map((id) => {
                const index = path.indexOf(id);
                return (
                  <li key={id} class={index <= position ? 'reached' : ''}>
                    <button type="button" aria-current={id === reached ? 'step' : undefined} title={texts.effect(id)} onClick={() => showStep(id)}>
                      <b>{pointsAt(path, index)}</b> {texts.title(id)}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
      <div class="point-slider">
        <button type="button" class="icon-button" disabled={!last} aria-label={playing ? t('Anhalten', 'Pause') : t('Pfad abspielen', 'Play path')} onClick={play}><Icon name={playing ? 'pause' : 'play'} /></button>
        <button type="button" class="icon-button" disabled={position === 0} aria-label={t('Einen Punkt zurück', 'One point back')} onClick={() => goTo(position - 1)}><Icon name="minus" /></button>
        <input
          type="range" min={0} max={last} value={position} disabled={!last}
          aria-label={t('Vergebene Passivpunkte', 'Allocated passive points')} onInput={(e) => goTo(Number(e.currentTarget.value))}
        />
        <button type="button" class="icon-button" disabled={position === last} aria-label={t('Einen Punkt weiter', 'One point forward')} onClick={() => goTo(position + 1)}><Icon name="plus" /></button>
        <output>{pointsAt(path, position)} / {pointsAt(path, last)} {t('Punkte', 'points')}</output>
      </div>
      <div class="node-info" aria-live={playing ? 'off' : 'polite'}>
        <strong>{texts.title(current)}</strong>{' '}
        <small>{pointLabel(current)}</small>
        {at >= 0 && at !== position && <button type="button" class="link" onClick={() => goTo(at)}>{t('Bis hierher zeigen', 'Show path up to here')}</button>}
        <p>{texts.effect(current) || t('Klicke einen Knoten an oder ändere die Punktzahl.', 'Select a node or change the number of points.')}</p>
      </div>
    </div>
  );
}

export function PassiveTree({ plan }: { plan: Plan }) {
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cameras = useRef<Cameras>({});
  const english = isEnglish();

  useEffect(() => {
    let live = true;
    setFailed(false);
    Promise.all([loadTree(plan.char), english ? undefined : loadTreeTexts()])
      .then(([data, german]) => live && setLoaded({ data, german }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [plan.char, english, attempt]);

  if (failed) {
    return (
      <p class="warning">
        {t('Der Baum konnte nicht geladen werden.', 'Could not load the tree.')}{' '}
        <button type="button" class="button" onClick={() => setAttempt(attempt + 1)}>{t('Erneut versuchen', 'Try again')}</button>
      </p>
    );
  }
  if (!loaded || loaded.data.char !== plan.char) return <div class="map loading" aria-busy="true" />;
  return <Tree key={plan.xml} plan={plan} cameras={cameras} {...loaded} />;
}
