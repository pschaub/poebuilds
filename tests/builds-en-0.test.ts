import { expect, it } from 'vitest';
import { openAll } from './pages';

it('zeigt alle Builds fehlerfrei an (en, Teil 1 von 3)', async () => {
  expect(await openAll('en', 0, 3)).toBeGreaterThan(400);
}, 120_000);
