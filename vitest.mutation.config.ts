import { mergeConfig } from 'vitest/config';
import config from './vite.config';

/** Mutationstests brauchen schnelle Prüfungen. Der Durchlauf durch alle Builds und Daten ändert am Ergebnis kaum etwas. */
export default mergeConfig(config, { test: { exclude: ['tests/builds-*.test.ts', 'tests/data.test.ts'] } });
