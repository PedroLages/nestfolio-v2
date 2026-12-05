import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { existsSync } from 'node:fs';

// The app runs on this worktree's stack port (scripts/stack.ts writes PORT into .env.local).
if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local');
const port = Number(process.env.PORT ?? 56010);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  // Tests share one seeded database; keep them in one worker so seeds and clocks don't race.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  globalSetup: './e2e/global-setup.ts',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm start',
    url: `${baseURL}/healthz`,
    env: { PORT: String(port), NESTFOLIO_IBKR_CONFIG: path.resolve('.stack/e2e-ibkr.json') },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
  },
});
