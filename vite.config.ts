import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: Der Build läuft auf jeder Domain und in jedem Unterordner.
  base: './',
  server: { host: '127.0.0.1', port: 5174 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: { target: 'es2022' },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'https://mock.local/' } },
    setupFiles: ['tests/setup.ts'],
    maxWorkers: 6,
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      thresholds: { 100: true },
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/data/types.ts'],
      reporter: ['text', 'json', 'json-summary'],
    },
  },
});
