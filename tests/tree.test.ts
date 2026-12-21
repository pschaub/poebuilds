import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BuildFile, TreeData } from '../src/data/types';
import { buildModel, pointsAt } from '../src/tree/model';
import { TreeView, type Camera } from '../src/tree/TreeView';
import { publicFile } from './setup';

const json = <T,>(path: string) => JSON.parse(readFileSync(publicFile(path), 'utf8')) as T;
const data = json<TreeData>('data/trees/Druid.json');
const plan = json<BuildFile>('data/builds/totem.json').plans[90];
const model = buildModel(data, plan)!;

function view() {
  let camera: Camera | undefined;
  const tree = new TreeView({
    canvas: document.createElement('canvas'), data, model, plan, title: String, onSelect() {}, onCamera: (c) => { camera = c; },
  });
  return { tree, camera: () => camera };
}

describe('Ausschnitt des Passivbaums', () => {
  it('bleibt nach dem Zoomen, wenn sich Punkte oder Auswahl ändern', () => {
    const { tree, camera } = view();
    tree.show('main', 113);
    tree.zoom(3);
    const own = camera()!;
    tree.show('main', 40);
    tree.show('main', 41);
    tree.select(model.path.main[5]);
    tree.zoom(1);
    expect(camera()).toEqual(own);
    tree.select(model.path.main[60], true);
    expect(camera()!.zoom).toBe(own.zoom);
  });

  it('behält beim Zoomen per Knopf die Bildmitte und meldet sofort das Ziel', () => {
    const { tree, camera } = view();
    tree.show('main', 113);
    tree.zoom(1);
    const before = camera()!;
    tree.zoomSmooth(1.5);
    expect(camera()).toEqual({ ...before, zoom: before.zoom * 1.5 });
  });

  it('übernimmt einen gemerkten Ausschnitt und gibt ihn beim Zentrieren frei', () => {
    const { tree, camera } = view();
    const own = { x: 10, y: 20, zoom: 0.5 };
    tree.show('main', 113, own);
    tree.zoom(1);
    expect(camera()).toEqual(own);
    tree.center();
    expect(camera()).toBeUndefined();
  });

  it('zählt den kostenlosen Knoten der Blutmagierin nicht mit', () => {
    expect(pointsAt([1, 2, 8415, 3], 3)).toBe(2);
    expect(pointsAt([1, 2, 3], 2)).toBe(2);
  });
});
