import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MergeError, mergeFilters } from '../src/build/lootMerge';
import { publicFile } from './setup';

const own = readFileSync('tests/fixtures/regular.filter', 'utf8');
const filter = (name: string) => readFileSync(publicFile(`filter/${name}`), 'utf8');
const files = readdirSync(publicFile('filter')).filter((name) => name.endsWith('.filter'));
const reason = (text: string) => {
  try {
    mergeFilters(text, filter('totem.filter'));
  } catch (error) {
    return (error as MergeError).text;
  }
  return undefined;
};

describe('eigener Filter mit Buildmarkierungen', () => {
  it('ergänzt jeden Buildfilter, ohne eigene Zeilen zu ändern', () => {
    expect(files).toHaveLength(85);
    const lines = own.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    for (const name of files) {
      const { text, first } = mergeFilters(own, filter(name));
      const targets = text.indexOf('# BUILDPFADE-PRE ');
      const marks = text.indexOf('# BUILDPFADE-BEGIN');
      expect(targets, name).toBeGreaterThan(0);
      expect(marks, name).toBeGreaterThan(targets);
      expect(first).toBe(false);
      const rest = text
        .replace(/\n# BUILDPFADE-PRE [^\n]+\n[\s\S]+?^# BUILDPFADE-PRE-END\n\n/m, '')
        .replace(/\n# BUILDPFADE-BEGIN [^\n]+\n[\s\S]+?^# BUILDPFADE-END\n\n/m, '');
      expect(rest === lines, name).toBe(true);
    }
  });

  it('erklärt ungeeignete Dateien', () => {
    expect(reason('Hallo')?.[0]).toMatch(/vollständige PoE-2-Datei/);
    expect(reason(filter('totem.filter'))?.[0]).toMatch(/schon Markierungen/);
    expect(reason(own + '\nImport "mehr.filter"')?.[0]).toMatch(/weitere Dateien/);
    expect(reason(own.replace(/Sanguar/g, 'Alt'))?.[0]).toMatch(/aktuelle PoE-2-Fassung/);
    expect(reason(own)).toBeUndefined();
  });
});

describe('Zusammenbau an kleinen Dateien', () => {
  const marks = '# BUILDPFADE-BEGIN x\nShow # Ziel\n# BUILDPFADE-END';
  const targets = '# BUILDPFADE-PRE x\nShow # Waffe\n# BUILDPFADE-PRE-END';
  const build = `# Kopf\n${targets}\n\n${marks}\nEnde`;
  const names = 'Show\n  Class "Waystones"\n  BaseType "Talismans" "Sanguar Oil"\n';
  const merge = (text: string, from = build) => mergeFilters(text, from);
  const inserted = (before: string, between: string, after: string) => `${before}\n${targets}\n\n${between}\n${marks}\n\n${after}`;
  const failure = (text: string, from?: string) => {
    try { merge(text, from); } catch (error) { return (error as MergeError).text[0]; }
    return undefined;
  };
  const rules = `${names}Hide\n`;

  it('setzt an den Wegpunkten ein', () => {
    const [a, b, c] = ['# Anfang\n', '#   !! Waypoint c3.exotic.state.hightier : x\n', '#   !! Waypoint c3.flasks.endgame  : x\n'];
    expect(merge(a + b + c + rules)).toEqual({ text: inserted(a, b, c + rules), first: true });
    const compact = [b, c].map((line) => line.replace('#   ', '#').replace(/ +:/, ':'));
    expect(merge(a + compact[0] + compact[1] + rules).text).toBe(inserted(a, compact[0], compact[1] + rules));
    // Steht die Regel für besondere Gegenstände erst danach, kommt alles an eine Stelle.
    expect(merge(a + c + b + rules).text).toBe(inserted(a, '', c + b + rules));
    // Erwähnungen mitten in einer Zeile zählen nicht.
    const noise = `x ${b}x ${c}`;
    expect(merge(noise + b + c + rules).text).toBe(inserted(noise, b, c + rules));
  });

  it('nimmt sonst die Regelnamen, zuletzt die erste Regel', () => {
    const [ut, flask] = ['Show # a $type->ut->rare\n', 'Hide # a $type->endgame->flasks\n'];
    expect(merge(`#x\n${ut}${flask}${rules}`).text).toBe(inserted('#x\n', ut, flask + rules));
    expect(merge(`#x\n${ut}${flask}${rules}`).first).toBe(false);
    const noise = ` ${ut} ${flask}`;
    expect(merge(noise + ut + flask + rules).text).toBe(inserted(noise, ut, flask + rules));
    expect(merge(`#x\nHide\n${rules}`)).toEqual({ text: inserted('#x\n', '', `Hide\n${rules}`), first: true });
    expect(merge(`${ut}${flask}${rules}`).text).toBe(inserted('', ut, flask + rules));
  });

  it('vereinheitlicht Zeilenenden und entfernt die Kennung am Anfang', () => {
    const expected = merge(rules).text;
    for (const text of [`\uFEFF${rules}`, rules.replace(/\n/g, '\r\n'), rules.replace(/\n/g, '\r')]) expect(merge(text).text).toBe(expected);
    expect(failure(`\uFFFD${rules}`)).toMatch(/vollständige/);
    expect(merge(`#\uFEFF\n${rules}`).text).toContain('\uFEFF');
  });

  it('verlangt jede Pflichtangabe außerhalb von Kommentaren', () => {
    expect(failure(rules)).toBeUndefined();
    expect(failure(rules.replace('Show', '  Show').replace('Hide', '\tHide'))).toBeUndefined();
    for (const part of ['Show', 'Hide', '"Waystones"', '"Talismans"']) {
      expect(failure(rules.replace(part, '')), part).toMatch(/vollständige/);
      expect(failure(`${rules.replace(part, '')}# ${part} mehr\n`), part).toMatch(/vollständige/);
    }
    for (const word of ['Show', 'Hide']) expect(failure(rules.replace(word, `Klein ${word}`)), word).toMatch(/vollständige/);
    expect(failure(rules.replace('"Waystones"', '').replace('Hide', 'Hide\n WaystoneTier >= 1'))).toBeUndefined();
    expect(failure(`${rules} BaseType "Crimson Copper"`)).toMatch(/aktuelle/);
    expect(failure(`${rules}# "Crimson Copper"`)).toBeUndefined();
  });

  it('erkennt Verweise auf andere Dateien und schon ergänzte Filter', () => {
    for (const line of ['Import "a"', '   Import "a"']) expect(failure(`${rules}${line}`), line).toMatch(/weitere Dateien/);
    for (const line of ['  X Import "a"', '# Import "a"']) expect(failure(`${rules}${line}`), line).toBeUndefined();
    for (const line of ['# BUILDPFADE-BEGIN', 'Show # $type->buildpfade', '# Buildpfade / Totem']) expect(failure(`${rules}${line}`), line).toMatch(/schon Markierungen/);
    expect(failure(`${rules}# Mehr # Buildpfade / Totem`)).toBeUndefined();
  });

  it('nimmt nur vollständige Markierungen', () => {
    for (const broken of [marks, targets, `${targets}\n${marks.replace('Show', 'Hide')}`, `${targets}\n${marks.replace('Show', 'Minimal')}`, ` ${targets}\n${marks}`, `${targets}\n ${marks}`]) {
      expect(failure(rules, broken), broken).toMatch(/Markierungen konnten/);
    }
    // Das Wort Hide mitten in der Zeile stört nicht. Ein Ende zählt nur am Zeilenanfang.
    const tricky = `${targets.replace('Waffe', 'Waffe # BUILDPFADE-PRE-END')}\n${marks.replace('Ziel', 'Hide # BUILDPFADE-END')}`;
    expect(merge(rules, tricky).text).toContain('Show # Hide # BUILDPFADE-END\n# BUILDPFADE-END\n');
    expect(merge(rules, tricky).text).toContain('Show # Waffe # BUILDPFADE-PRE-END\n# BUILDPFADE-PRE-END\n');
  });
});
