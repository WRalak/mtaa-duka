import { defineConfig } from '@playwright/test';

/**
 * Smoke tests against a running admin (local `next start`, or a deployed environment in deploy-admin.yml).
 * ADMIN_BASE_URL selects the target; nothing here signs in or changes data.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: process.env.ADMIN_BASE_URL ?? 'http://localhost:3000', trace: 'off' },
});
