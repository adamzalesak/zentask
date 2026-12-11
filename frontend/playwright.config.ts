import {defineConfig, devices} from '@playwright/test';

/**
 * E2E against the real stack (ADR 0014): the API from `make up` on :8000 and the Vite
 * dev server on :5173 (started here unless already running).
 *
 * CHROME_PATH: optional path to a preinstalled Chrome/Chromium, for machines where
 * `npx playwright install` cannot download browsers.
 */
export default defineConfig({
  testDir: './e2e',
  // Screenshots are produced by `make screenshots` only (SCREENSHOTS=1).
  grepInvert: process.env.SCREENSHOTS ? undefined : /@screenshots/,
  grep: process.env.SCREENSHOTS ? /@screenshots/ : undefined,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', {open: 'never'}]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    // CI retries once; the retry records a trace that the uploaded report can replay.
    trace: 'on-first-retry',
    launchOptions: process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {},
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
