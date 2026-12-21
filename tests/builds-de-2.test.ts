import { expect, it } from 'vitest';
import { openAll } from './pages';

it('zeigt alle Builds fehlerfrei an (de, Teil 3 von 3)', async () => {
  expect(await openAll('de', 2, 3)).toBeGreaterThan(400);
}, 120_000);
