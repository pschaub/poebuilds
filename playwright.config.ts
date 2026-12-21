import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 4 : 5,
  reporter: ci ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://127.0.0.1:4173/', locale: 'de-DE', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'handy', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  // Geprüft wird die fertige Seite, so wie sie auch veröffentlicht wird.
  webServer: { command: 'npm run build && npm run preview -- --strictPort', url: 'http://127.0.0.1:4173/', reuseExistingServer: false },
});
