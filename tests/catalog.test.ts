import { beforeAll, describe, expect, it } from 'vitest';
import { countResults, filterQuery, findClasses, findStyles, parseFilter, toggleFacet } from '../src/catalog/search';
import { GOALS, TOP_PICKS } from '../src/content/goals';
import { loadCore } from '../src/data/store';

beforeAll(loadCore);
const styles = (query: string, saved: string[] = []) => findStyles(parseFilter('stile', query), saved).map((s) => s.id);

describe('Suche und Filter', () => {
  it('setzt je Ziel die passende Empfehlung an den Anfang', () => {
    GOALS.forEach((_, i) => expect(styles(`sort=${i}`)[0]).toBe(TOP_PICKS[i].id));
    expect(styles('')).toHaveLength(85);
  });

  it('findet Namen in beiden Sprachen, ohne Umlaute und Diablo-Begriffe', () => {
    expect(styles('q=Totembär')).toContain('totem');
    expect(styles('q=totembar')).toContain('totem');
    expect(styles('q=whirlwind')).toEqual(expect.arrayContaining(['cyclone', 'twin']));
    expect(styles('q=crossbow').length).toBeGreaterThan(3);
    expect(styles('q=gibtesnicht')).toEqual([]);
  });

  it('kombiniert Klassen mit Oder und Ziele mit Und', () => {
    expect(styles('c=Witch')).toHaveLength(12);
    expect(styles('c=Witch&c=Druid')).toHaveLength(21);
    const lich = styles('c=Witch&a=Lich');
    expect(lich).toEqual(styles('a=Lich'));
    expect(styles('c=Druid&a=Lich')).toHaveLength(9 + lich.length);
    const both = styles('s=0&s=6');
    expect(both.length).toBeLessThan(styles('s=0').length);
    expect(both.every((id) => styles('s=6').includes(id))).toBe(true);
    expect(styles('x=fav', ['totem'])).toEqual(['totem']);
  });

  it('kennt alle Klassen', () => {
    expect(findClasses(parseFilter('klassen', ''))).toHaveLength(10);
    expect(countResults('klassen', parseFilter('klassen', 'c=Monk'), [])).toBe(1);
  });

  it('übersteht den Weg durch die Adresse und verwirft Unbekanntes', () => {
    const filter = parseFilter('stile', 'sort=az&q=a%2Fb%26c&c=Witch&c=Quatsch&s=9');
    expect(filter).toEqual({ q: 'a/b&c', sort: 'az', facets: { c: ['Witch'] } });
    expect(filterQuery(filter)).not.toContain('/');
    expect(parseFilter('stile', filterQuery(filter))).toEqual(filter);
    expect(toggleFacet({ c: ['Witch'] }, 'c', 'Witch')).toEqual({});
  });
});
