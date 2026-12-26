import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { loadBuild, loadCore, loadTree } from '../src/data/store';
import type { Plan, TreeData } from '../src/data/types';
import { buildModel, KIND, nodeTexts } from '../src/tree/model';

const trees = vi.hoisted(() => [] as { options: Record<string, (...args: unknown[]) => void>; calls: unknown[][] }[]);
vi.mock('../src/tree/TreeView', () => ({
  TreeView: class {
    calls: unknown[][] = [];
    constructor(readonly options: never) { trees.push(this as never); }
    show(...args: unknown[]) { this.calls.push(['show', ...args]); }
    select(...args: unknown[]) { this.calls.push(['select', ...args]); }
    highlight(ids: number[]) { this.calls.push(['highlight', ids.length]); }
    zoomSmooth(by: number) { this.calls.push(['zoom', by]); }
    center() { this.calls.push(['center']); }
    showAll() { this.calls.push(['all']); }
    destroy() { this.calls.push(['destroy']); }
  },
}));
const { PassiveTree } = await import('../src/tree/PassiveTree');

let box: HTMLElement;
let plan: Plan;
let data: TreeData;
const $ = <T extends HTMLElement>(selector: string) => box.querySelector<T>(selector)!;
const $$ = (selector: string) => [...box.querySelectorAll<HTMLElement>(selector)];
const label = (text: string) => $$('button').find((b) => (b.getAttribute('aria-label') ?? b.textContent)!.includes(text))!;
const click = (el: HTMLElement) => act(() => el.click());
const show = async (next: Plan) => {
  await act(() => render(<PassiveTree plan={next} />, box));
  await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
};
const type = (value: string) => act(() => {
  const input = $<HTMLInputElement>('input[type=search]');
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
const tree = () => trees.at(-1)!;
const points = () => $('output').textContent!;

beforeAll(async () => {
  await loadCore();
  plan = (await loadBuild('totem')).plans[90];
  data = await loadTree(plan.char);
});
beforeEach(() => { box = document.body.appendChild(document.createElement('div')); });
afterEach(async () => {
  await act(() => render(null, box));
  box.remove();
  vi.useRealTimers();
});

it('spielt den Pfad ab, hält an und geht schrittweise', async () => {
  await show(plan);
  const full = points();
  vi.useFakeTimers();
  await click(label('Einen Punkt zurück'));
  expect(points()).not.toBe(full);
  await click(label('Pfad abspielen'));
  expect($('.node-info').getAttribute('aria-live')).toBe('off');
  await act(async () => { await vi.advanceTimersByTimeAsync(400); });
  expect(points()).toBe(full);
  expect(label('Pfad abspielen')).toBeDefined();
  await click(label('Pfad abspielen'));
  expect(points()).toMatch(/^0 /);
  await click(label('Anhalten'));
  await click(label('Einen Punkt weiter'));
  expect(points()).toMatch(/^1 /);
  const slider = $<HTMLInputElement>('input[type=range]');
  await act(() => {
    slider.value = '5';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(points()).toMatch(/^5 /);
});

it('sucht Knoten und springt zu Treffern', async () => {
  await show(plan);
  await type('l');
  expect($$('.controls ~ .chips .chip')).toHaveLength(0);
  await type('leben');
  const chips = $$('.tree > .chips .chip');
  expect(chips.length).toBeGreaterThan(1);
  expect(new Set(chips.map((c) => c.textContent)).size).toBe(chips.length);
  await click(chips[0]);
  expect(tree().calls.at(-1)).toEqual(['select', expect.any(Number), true]);
  expect($('.node-info strong').textContent).toBe(chips[0].textContent);
});

it('zeigt den Pfad bis zu einem gewählten Knoten', async () => {
  await show(plan);
  const model = buildModel(data, plan)!;
  await act(() => tree().options.onSelect(model.path.main[4]));
  await click(label('Bis hierher zeigen'));
  expect(points()).toMatch(/^4 /);
  const off = Object.keys(data.nodes).map(Number).find((id) => !model.path.main.includes(id))!;
  await act(() => tree().options.onSelect(off));
  expect($('.node-info small').textContent).toBe('außerhalb des Pfads');
});

it('erklärt Knoten unter der Maus', async () => {
  await show(plan);
  const model = buildModel(data, plan)!;
  const off = model.ids.main.find((id) => !model.path.main.includes(id))!;
  await act(() => tree().options.onHover(model.path.main[4], 10, 100));
  expect($('.node-tip').className).toBe('node-tip below on-path');
  await act(() => tree().options.onHover(off, 10, 300));
  expect($('.node-tip').className.trim()).toBe('node-tip');
  await act(() => tree().options.onHover(0, 0, 0));
  expect(box.querySelector('.node-tip')).toBeNull();
});

it('unterscheidet Questbelohnungen von Passivpunkten und zeigt die Auswahl des Plans', async () => {
  await show(plan);
  const full = points();
  const selected = plan.quests![0];
  const other = Object.keys(data.nodes).map(Number).find((id) =>
    data.nodes[id][3] >= data.questIconStart && !plan.quests!.includes(id))!;
  await act(() => tree().options.onHover(selected, 10, 300));
  expect($('.node-tip').classList.contains('on-path')).toBe(true);
  expect($('.node-tip small').textContent).toBe('Questbelohnung im Plan');
  await act(() => tree().options.onSelect(other));
  expect($('.node-info small').textContent).toBe('Weitere Questbelohnung');
  expect(box.querySelector('.node-info button')).toBeNull();
  expect(points()).toBe(full);
});

it('zeigt auch vor der ersten Quest mögliche Belohnungen ohne Markierung', async () => {
  await show((await loadBuild('totem')).plans[6]);
  await act(() => tree().options.onHover(plan.quests![0], 10, 190));
  expect($('.node-tip').className.trim()).toBe('node-tip');
  expect($('.node-tip small').textContent).toBe('Weitere Questbelohnung');
});

it('vergrößert, zoomt und merkt sich den Ausschnitt je Seite', async () => {
  await show(plan);
  await click(label('Baum vergrößern'));
  expect(document.documentElement.className).toBe('locked');
  await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' })); });
  await act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
  expect(document.documentElement.className).toBe('');
  for (const name of ['Einzoomen', 'Auszoomen', 'Pfad zentrieren', 'Gesamter Baum']) await click(label(name));
  expect(tree().calls.slice(-4)).toEqual([['zoom', 1.5], ['zoom', 1 / 1.5], ['center'], ['all']]);
  const camera = { x: 1, y: 2, zoom: 3 };
  await act(() => tree().options.onCamera(camera));
  await click($$('.segments button')[1]);
  expect(tree().calls.findLast(([name]) => name === 'show')!.slice(1)).toEqual(['ascendancy', expect.any(Number), undefined]);
  await click($$('.segments button')[0]);
  expect(tree().calls.findLast(([name]) => name === 'show')!.at(-1)).toEqual(camera);
});

it('führt am Handy zum Baum zurück und hält den Schritt in der Liste sichtbar', async () => {
  await show(plan);
  const canvas = $('canvas');
  const scroll = vi.fn();
  canvas.scrollIntoView = scroll;
  const steps = $$('.order button');
  steps[1].getBoundingClientRect = () => ({ top: 500 }) as DOMRect;
  await click(steps[1]);
  expect(scroll).toHaveBeenCalledOnce();
  expect($('.order ol').scrollTop).toBe(500);
  canvas.getBoundingClientRect = () => ({ bottom: 9999 }) as DOMRect;
  await click(steps[1]);
  expect(scroll).toHaveBeenCalledOnce();
  expect(tree().calls.at(-1)).toEqual(['select', expect.any(Number), true]);
});

it('warnt bei unpassendem Plan', async () => {
  await show({ ...plan, seq: [999999] } as Plan);
  expect($('.warning').textContent).toContain('passt nicht');
});

it('bietet nach einem Ladefehler einen neuen Versuch an', async () => {
  const real = fetch;
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 500 }));
  const other = Object.values((await (await real('data/builds/cyclone.json')).json() as { plans: Record<string, Plan> }).plans)[0];
  await show(other);
  expect($('.warning').textContent).toContain('nicht geladen');
  vi.stubGlobal('fetch', real);
  await click(label('Erneut versuchen'));
  await act(async () => { await new Promise((done) => setTimeout(done, 50)); });
  expect(box.querySelector('canvas')).not.toBeNull();
});

it('kommt mit Knoten ohne Text und gemeinsamen Knoten aus', () => {
  const id = data.base.root;
  const bare = { ...data, strings: [] } as TreeData;
  expect(nodeTexts(bare, plan, undefined).title(id)).toBe('');
  const shared = Number(Object.keys(data.nodes).find((key) => data.nodes[key][2] !== KIND.mastery && !data.nodes[key][6]))!;
  const nodes = { ...data.nodes, [shared]: Object.assign([...data.nodes[shared]], { 6: 'U' }) } as TreeData['nodes'];
  const requires = { ...data.requires, [shared]: [] };
  expect(buildModel({ ...data, nodes, requires }, { ...plan, seq: [...plan.seq!, shared] })!.ids.main).toContain(shared);
});
