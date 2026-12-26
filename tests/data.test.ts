import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { defaultSkill, measurable } from '../src/build/values';
import { NEVERSINK_VERSION } from '../src/content/version';
import { atlas, items, loadCore } from '../src/data/store';
import type { BuildFile, TreeData } from '../src/data/types';
import { buildModel } from '../src/tree/model';
import { publicFile } from './setup';

const json = <T,>(path: string) => JSON.parse(readFileSync(publicFile(path), 'utf8')) as T;
const ids = readdirSync(publicFile('data/builds')).map((file) => file.replace('.json', ''));
const builds = ids.map((id) => json<BuildFile>(`data/builds/${id}.json`));
const plans = builds.flatMap((build) => Object.entries(build.plans).map(([key, plan]) => ({ build, key, plan })));

beforeAll(loadCore);

describe('Daten', () => {
  it('jeder Spielstil hat genau einen Build', () => {
    expect(atlas.styles).toHaveLength(85);
    expect([...ids].sort()).toEqual(atlas.styles.map((s) => s.id).sort());
    expect(new Set(ids).size).toBe(85);
  });

  it('Fertigkeiten und Gegenstände sind bekannt', () => {
    for (const style of atlas.styles) for (const id of style.g) expect(atlas.skills, style.id).toHaveProperty(id);
    for (const { build, key, plan } of plans) {
      const where = `${build.id} ${key}`;
      for (const skill of plan.skills) {
        for (const id of [skill.id, ...(skill.inset ?? [])]) expect(atlas.skills[id], `${where}: ${id}`).toBeDefined();
        for (const name of skill.supports ?? []) expect(items[name], `${where}: ${name}`).toBeDefined();
      }
      for (const id of plan.later ?? []) expect(atlas.skills[id], `${where}: ${id}`).toBeDefined();
      for (const gear of plan.gear) for (const name of [gear.base, ...(gear.runes ?? [])]) expect(items[name], `${where}: ${name}`).toBeDefined();
    }
    for (const build of builds) for (const name of build.samples.flat()) expect(items[name], `${build.id}: ${name}`).toBeDefined();
  });

  it('jeder Plan hat Werte und eine passende Klasse', () => {
    for (const { build, key, plan } of plans) {
      const style = atlas.styles.find((s) => s.id === build.id)!;
      expect(plan.level).toBe(Number(key));
      expect(plan.char).toBe(style.c);
      if (plan.ascendancy) expect(plan.ascendancy).toBe(atlas.classes[style.c].asc[style.a].en);
      expect(measurable(plan).length, `${build.id} ${key}`).toBeGreaterThan(0);
      expect(defaultSkill(plan).stats).toBeDefined();
    }
  });

  it('berücksichtigt den Wurf der Fallen und die Manakosten der Armbrustmunition', () => {
    const ammo = new Set(['Rapid_Shot', 'Armour_Piercing_Rounds', 'Fragmentation_Rounds', 'Galvanic_Rounds', 'Ice_Shards', 'Shockburst_Shards']);
    for (const { plan, build } of plans) for (const skill of plan.skills) {
      if (skill.supports?.includes('Calculated Traps')) {
        expect(plan.skills.some((s) => s.id === 'Detonate'), build.id).toBe(true);
      }
      for (const stats of Object.values(skill.stats ?? {})) {
        const where = `${build.id} ${plan.level} ${skill.id}`;
        if (skill.id === 'Weavers_Trap') {
          expect(stats.ManaCost, where).toBeUndefined();
          expect(stats.ManaPerSecondCost, where).toBeUndefined();
        } else if (skill.id.endsWith('_Trap') || ammo.has(skill.id)) {
          expect(stats.ManaCost, where).toBeGreaterThan(0);
          expect(stats.ManaPerSecondCost, where).toBeGreaterThan(0);
        }
      }
    }
  });

  it('zeigt bei Gewitter den Schaden pro Einschlag, auch beim Ausrüstungsvergleich', () => {
    for (const id of ['ranken', 'sturm']) {
      const plan = builds.find((b) => b.id === id)!.plans[90];
      const skill = plan.skills.find((s) => s.id === 'Thunderstorm')!;
      expect(skill.stats!.Boss!.displayHit).toBe(true);
      expect(skill.stats!.Boss!.AverageDamage).toBeGreaterThan(0);
      if (id === 'sturm') {
        expect(plan.gear.some((g) => g.delta?.AverageDamage)).toBe(true);
        expect(plan.gear.some((g) => g.delta?.CombinedDPS)).toBe(false);
      }
    }
  });

  it.each(builds)('$id · PoB-Code und XML gehören zusammen', (build) => {
    for (const [key, plan] of Object.entries(build.plans)) {
      const xml = readFileSync(publicFile(`builds/${plan.xml}`), 'utf8');
      const code = inflateSync(Buffer.from(plan.code, 'base64url')).toString();
      expect(code, `${build.id} ${key}`).toMatch(/<PathOfBuilding2?>/);
      const level = /<Build [^>]*\blevel="(\d+)"/;
      expect(code.match(level)?.[1]).toBe(key);
      expect(xml.match(level)?.[1]).toBe(key);
      expect(code).toBe(xml.replace(/\r/g, ''));
      // Questbelohnungen gehören in den Baum, nicht in die Konfiguration.
      expect(xml).not.toMatch(/name="quest/);
      const nodes = xml.match(/<Spec [^>]*\bnodes="([\d,]*)"/)![1].split(',').map(Number);
      const planned = [plan.root, ...(plan.seq ?? []), ...(plan.asc ?? []), ...(plan.quests ?? [])];
      expect(nodes.sort(), `${build.id} ${key}`).toEqual(planned.sort());
      const variants = Object.fromEntries([...xml.matchAll(/<VariantOverride\b[^>]+>/g)].map(([tag]) => [
        tag.match(/\bnodeId="(\d+)"/)![1], Number(tag.match(/\beffectId="(\d+)"/)![1]),
      ]));
      expect(variants, `${build.id} ${key}`).toEqual(plan.variants ?? {});
      if (plan.ascendancy === 'Knight' && plan.level >= 60) {
        expect(variants, `${build.id} ${key}`).toMatchObject({ 36189: 20710, 52121: 48839 });
      }
    }
  });

  it('jeder Ausrüstungstipp gehört zu dem Teil, das er nennt', () => {
    const words: [RegExp, string, RegExp?][] = [
      [/Zauberstab/, 'Weapon 1', /Wand/], [/Zepter/, 'Weapon 2', /Sceptre/], [/Fokus/, 'Weapon 2', /Focus/], [/Köcher/, 'Weapon 2', /Quiver/],
      [/Bogen/, 'Weapon 1', /Bow/], [/Speer mit|Speertreffer/, 'Weapon 1', /Spear/], [/Dolch/, 'Weapon 1', /Shank|Knife|Dagger/], [/Armbrust/, 'Weapon 1', /Crossbow/],
      [/Kampfstab/, 'Weapon 1', /Quarterstaff/], [/Streitkolben/, 'Weapon 1', /club|Maul|mace/i], [/Talisman/, 'Weapon 1', /Talisman/], [/Eine? Falle|eine Falle/, 'Weapon 1', /Trap/],
      [/Faustschild/, 'Weapon 2', /Buckler/], [/ Schild /, 'Weapon 2', /Shield/], [/Handschuh/, 'Gloves'], [/Stiefel/, 'Boots'], [/Helm /, 'Helmet'],
      [/Gürtel/, 'Belt'], [/Amulett/, 'Amulet'], [/Brustpanzerung/, 'Body Armour'], [/\bRing/, 'Ring 1'],
    ];
    for (const build of builds) {
      if (!build.tips) continue;
      const { gear, slots } = build.tips;
      const named = words.filter(([word]) => word.test(gear[0]));
      const pieces = Object.values(build.plans).at(-1)!.gear;
      for (const [word, slot, base] of named) {
        expect(slots.some((s) => slot.startsWith(s)), `${build.id}: ${word}`).toBe(true);
        if (base) expect(pieces.find((g) => g.slot === slot)?.base, build.id).toMatch(base);
      }
      for (const s of slots) expect(pieces.some((g) => g.slot.startsWith(s)), `${build.id}: ${s}`).toBe(true);
    }
  });

  it('jeder Build hat einen Lootfilter mit der angegebenen NeverSink-Version', () => {
    for (const id of ids) {
      const filter = readFileSync(publicFile(`filter/${id}.filter`), 'utf8');
      expect(filter, id).toContain(`# NeverSink ${NEVERSINK_VERSION} |`);
    }
  });
});

describe('Passivbäume', () => {
  const trees = Object.fromEntries(readdirSync(publicFile('data/trees')).filter((f) => f !== 'de.json').map((f) => [f.replace('.json', ''), json<TreeData>(`data/trees/${f}`)]));

  it('enthält die Symbole der Questbelohnungen', () => {
    expect(existsSync(publicFile('art/quest-rewards.webp'))).toBe(true);
    for (const tree of Object.values(trees)) {
      expect(tree.questIconStart).toBeGreaterThan(0);
      expect(tree.questIconStart).toBeLessThan(tree.icons.length);
    }
  });

  it('alle Pläne passen zum Baum und sind ab dem Start verbunden', () => {
    for (const { build, key, plan } of plans) {
      const where = `${build.id} ${key}`;
      const model = buildModel(trees[plan.char], plan);
      expect(model, where).toBeDefined();
      const tree = trees[plan.char];
      for (const id of plan.quests ?? []) {
        expect(model!.ids.main, where).toContain(id);
        expect(model!.path.main, where).not.toContain(id);
        expect(tree.nodes[id][3], where).toBeGreaterThanOrEqual(tree.questIconStart);
      }
      for (const side of ['main', 'ascendancy'] as const) {
        const visible = new Set(model!.ids[side]);
        const reached = new Set(model!.path[side].slice(0, 1));
        for (const id of model!.path[side].slice(1)) {
          expect(visible.has(id), `${where}: ${id} sichtbar`).toBe(true);
          const linked = model!.links[side].some(([a, b]) => (a === id && reached.has(b)) || (b === id && reached.has(a)));
          expect(linked, `${where}: ${id} verbunden`).toBe(true);
          reached.add(id);
        }
      }
    }
  }, 60_000);

  it('lehnt einen fremden Baum ab', () => {
    const plan = builds.find((b) => b.id === 'totem')!.plans[90];
    expect(buildModel(trees.Witch, plan)).toBeUndefined();
  });
});
