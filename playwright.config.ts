import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests: the real app, a real browser, a real database.
 *
 * They run against a production build (`npm run build:no-migrate` first) and
 * a seeded database, and sign in as the seeded accounts. Each test starts by
 * resetting what it is about to change and restores it at the end, so the
 * suite can be run again and again on one database.
 *
 * One worker: the tests share those accounts, so they must not overlap.
 */
const PORT = Number(process.env.E2E_PORT ?? 3200);
const BASE_URL = `http://localhost:${PORT}`;

/**
 * These tests sign in as real accounts and change their progress, so they only
 * ever run against a database on this machine. The shared database is never a
 * valid target, whatever `.env` happens to point at.
 */
function assertLocalDatabase(): void {
  const url = process.env.DATABASE_URL ?? '';
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    // Left empty: an unreadable URL is refused below.
  }
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
    throw new Error(
      'Browser tests only run against a local database. DATABASE_URL must point at localhost (npm run db:up).'
    );
  }
}
assertLocalDatabase();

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
    // Always start the server from the current build, never adopt whatever
    // happens to be listening on the port.
    reuseExistingServer: false,
    timeout: 120_000,
    // The app reads the host off each request, so it needs no AUTH_URL here.
    env: { AUTH_TRUST_HOST: 'true' },
  },
});
