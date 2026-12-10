import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration.
 * Requires backend running on :8081 — webServer only starts the frontend.
 */
export default defineConfig({
  testDir: './e2e',
  /* All tests share one real backend and database, so they run one at a time */
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  /* Start Angular dev server before tests */
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
