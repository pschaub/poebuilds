import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BuildFile, TreeData, TreeTexts } from '../src/data/types';
import { buildModel, nodeTexts, pointsAt } from '../src/tree/model';
import { TreeView, type Camera } from '../src/tree/TreeView';
import { publicFile } from './setup';

const json = <T,>(path: string) => JSON.parse(readFileSync(publicFile(path), 'utf8')) as T;
const data = json<TreeData>('data/trees/Druid.json');
const plan = json<BuildFile>('data/builds/totem.json').plans[90];
const model = buildModel(data, plan)!;

describe('Knoten im Passivbaum', () => {
  const german = json<TreeTexts>('data/trees/de.json');
  function forBuild(id: string) {
    const build = json<BuildFile>(`data/builds/${id}.json`).plans[90];
    const tree = json<TreeData>(`data/trees/${build.char}.json`);
    return { tree, en: nodeTexts(tree, build, undefined), de: nodeTexts(tree, build, german) };
  }

  it('unterscheidet den Sprengstoffexperten im Fallenpfad von Prosperos Pakt', () => {
    const { en, de } = forBuild('trap-chains');
    expect(en.title(27417)).toBe('Explosives Expert');
    expect(de.title(27417)).toBe('Sprengstoffexperte');
    expect(de.effect(27417)).toContain('15% verkürzte Fallen-Detonationszeit');
    expect(de.effect(27417)).toContain('40% erhöhter Bonus für kritische Treffer mit Fallen');
    expect(en.title(9609)).toBe("Prospero's Pact");
    expect(de.title(9609)).toBe('Prosperos Pakt');
  });

  it('vereint Unterkühlen und Schocken bei der Sturmformerin', () => {
    const { tree, en, de } = forBuild('elemental-triggers');
    expect(tree.nodes[18849]).toBeUndefined();
    expect(german.names[18849]).toBeUndefined();
    expect(en.effect(39640)).toContain('Chill Magnitude');
    expect(en.effect(39640)).toContain('Shock Chance');
    expect(de.effect(39640)).toContain('Unterkühlen');
    expect(de.effect(39640)).toContain('Schocken');
    expect(tree.edges).toContainEqual([39640, 29398, -250]);
  });

  it('zeigt die beiden Wege der Pfadfinderin als eigene Knoten', () => {
    const { tree, de } = forBuild('flask-concoctions');
    expect(de.effect(16433)).toBe('');
    expect(de.title(12795)).toBe('Weg der Zauberin');
    expect(de.title(57253)).toBe('Weg des Kriegers');
    for (const id of [12795, 57253]) {
      expect(tree.edges).toContainEqual([16433, id, 0]);
      expect(de.effect(id)).toContain('4 passive Fertigkeitspunkte');
    }
  });
});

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
