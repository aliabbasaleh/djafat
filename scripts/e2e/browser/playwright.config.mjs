// FEAT-037 (F-71): the browser journey, run by run.mjs once the API and the four apps are up.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.mjs$/,
  timeout: 5 * 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../../.cache/e2e/report' }]],
  outputDir: '../../../.cache/e2e/results',
  use: {
    // FEAT-040: Caddy's own test certificate (HTTPS like production).
    ignoreHTTPSErrors: true,
    // The Chrome installed on the machine (and on GitHub's runners): no browser download.
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'fr-FR',
    timezoneId: 'Africa/Ndjamena',
  },
});
