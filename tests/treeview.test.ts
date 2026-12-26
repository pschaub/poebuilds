import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BuildFile, ClassId, TreeData } from '../src/data/types';
import { buildModel, KIND, nodeTexts, type TreeModel } from '../src/tree/model';
import { TreeView, type Camera } from '../src/tree/TreeView';
import { publicFile } from './setup';

const json = <T,>(path: string) => JSON.parse(readFileSync(publicFile(path), 'utf8')) as T;
const load = (char: ClassId, id: string, level = 90) => {
  const data = json<TreeData>(`data/trees/${char}.json`);
  const plan = json<BuildFile>(`data/builds/${id}.json`).plans[level];
  return { data, plan, model: buildModel(data, plan)! };
};
const druid = load('Druid', 'totem');

type Call = [name: string, ...args: unknown[]];
/** Zeichenfläche, die jeden Aufruf mitschreibt */
function recorder() {
  const calls: Call[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (own, name: string) => own[name] ?? ((...args: unknown[]) => {
      calls.push([name, ...args]);
      return name === 'measureText' ? { width: 80 } : undefined;
    }),
    set: (own, name: string, value) => {
      own[name] = value;
      calls.push([`${name}=`, value]);
      return true;
    },
  });
  return { ctx, calls, of: (name: string) => calls.filter(([n]) => n === name) };
}

let frames: FrameRequestCallback[] = [];
let resized: (() => void)[] = [];
let images: HTMLImageElement[] = [];
let naturalWidth = 0;
let now = 0;
let still = false;
const flush = () => frames.splice(0).forEach((run) => run(now));
/** Lässt die weiche Fahrt bis zum Ende laufen. */
const settle = () => {
  for (now += 1000; frames.length;) flush();
};

beforeEach(() => {
  frames = [];
  resized = [];
  images = [];
  naturalWidth = 0;
  still = false;
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  vi.stubGlobal('ResizeObserver', class {
    constructor(run: () => void) { resized.push(run); }
    observe() {}
    disconnect() { resized = []; }
  });
  vi.stubGlobal('Image', function () {
    const image = { onload: null, src: '', get naturalWidth() { return naturalWidth; } } as unknown as HTMLImageElement;
    images.push(image);
    return image;
  });
  vi.stubGlobal('matchMedia', () => ({ matches: still }));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function view({ data, plan, model }: { data: TreeData; plan: BuildFile['plans'][number]; model: TreeModel } = druid, size = [800, 600]) {
  const canvas = document.body.appendChild(document.createElement('canvas'));
  const box = { width: size[0], height: size[1] };
  Object.defineProperties(canvas, { clientWidth: { get: () => box.width }, clientHeight: { get: () => box.height } });
  canvas.setPointerCapture = vi.fn();
  const paper = recorder();
  canvas.getContext = (() => paper.ctx) as never;
  const onSelect = vi.fn();
  const onHover = vi.fn();
  let camera: Camera | undefined;
  const tree = new TreeView({ canvas, data, model, plan, title: (id) => `Knoten ${id}`, onSelect, onHover, onCamera: (c) => { camera = c; } });
  const fire = (type: string, x = 0, y = 0, more: object = {}) => {
    const Kind = type === 'wheel' ? WheelEvent : type === 'dblclick' ? MouseEvent : PointerEvent;
    const event = new Kind(type, { clientX: x, clientY: y, cancelable: true, pointerId: 1, pointerType: 'mouse', ...more } as never);
    canvas.dispatchEvent(event);
    return event;
  };
  const key = (name: string, more: object = {}) => {
    const event = new KeyboardEvent('keydown', { key: name, cancelable: true, ...more });
    canvas.dispatchEvent(event);
    return event;
  };
  return { tree, canvas, box, paper, onSelect, onHover, fire, key, camera: () => camera };
}
/** Stellt einen Knoten genau in die Mitte. */
const focus = (v: ReturnType<typeof view>, id: number, zoom = 0.5) => {
  const [x, y] = druid.data.nodes[id];
  v.tree.show('ascendancy', 0);
  v.tree.show('main', 113, { x, y, zoom });
  settle();
  v.paper.calls.length = 0;
};
const notable = druid.model.path.main.find((id) => druid.data.nodes[id][2] === KIND.notable)!;

describe('Zeichnen', () => {
  it('zeichnet Verbindungen, Knoten und den Namen des gewählten Punkts', () => {
    const v = view();
    v.tree.show('main', 113);
    flush();
    expect(v.paper.of('stroke').length).toBeGreaterThan(100);
    expect(v.paper.of('fillText').map(([, text]) => text)).toEqual([`Knoten ${druid.model.path.main[113]}`]);
    // Ohne geladene Bilder entstehen Ringe statt Rahmen.
    expect(v.paper.of('drawImage')).toHaveLength(0);
  });

  it('zeichnet neu, sobald Bilder geladen sind', () => {
    const v = view();
    v.tree.show('main', 113);
    settle();
    naturalWidth = 100;
    images[0].onload!(new Event('load'));
    expect(frames).toHaveLength(1);
    v.tree.zoom(6);
    flush();
    expect(v.paper.of('drawImage').length).toBeGreaterThan(10);
  });

  it('zeigt Aszendenz, Attribute und gewählte Aszendenzknoten', () => {
    naturalWidth = 100;
    const v = view();
    v.tree.show('ascendancy', druid.model.path.ascendancy.length - 1);
    flush();
    expect(v.paper.of('drawImage').length).toBeGreaterThan(5);
    v.tree.zoom(0.02);
    flush();
  });

  it('zeichnet erworbene Questbelohnungen auch am Pfadanfang aus dem lokalen Bild', () => {
    naturalWidth = 100;
    const v = view();
    const id = druid.plan.quests!.find((node) => druid.data.nodes[node][3] === druid.data.questIconStart)!;
    const [x, y, , symbol] = druid.data.nodes[id];
    v.tree.show('main', 0, { x, y, zoom: 1 });
    flush();
    const image = images.find((img) => img.src === 'art/quest-rewards.webp');
    expect(image).toBeDefined();
    expect(v.paper.of('drawImage')).toContainEqual(['drawImage', image, ...druid.data.icons[symbol],
      expect.any(Number), expect.any(Number), expect.any(Number), expect.any(Number)]);
    expect(v.paper.of('fillStyle=')).toContainEqual(['fillStyle=', '#ffcb70']);
  });

  it('kommt ohne Aszendenz aus', () => {
    const early = load('Druid', 'totem', 6);
    const v = view(early);
    v.tree.show('main', 3);
    flush();
    expect(v.paper.of('stroke').length).toBeGreaterThan(0);
    expect(early.model.path.ascendancy).toEqual([]);
    v.tree.show('ascendancy', 0);
    expect(v.camera()).toBeUndefined();
  });

  it('hebt Treffer der Suche hervor', () => {
    const v = view();
    focus(v, notable);
    const other = druid.model.ids.main.find((id) => {
      const [x, y, kind] = druid.data.nodes[id];
      const [nx, ny] = druid.data.nodes[notable];
      return id !== notable && kind === KIND.small && Math.hypot(x - nx, y - ny) < 500;
    })!;
    v.tree.select(notable);
    v.tree.highlight([other, notable]);
    flush();
    expect(v.paper.of('strokeStyle=').map(([, color]) => color)).toEqual(expect.arrayContaining(['#c9a4ff', '#8cfff3']));
  });

  it('zeigt mit einem Pfeil am Rand, wo der gewählte Punkt liegt', () => {
    const v = view();
    focus(v, notable);
    expect(v.paper.of('rotate')).toHaveLength(0);
    v.tree.select(notable);
    for (const [key, steps] of [['ArrowRight', 12], ['ArrowDown', 12]] as const) for (let i = 0; i < steps; i++) v.key(key);
    flush();
    expect(v.paper.of('rotate')).toHaveLength(1);
    expect(v.paper.of('fillText')).toHaveLength(0);
    // Auch genau auf gleicher Höhe zeigt er zur Seite.
    const [x, y] = druid.data.nodes[notable];
    focus(v, notable);
    v.tree.show('ascendancy', 0);
    v.tree.show('main', 113, { x: x - 5000, y, zoom: 0.5 });
    v.tree.select(notable);
    flush();
    expect(v.paper.of('rotate')).toEqual([['rotate', 0]]);
  });

  it('beschriftet Punkte am oberen Rand darunter', () => {
    const v = view();
    const [x, y0] = druid.data.nodes[notable];
    v.tree.show('main', 113, { x, y: y0 + 260 / 0.5, zoom: 0.5 });
    v.tree.select(notable);
    flush();
    const y = v.paper.of('fillText')[0][3] as number;
    expect(y).toBeGreaterThan(60);
  });

  it('zeichnet nach einer Größenänderung sofort und behält den eigenen Ausschnitt', () => {
    const v = view();
    v.tree.show('main', 113);
    settle();
    v.paper.calls.length = 0;
    resized[0]();
    expect(v.paper.calls).toHaveLength(0);
    v.box.width = 500;
    resized[0]();
    expect(v.canvas.width).toBe(500);
    expect(v.paper.of('clearRect')).toHaveLength(1);
    v.tree.zoom(2);
    const own = v.camera();
    v.box.width = 700;
    resized[0]();
    expect(v.camera()).toEqual(own);
  });

  it('verträgt eine Fläche ohne Größe und ohne Zeichenkontext', () => {
    const v = view(druid, [0, 0]);
    v.tree.show('main', 5);
    expect(() => settle()).not.toThrow();
    const canvas = document.createElement('canvas');
    const tree = new TreeView({ canvas, ...druid, title: String, onSelect() {}, onCamera() {} });
    tree.show('main', 5);
    expect(() => settle()).not.toThrow();
  });
});

describe('Bedienung des Baums', () => {
  it('fährt weich zum Ziel, bei reduzierter Bewegung sofort', () => {
    const v = view();
    v.tree.show('main', 113);
    settle();
    v.tree.select(notable, true);
    flush();
    now += 100;
    flush();
    expect(frames).toHaveLength(1);
    settle();
    expect(frames).toHaveLength(0);
    still = true;
    v.tree.center();
    flush();
    expect(frames).toHaveLength(0);
  });

  it('zeigt auf Wunsch den ganzen Baum', () => {
    const v = view();
    v.tree.show('main', 10);
    v.tree.zoom(1);
    const near = v.camera()!.zoom;
    v.tree.showAll();
    expect(v.camera()!.zoom).toBeLessThan(near);
  });

  it('zoomt mit dem Mausrad und gibt am Anschlag das Scrollen frei', () => {
    const v = view();
    v.tree.show('main', 113);
    const before = v.fire('wheel', 400, 300, { deltaY: -100 });
    expect(before.defaultPrevented).toBe(true);
    for (let i = 0; i < 30; i++) v.fire('wheel', 400, 300, { deltaY: -500 });
    expect(v.fire('wheel', 400, 300, { deltaY: -100 }).defaultPrevented).toBe(false);
    for (let i = 0; i < 30; i++) v.fire('wheel', 400, 300, { deltaY: 500 });
    expect(v.fire('wheel', 400, 300, { deltaY: 100 }).defaultPrevented).toBe(false);
  });

  it('wählt per Klick, zeigt Hinweise beim Zeigen und verschiebt beim Ziehen', () => {
    const v = view();
    focus(v, notable);
    v.fire('pointermove', 400, 300);
    expect(v.onHover).toHaveBeenLastCalledWith(notable, 400, 300);
    expect(v.canvas.style.cursor).toBe('pointer');
    flush();
    expect(v.paper.of('fillText')).toHaveLength(0);
    v.fire('pointerleave');
    expect(v.onHover).toHaveBeenLastCalledWith(0, 0, 0);
    v.fire('pointermove', 400, 300, { pointerType: 'touch' });
    expect(v.onHover).toHaveBeenLastCalledWith(0, 0, 0);

    v.fire('pointerdown', 400, 300);
    v.fire('pointermove', 401, 300);
    v.fire('pointerup', 400, 300);
    expect(v.onSelect).toHaveBeenLastCalledWith(notable);

    v.onSelect.mockClear();
    v.fire('pointerdown', 400, 300);
    v.fire('pointermove', 440, 300);
    v.fire('pointerup', 440, 300);
    expect(v.onSelect).not.toHaveBeenCalled();
    expect(v.camera()!.x).toBeCloseTo(druid.data.nodes[notable][0] - 40 / 0.5);
  });

  it('zoomt mit zwei Fingern, ein dritter stört nicht', () => {
    const v = view();
    focus(v, notable);
    const touch = (pointerId: number) => ({ pointerId, pointerType: 'touch' });
    v.fire('pointerdown', 300, 300, touch(1));
    v.fire('pointerdown', 500, 300, touch(2));
    v.fire('pointermove', 700, 300, touch(2));
    expect(v.camera()!.zoom).toBeCloseTo(1);
    v.fire('pointerdown', 100, 100, touch(3));
    v.fire('pointermove', 120, 100, touch(3));
    expect(v.camera()!.zoom).toBeCloseTo(1);
    for (const id of [1, 2, 3]) v.fire('pointercancel', 0, 0, touch(id));
    v.fire('pointerup', 300, 300, touch(1));
    expect(v.onSelect).not.toHaveBeenCalled();
  });

  it('zoomt per Doppelklick nur auf freier Fläche', () => {
    const v = view();
    focus(v, notable);
    v.fire('dblclick', 400, 300);
    expect(v.camera()).toBeUndefined();
    const v2 = view();
    v2.tree.show('main', 113, { x: 1e6, y: 1e6, zoom: 0.5 });
    settle();
    v2.fire('dblclick', 400, 300);
    expect(v2.camera()!.zoom).toBeCloseTo(0.9);
  });

  it('findet auch in der Aszendenz den nächsten Knoten', () => {
    const v = view();
    const id = druid.model.path.ascendancy.at(-1)!;
    const [x, y] = druid.data.nodes[id];
    v.tree.show('ascendancy', 1, { x, y, zoom: 0.4 });
    settle();
    v.fire('pointerdown', 400, 300);
    v.fire('pointerup', 400, 300);
    expect(v.onSelect).toHaveBeenLastCalledWith(id);
  });

  it('lässt sich mit der Tastatur bedienen', () => {
    const v = view();
    focus(v, notable);
    v.tree.zoom(1);
    const start = v.camera()!;
    for (const name of ['+', '-', '=', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) expect(v.key(name).defaultPrevented, name).toBe(true);
    expect(v.camera()!.zoom).toBeCloseTo(start.zoom * 1.4 * 0.7 * 1.4);
    expect(v.key('+', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(v.key('x').defaultPrevented).toBe(false);
    v.key('Home');
    expect(v.camera()).toBeUndefined();
  });

  it('räumt nach dem Schließen auf', () => {
    const v = view();
    v.tree.show('main', 113);
    v.tree.destroy();
    v.key('+');
    expect(v.camera()).toBeUndefined();
    expect(frames).toHaveLength(0);
    expect(images.every((image) => image.onload === null)).toBe(true);
  });
});

describe('Baumdaten', () => {
  it('lehnt Pläne ab, die nicht zum Baum passen', () => {
    const { data, plan } = druid;
    expect(buildModel(data, { ...plan, char: 'Witch' })).toBeUndefined();
    expect(buildModel(data, { ...plan, root: 1 })).toBeUndefined();
    expect(buildModel(data, { ...plan, seq: [999999999] })).toBeUndefined();
    expect(buildModel(data, { ...plan, asc: [1] })).toBeUndefined();
    expect(buildModel(data, { ...plan, asc: [...plan.asc!, 1] })).toBeUndefined();
    expect(buildModel(data, { ...plan, seq: undefined })!.path.main).toEqual([plan.root]);
  });

  it('zeigt bei jeder Klasse nur eine Variante je Platz', () => {
    let variants = 0;
    for (const style of json<{ styles: { id: string; c: ClassId }[] }>('data/atlas.json').styles) {
      const { data, plan, model } = load(style.c, style.id);
      variants += Object.keys(plan.variants ?? {}).length;
      const shown = new Map<number, Set<number>>();
      for (const id of model.ids.ascendancy) {
        if (!data.variants[id]) continue;
        const [slot, variant] = data.variants[id];
        shown.set(slot, (shown.get(slot) ?? new Set()).add(variant));
      }
      for (const chosen of shown.values()) expect(chosen.size, style.id).toBe(1);
    }
    expect(variants).toBeGreaterThan(0);
  });

  it('zeigt die Variante, die im Pfad steht', () => {
    const { data, plan } = load('Duelist', 'bleed-and-finish');
    const id = Object.keys(data.variants).map(Number).find((n) => data.nodes[n][6] === plan.ascendancy && data.variants[n][1] > 0)!;
    const model = buildModel(data, { ...plan, asc: [plan.asc![0], id], variants: undefined })!;
    expect(model.ids.ascendancy).toContain(id);
    expect(model.ids.ascendancy.filter((n) => data.variants[n]?.[0] === data.variants[id][0]).every((n) => data.variants[n][1] === data.variants[id][1])).toBe(true);
  });

  it('nennt gewählte Attribute in beiden Sprachen', () => {
    const { data, plan } = druid;
    const id = Number(Object.keys(plan.attr!)[0]);
    const german = nodeTexts(data, plan, json('data/trees/de.json'));
    const english = nodeTexts(data, plan, undefined);
    expect(german.title(id)).toMatch(/Stärke|Geschick|Intelligenz/);
    expect(german.effect(id)).toMatch(/^\+5 /);
    expect(english.title(id)).toMatch(/Strength|Dexterity|Intelligence/);
    expect(english.title(notable)).not.toBe(german.title(notable));
  });
});

/** Kleiner Baum mit runden Zahlen: jede Knotenart, gerade und gebogene Linien. */
function smallTree() {
  const picture = (x: number) => [x, 0, 100, 100] as [number, number, number, number];
  const data: TreeData = {
    char: 'Druid', art: 'druid.webp', base: { root: 1, x: 0, y: 0, rect: picture(0) },
    ascendancies: { Shaman: { root: 11, x: 1000, y: 0, rect: picture(100) } },
    requires: { 8: [3], 9: [4] }, variants: { 13: [1, 0], 14: [1, 1] },
    nodes: {
      1: [0, 0, KIND.start, 0, 0, 0, ''], 2: [200, 0, KIND.small, 1, 0, 0, ''], 3: [400, 0, KIND.notable, 2, 0, 0, ''],
      4: [400, 300, KIND.keystone, 3, 0, 0, ''], 5: [200, 300, KIND.socket, 4, 0, 0, ''], 6: [200, 150, KIND.mastery, 5, 0, 0, ''],
      7: [0, 300, KIND.small, 6, 0, 0, ''], 8: [600, 0, KIND.small, 6, 0, 0, 'U'], 9: [600, 300, KIND.small, 6, 0, 0, 'U'],
      11: [1000, 0, KIND.ascendancy, 0, 0, 0, 'Shaman'], 12: [1200, 0, KIND.notable, 7, 0, 0, 'Shaman'],
      13: [1000, 200, KIND.small, 8, 0, 0, 'Shaman'], 14: [1000, 200, KIND.small, 9, 0, 0, 'Shaman'], 15: [1200, 200, KIND.small, 9, 0, 0, 'Other'],
    },
    edges: [[1, 2, 0], [2, 3, 125], [3, 4, -250], [4, 5, 50], [5, 7, 100], [3, 8, 0], [11, 12, 0], [11, 14, 0], [12, 15, 0]],
    icons: Array.from({ length: 12 }, (_, i) => [i * 10, 0, 10, 10]), questIconStart: 12, strings: [''], attrs: { str: 10, dex: 11, int: 11 },
    frames: Object.fromEntries([
      'PSSkillFrame', 'PSSkillFrameActive', 'NotableFrameAllocated', 'NotableFrameUnallocated', 'KeystoneFrameAllocated', 'KeystoneFrameUnallocated',
      'JewelFrameAllocated', 'JewelFrameUnallocated', 'AscendancyMiddle', 'AscendancyFrameNotableAllocated', 'AscendancyFrameNotableUnallocated',
      'AscendancyFrameNormalAllocated', 'AscendancyFrameNormalUnallocated',
    ].map((name, i) => [name, [0, (i + 1) * 10, 10, 10]])),
  };
  const plan = { char: 'Druid', root: 1, ascendancy: 'Shaman', seq: [2, 3, 4], asc: [11, 14], attr: { 2: 'str' } } as unknown as BuildFile['plans'][number];
  return { data, plan, model: buildModel(data, plan)! };
}
/** Alle Zeichenschritte als kurze Zeilen */
const drawing = (v: ReturnType<typeof view>) => v.paper.calls.map((call) => call.map((part) =>
  typeof part === 'number' ? Math.round(part * 100) / 100 + 0 : typeof part === 'object' ? (part as HTMLImageElement).src.split('/').at(-1) : part).join(' '));

describe('Kleiner Baum', () => {
  /** Zeigt den kleinen Baum mit fester Kamera und leert die Aufzeichnung. */
  const fixed = (side: 'main' | 'ascendancy', position: number, camera: Camera, size = [800, 600]) => {
    const tree = smallTree();
    const v = view(tree, size);
    v.tree.show(side, position, camera);
    flush();
    return v;
  };
  const redraw = (v: ReturnType<typeof view>) => {
    v.paper.calls.length = 0;
    flush();
    return drawing(v);
  };
  /** Kamera nach einer Bedienung, auf Hundertstel gerundet */
  const seen = (v: ReturnType<typeof view>) => {
    const { x, y, zoom } = v.camera()!;
    return [x, y, zoom].map((n) => Math.round(n * 1e4) / 1e4 + 0);
  };

  it('zeigt nur erreichbare Knoten und die gewählte Variante', () => {
    const { model, data, plan } = smallTree();
    expect(model.ids).toEqual({ main: [1, 2, 3, 4, 5, 6, 7, 8, 9], ascendancy: [11, 12, 14] });
    expect(model.links.main.map(([a, b]) => [a, b])).toEqual([[1, 2], [2, 3], [3, 4], [4, 5], [5, 7], [3, 8]]);
    expect(model.links.ascendancy.map(([a, b]) => [a, b])).toEqual([[11, 12], [11, 14]]);
    expect(buildModel(data, { ...plan, seq: [2] })!.ids.main).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(buildModel(data, { ...plan, seq: [2, 6] })).toBeUndefined();
    expect(buildModel(data, { ...plan, seq: [8] })!.ids.main).toContain(8);
    expect(buildModel(data, { ...plan, seq: [12] })).toBeUndefined();
    expect(buildModel(data, { ...plan, asc: [11], variants: { 1: 0 } })!.ids.ascendancy).toEqual([11, 12, 13]);
    expect(buildModel(data, { ...plan, asc: [11] })!.ids.ascendancy).toEqual([11, 12, 13]);
    expect(buildModel(data, { ...plan, asc: [12] })).toBeUndefined();
    expect(buildModel(data, { ...plan, asc: [11], ascendancy: 'Other' })).toBeUndefined();
    expect(buildModel(data, { ...plan, asc: undefined })!.ids.ascendancy).toEqual([]);
  });

  it.each([
    ['Baum ohne Bilder', 0, 'main', 2, { x: 300, y: 150, zoom: 0.5 }],
    ['Baum mit Bildern', 10, 'main', 2, { x: 300, y: 150, zoom: 0.5 }],
    ['Baum ganz klein', 10, 'main', 2, { x: 300, y: 150, zoom: 0.03 }],
    ['Aszendenz mit Bildern', 10, 'ascendancy', 1, { x: 1100, y: 100, zoom: 0.8 }],
    ['Aszendenz ohne Bilder', 0, 'ascendancy', 0, { x: 1100, y: 100, zoom: 0.8 }],
  ] as const)('zeichnet wie in der Vorlage: %s', (_, loaded, side, position, camera) => {
    naturalWidth = loaded;
    expect(drawing(fixed(side, position, camera))).toMatchSnapshot();
  });

  it('biegt Linien so, dass sie an beiden Knoten enden', () => {
    const v = fixed('main', 0, { x: 300, y: 150, zoom: 0.5 });
    const ends: number[][] = [];
    // Kreisbögen der Verbindungen, erkennbar an der Angabe der Richtung
    for (const [, x, y, r, from, to, left] of v.paper.of('arc').filter((call) => call.length === 7) as unknown as [string, number, number, number, number, number, boolean][]) {
      ends.push([x + r * Math.cos(from), y + r * Math.sin(from), x + r * Math.cos(to), y + r * Math.sin(to), Number(left)].map(Math.round));
      expect(Math.abs(to - from) % (Math.PI * 2)).toBeGreaterThan(0);
    }
    // Lage im Bild: (Knoten − Kamera) · 0,5 + Mitte
    expect(ends).toEqual([[350, 225, 450, 225, 1], [450, 225, 450, 375, 0], [350, 375, 250, 375, 1]]);
    // Zu weit entfernte Knoten verbindet eine Gerade (4–5: 200 lang, Radius nur 50).
    expect(v.paper.of('lineTo')).toContainEqual(['lineTo', 350, 375]);
  });

  it('hebt Auswahl, Treffer und den Knoten unter der Maus verschieden hervor', () => {
    const v = fixed('main', 1, { x: 300, y: 150, zoom: 0.02 });
    v.tree.highlight([3, 2]);
    v.fire('pointermove', 398, 303);
    expect(v.onHover).toHaveBeenCalled();
    expect(redraw(v)).toMatchSnapshot();
  });

  it('lässt weg, was weit außerhalb liegt', () => {
    // Knoten 2 liegt genau auf dem Rand der Zugabe von 100, Knoten 1 darüber hinaus.
    const drawn = (x: number, y: number) => new Set(fixed('main', 0, { x, y, zoom: 1 }).paper.of('arc').filter((call) => call.length === 6).map(([, ax, ay]) => `${ax},${ay}`));
    expect(drawn(700, 0)).toContain('-100,300');
    expect(drawn(701, 0)).not.toContain('-101,300');
    expect(drawn(-300, 0)).toContain('900,300');
    expect(drawn(-301, 0)).not.toContain('901,300');
    expect(drawn(200, 400)).toContain('400,-100');
    expect(drawn(200, 401)).not.toContain('400,-101');
    expect(drawn(200, -400)).toContain('400,700');
    expect(drawn(200, -401)).not.toContain('400,701');
  });

  it('lässt auch Linien weg, die weit außerhalb liegen', () => {
    const from = (x: number, y: number) => fixed('main', 0, { x, y, zoom: 1 }).paper.of('moveTo').map(([, ax, ay]) => `${ax},${ay}`);
    // 4–5 und 5–7 laufen waagrecht auf y = 300, 3–8 auf y = 0.
    expect(from(1120, 0)).toContain('-320,300');
    expect(from(1121, 0)).not.toContain('-321,300');
    expect(from(-120, 0)).toContain('920,300');
    expect(from(-121, 0)).not.toContain('921,300');
    expect(from(500, 720)).toContain('300,-120');
    expect(from(500, 721)).not.toContain('300,-121');
    expect(from(500, -420)).toContain('300,720');
    expect(from(500, -421)).not.toContain('300,721');
  });

  it('setzt Beschriftung und Pfeil an den richtigen Rand', () => {
    const text = (x: number, y: number) => {
      const v = fixed('main', 0, { x, y, zoom: 1 });
      return [v.paper.of('fillRect')[0]?.slice(1), v.paper.of('fillText')[0]?.slice(1), v.paper.of('translate')[0]?.slice(1).map((n) => Math.round(n as number)), v.paper.of('rotate')[0]?.[1]];
    };
    // Gewählt ist Knoten 1 bei 0/0, der Text ist 80 breit.
    expect(text(0, 0)).toEqual([[351, 250, 98, 25], ['Knoten 1', 400, 267, 88], undefined, undefined]);
    expect(text(390, 0)[0]).toEqual([6, 250, 98, 25]);
    expect(text(-390, 0)[0]).toEqual([696, 250, 98, 25]);
    expect(text(0, 245)[0]).toEqual([351, 5, 98, 25]);
    expect(text(0, 246)[0]).toEqual([351, 80, 98, 25]);
    // Genau auf dem Rand gilt er als außerhalb.
    expect(text(400, 0)).toEqual([undefined, undefined, [22, 300], Math.PI]);
    expect(text(-400, 0)).toEqual([undefined, undefined, [778, 300], 0]);
    expect(text(0, 300)).toEqual([undefined, undefined, [400, 22], -Math.PI / 2]);
    expect(text(0, -300)).toEqual([undefined, undefined, [400, 578], Math.PI / 2]);
    expect(text(-1000, -1000)[2]).toEqual([678, 578]);
    const narrow = fixed('main', 0, { x: 0, y: 0, zoom: 1 }, [100, 600]);
    expect(narrow.paper.of('fillRect')[0]).toEqual(['fillRect', 11, 250, 78, 25]);
  });

  it('passt den Ausschnitt an Pfad, Baum und Aszendenz an', () => {
    const tree = smallTree();
    const v = view(tree);
    v.tree.show('main', 3);
    // Pfad: 400 × 300, dazu 290 Rand. Höchstens Zoom 0,62.
    v.tree.zoom(1);
    expect(seen(v)).toEqual([225.8065, 150, 0.62]);
    v.box.width = 435;
    v.tree.center();
    resized[0]();
    v.tree.zoom(1);
    expect(seen(v)).toEqual([232, 150, 0.5]);
    v.box.width = 800;
    v.box.height = 363;
    v.tree.center();
    resized[0]();
    v.tree.showAll();
    expect(seen(v)).toEqual([332, 150, 0.5]);
    v.tree.show('ascendancy', 0);
    v.tree.zoom(1);
    // Die ganze Aszendenz, auch wenn erst ein Punkt vergeben ist
    expect(seen(v).slice(0, 2)).toEqual([1126.5763, 100]);
  });

  it('zoomt um den Punkt unter der Maus und schiebt im Maß des Zooms', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.fire('wheel', 600, 200, { deltaY: -100 });
    const [x, y, zoom] = seen(v);
    expect(zoom).toBeCloseTo(0.5 * Math.exp(0.25), 3);
    // Unter der Maus lag 400/−200 und liegt es noch.
    expect([x + 200 / zoom, y - 100 / zoom].map(Math.round)).toEqual([400, -200]);
    const w = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    w.fire('wheel', 400, 300, { deltaY: 1000 });
    expect(seen(w)[2]).toBeCloseTo(0.5 * Math.exp(-0.45), 3);
    for (const [name, expected] of [['ArrowRight', [120, 0]], ['ArrowDown', [120, 120]], ['ArrowLeft', [0, 120]], ['ArrowUp', [0, 0]]] as const) {
      const k = name === 'ArrowRight' ? fixed('main', 0, { x: 0, y: 0, zoom: 0.5 }) : last;
      k.key(name);
      expect(seen(k).slice(0, 2), name).toEqual(expected);
      last = k;
    }
  });
  let last: ReturnType<typeof view>;

  it('begrenzt den Zoom auf beiden Seiten', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 1.35 });
    expect(v.fire('wheel', 400, 300, { deltaY: -1 }).defaultPrevented).toBe(false);
    v.tree.zoom(5);
    expect(seen(v)[2]).toBe(1.35);
    v.tree.zoom(0.0001);
    expect(seen(v)[2]).toBe(0.006);
    expect(v.fire('wheel', 400, 300, { deltaY: 1 }).defaultPrevented).toBe(false);
    expect(v.fire('wheel', 400, 300, { deltaY: -1 }).defaultPrevented).toBe(true);
  });

  it('fährt anfangs schnell und dann immer langsamer zum Ziel', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.tree.select(4, true);
    flush();
    now += 130;
    // Nach der halben Zeit sind 7/8 der Strecke geschafft: 350/262,5. Knoten 1 liegt entsprechend links oben.
    v.paper.calls.length = 0;
    flush();
    expect(v.paper.of('moveTo')[0]).toEqual(['moveTo', 400 - 350 * 0.5, 300 - 262.5 * 0.5]);
    now += 130;
    v.paper.calls.length = 0;
    flush();
    expect(v.paper.of('moveTo')[0]).toEqual(['moveTo', 200, 150]);
    expect(frames).toHaveLength(0);
    // Auch der Zoom gleitet, gemessen am Abstand von Knoten 1 zu Knoten 2.
    v.tree.zoomSmooth(2);
    flush();
    now += 130;
    v.paper.calls.length = 0;
    flush();
    const [[, x1], [, x2]] = v.paper.of('moveTo') as [string, number][];
    expect((x2 - x1) / 200).toBeCloseTo(0.5 * 2 ** 0.875);
  });

  it('geht beim Suchen aus der Gesamtansicht näher heran, behält aber einen eigenen Zoom', () => {
    const v = view(smallTree(), [120, 120]);
    v.tree.show('main', 3);
    v.tree.select(3, true);
    expect(seen(v)).toEqual([400, 0, 0.33]);
    v.tree.zoom(0.1);
    v.tree.select(2, true);
    expect(seen(v)).toEqual([200, 0, 0.033]);
    const near = fixed('main', 0, { x: 0, y: 0, zoom: 1 });
    near.tree.center();
    near.tree.select(3, true);
    expect(seen(near)).toEqual([400, 0, 0.62]);
  });

  it('trifft den nächsten Knoten in Reichweite, aber keine Mastery', () => {
    const v = fixed('main', 0, { x: 300, y: 150, zoom: 0.5 });
    const at = (x: number, y: number) => {
      v.onSelect.mockClear();
      v.fire('pointerdown', x, y);
      v.fire('pointerup', x, y);
      return v.onSelect.mock.calls[0]?.[0];
    };
    // Klein: 34 · 0,5 = 17, alle anderen: 60 · 0,5 = 30
    expect([at(350, 225), at(367, 225), at(368, 225)]).toEqual([2, 2, undefined]);
    expect([at(480, 225), at(481, 225)]).toEqual([3, undefined]);
    expect(at(350, 300)).toBeUndefined();
    const far = fixed('main', 0, { x: 0, y: 0, zoom: 0.02 });
    const near = (x: number) => { far.onSelect.mockClear(); far.fire('pointerdown', x, 300); far.fire('pointerup', x, 300); return far.onSelect.mock.calls[0]?.[0]; };
    // Weit herausgezoomt zählt der nächste, mindestens 11 Pixel weit.
    expect([near(401), near(403), near(389), near(388)]).toEqual([1, 2, 1, undefined]);
    const asc = fixed('ascendancy', 0, { x: 1000, y: 0, zoom: 0.5 });
    asc.fire('pointermove', 445, 300);
    expect(asc.onHover).toHaveBeenLastCalledWith(11, 400, 300);
    asc.fire('pointermove', 446, 300);
    expect(asc.onHover).toHaveBeenLastCalledWith(0, 0, 0);
  });

  it('rechnet die Lage der Zeichenfläche auf der Seite heraus', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.canvas.getBoundingClientRect = () => ({ left: 50, top: 20 }) as DOMRect;
    v.fire('pointermove', 450, 320);
    expect(v.onHover).toHaveBeenLastCalledWith(1, 400, 300);
  });

  it('unterscheidet Klick, Ziehen und zwei Finger', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    // Bis 3 Pixel bleibt es ein Klick.
    v.fire('pointerdown', 400, 300);
    v.fire('pointermove', 403, 300);
    v.fire('pointerup', 403, 300);
    expect(v.onSelect).toHaveBeenLastCalledWith(1);
    expect(v.camera()).toBeUndefined();
    expect(v.canvas.setPointerCapture).toHaveBeenCalledWith(1);
    v.fire('pointerdown', 400, 300);
    v.fire('pointermove', 410, 320);
    v.fire('pointermove', 420, 320);
    expect(seen(v)).toEqual([-40, -40, 0.5]);
    v.fire('pointerup', 420, 320);

    const two = fixed('main', 0, { x: 0, y: 0, zoom: 0.25 });
    const finger = (pointerId: number) => ({ pointerId, pointerType: 'touch' });
    two.fire('pointerdown', 400, 300, finger(1));
    two.fire('pointerdown', 400, 400, finger(2));
    two.fire('pointermove', 400, 500, finger(2));
    // Doppelter Abstand, doppelter Zoom um die Mitte 400/400
    expect(seen(two)).toEqual([0, 200, 0.5]);
    two.fire('pointerup', 400, 500, finger(2));
    two.fire('pointerup', 400, 300, finger(1));
    expect(two.onSelect).not.toHaveBeenCalled();
    // Danach zählt ein einzelner Finger wieder als Klick.
    two.tree.show('ascendancy', 0);
    two.tree.show('main', 0, { x: 0, y: 0, zoom: 0.5 });
    flush();
    two.fire('pointerdown', 400, 300, finger(1));
    two.fire('pointerup', 400, 300, finger(1));
    expect(two.onSelect).toHaveBeenCalledWith(1);
  });

  it('zeichnet auf scharfen Bildschirmen feiner, aber höchstens doppelt', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    expect([v.canvas.width, v.canvas.height]).toEqual([1600, 1200]);
    expect(v.paper.of('setTransform')).toEqual([['setTransform', 2, 0, 0, 2, 0, 0]]);
    vi.stubGlobal('devicePixelRatio', 1);
  });

  it('zeichnet nach jeder Änderung genau einmal neu', () => {
    const v = fixed('main', 1, { x: 300, y: 150, zoom: 0.5 });
    const steps: [string, () => void][] = [
      ['Punkt', () => v.tree.show('main', 2)], ['Auswahl', () => v.tree.select(4)], ['Suche', () => v.tree.highlight([5])],
      ['Zeigen', () => v.fire('pointermove', 350, 225)], ['Verlassen', () => v.fire('pointerleave')], ['Zoom', () => v.tree.zoom(1.1)],
    ];
    for (const [name, step] of steps) {
      expect(frames, name).toHaveLength(0);
      step();
      expect(frames, name).toHaveLength(1);
      flush();
    }
    expect(images.map((image) => image.src.split('/').at(-1))).toEqual(['skills.webp', 'frame.webp', 'druid.webp', 'mastery-effect-active.webp', 'quest-rewards.webp']);
    expect(images[0].src).toMatch(/^https:\/\/raw\.githubusercontent\.com\/PathOfBuildingCommunity\//);
  });

  it('zeichnet den Pfeil zum gewählten Punkt wie in der Vorlage', () => {
    const calls = drawing(fixed('main', 0, { x: -1000, y: 0, zoom: 1 }));
    expect(calls.slice(calls.lastIndexOf('save'))).toEqual([
      'save', 'translate 778 300', 'rotate 0', 'beginPath', 'arc 0 0 15 0 6.28', 'fillStyle= #090d0fee', 'fill',
      'beginPath', 'moveTo 9 0', 'lineTo -5 -7', 'lineTo -5 7', 'fillStyle= #8cfff3', 'fill', 'restore',
    ]);
  });

  it('blendet das Hinweisfenster aus, sobald sich der Ausschnitt bewegt', () => {
    const moves: [string, (v: ReturnType<typeof view>) => void][] = [
      ['Mausrad', (v) => v.fire('wheel', 400, 300, { deltaY: -10 })],
      ['Ziehen', (v) => { v.fire('pointerdown', 400, 300); v.fire('pointermove', 420, 300); }],
      ['Sprung', (v) => v.tree.select(3, true)],
      ['Schritt', (v) => v.tree.show('main', 1)],
    ];
    for (const [name, move] of moves) {
      const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
      v.fire('pointermove', 400, 300);
      expect(v.onHover, name).toHaveBeenLastCalledWith(1, 400, 300);
      move(v);
      expect(v.onHover, name).toHaveBeenLastCalledWith(0, 0, 0);
      frames = [];
    }
  });

  it('wählt beim Klick auch in der Zeichnung', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.fire('pointerdown', 500, 300);
    v.fire('pointerup', 500, 300);
    flush();
    expect(v.paper.of('fillText').at(-1)![1]).toBe('Knoten 2');
  });

  it('vergisst abgebrochene Finger', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.fire('pointerdown', 100, 100, { pointerId: 7, pointerType: 'touch' });
    v.fire('pointercancel', 100, 100, { pointerId: 7, pointerType: 'touch' });
    v.fire('pointerdown', 400, 300);
    v.fire('pointerup', 400, 300);
    expect(v.onSelect).toHaveBeenCalledWith(1);
    // Der dritte Finger verschiebt nichts.
    for (const pointerId of [1, 2, 3]) v.fire('pointerdown', 100 * pointerId, 100, { pointerId, pointerType: 'touch' });
    v.fire('pointermove', 200, 200, { pointerId: 3, pointerType: 'touch' });
    expect(v.camera()).toBeUndefined();
  });

  it('behält den mitgegebenen Ausschnitt bei Größenänderungen und zeichnet dabei sofort', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.paper.calls.length = 0;
    v.box.width = 600;
    resized[0]();
    // Knoten 1 liegt wieder in der Mitte.
    expect(v.paper.of('moveTo')[0]).toEqual(['moveTo', 300, 300]);
    v.paper.calls.length = 0;
    resized[0]();
    expect(v.paper.calls).toHaveLength(0);
  });

  it('gleitet auch zur Gesamtansicht', () => {
    const v = fixed('main', 0, { x: 5000, y: 0, zoom: 1 });
    v.tree.showAll();
    flush();
    expect(frames).toHaveLength(1);
    settle();
  });

  it('meldet sich vollständig wieder ab', () => {
    const v = fixed('main', 0, { x: 0, y: 0, zoom: 0.5 });
    v.tree.destroy();
    expect(resized).toHaveLength(0);
    v.onHover.mockClear();
    for (const type of ['wheel', 'pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'pointerleave', 'dblclick']) v.fire(type, 400, 300, { deltaY: 10 });
    v.fire('dblclick', 10, 10);
    expect([v.onSelect, v.onHover].map((spy) => spy.mock.calls.length)).toEqual([0, 0]);
    expect(v.camera()).toBeUndefined();
    expect(v.canvas.setPointerCapture).not.toHaveBeenCalled();
  });
});
