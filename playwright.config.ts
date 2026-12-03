import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests: the real app, a real browser, a real database.
 *
 * They run against a production build (`npm run build:no-migrate` first) and
 * a seeded database, and sign in as the seeded accounts. Every test puts back
 * what it changes, so the suite can be run again and again on one database.
 *
 * One worker: the tests share those accounts, so they must not overlap.
 */
const PORT = Number(process.env.E2E_PORT ?? 3200);
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    // Signs in once per account; the other projects reuse those sessions.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'desktop', dependencies: ['setup'], use: { ...devices['Desktop Chrome'] } },
    // The narrowest width the app supports.
    {
      name: 'phone',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 400, height: 860 } },
    },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `${BASE_URL}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // The app reads the host off each request, so it needs no AUTH_URL here.
    env: { AUTH_TRUST_HOST: 'true' },
  },
});
