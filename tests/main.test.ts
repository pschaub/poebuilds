import { act } from 'preact/test-utils';
import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
});

it('startet mit dem Katalog', async () => {
  await import('../src/main');
  expect(document.querySelector('#app .top')).not.toBeNull();
  expect(document.querySelectorAll('#app .welcome')).toHaveLength(1);
});

it('bietet bei fehlender Verbindung an, neu zu laden', async () => {
  const real = fetch;
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
  await import('../src/main');
  expect(document.querySelector('h1')!.textContent).toBe('Die Übersicht konnte nicht geladen werden');
  // jsdom kann nicht neu laden und meldet das nur.
  await act(() => document.querySelector<HTMLElement>('#app button')!.click());
  expect(log).toHaveBeenCalled();
  vi.stubGlobal('fetch', real);
});
