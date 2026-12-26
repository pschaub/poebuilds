import { describe, expect, it } from 'vitest';
import { buildHref, catalogHref, compareHref, parseRoute } from '../src/router';

const known = (id: string) => ['totem', 'cyclone', 'fireballs'].includes(id);
const parse = (hash: string) => parseRoute(hash, known);

describe('Adressen', () => {
  it('versteht alle Adressen', () => {
    expect(parse('')).toEqual({ page: 'catalog', panel: 'stile', query: '' });
    expect(parse('#totem')).toMatchObject({ page: 'build', id: 'totem', tab: 'Überblick' });
    expect(parse('#totem/Ausr%C3%BCstung/30')).toEqual({ page: 'build', id: 'totem', tab: 'Ausrüstung', level: 30 });
    expect(parse('#cyclone/Lootfilter/65')).toMatchObject({ tab: 'Lootfilter', level: 65 });
    expect(parse('#alle/stile/c=Witch&sort=4')).toEqual({ page: 'catalog', panel: 'stile', query: 'c=Witch&sort=4' });
    expect(parse('#buildflix')).toEqual({ page: 'buildflix' });
  });

  it('fängt kaputte Links ab', () => {
    expect(parse('#gibtsnicht/Fertigkeiten')).toMatchObject({ page: 'catalog' });
    expect(parse('#totem/%E0%A4%A/abc')).toEqual({ page: 'build', id: 'totem', tab: 'Überblick', level: undefined });
    expect(parse('#vergleich/totem,quatsch,totem,cyclone')).toEqual({ page: 'compare', ids: ['totem', 'cyclone'] });
  });

  it('erzeugt Links, die wieder dasselbe ergeben', () => {
    expect(parse(buildHref('totem', 'Ausrüstung', 60))).toEqual({ page: 'build', id: 'totem', tab: 'Ausrüstung', level: 60 });
    expect(buildHref('totem', 'Werte', 90)).toBe('#totem/Werte');
    expect(buildHref('totem', 'Lootfilter', 1)).toBe('#totem/Lootfilter');
    expect(catalogHref()).toBe('#alle');
    expect(parse(compareHref(['totem', 'fireballs']))).toEqual({ page: 'compare', ids: ['totem', 'fireballs'] });
  });
});
