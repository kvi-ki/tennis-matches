import { defineConfig, devices } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 3417;

const WRITES = '**/results.spec.ts';

const iPhone = { ...devices['iPhone 13'], browserName: 'chromium' as const };

const desktop = devices['Desktop Chrome'];

process.env.E2E_LEAGUE_DATA_FILE ??= path.join(
  mkdtempSync(path.join(tmpdir(), 'tennis-e2e-')),
  'leagueData.json'
);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry'
  },
  webServer: {
    command: `pnpm exec next build && pnpm exec next start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      LEAGUE_DATA_FILE: process.env.E2E_LEAGUE_DATA_FILE,
      GITHUB_TOKEN: '',
      ALLOW_PHONE_SIGN_IN: 'true',
      SESSION_SECRET: 'e2e-session-secret',
      PLAYERS: JSON.stringify({
        '600000001': {
          name: 'Javier Salinas',
          email: 'javier@example.com',
          admin: true
        },
        '600000002': {
          name: 'Alejandro Rodriguez',
          email: 'alejandro@example.com'
        },
        '600000003': { name: 'Marc Ramon', email: 'marc@example.com' },
        '600000004': { name: 'Daniel Chismol', email: 'daniel@example.com' }
      })
    }
  },
  projects: [
    { name: 'iPhone 13', use: iPhone, testIgnore: WRITES },
    { name: 'Desktop Chrome', use: desktop, testIgnore: WRITES },
    // Tests that write results run one at a time, after the rest, on a fresh copy of the data.
    {
      name: 'iPhone 13 · resultados',
      use: iPhone,
      testMatch: WRITES,
      dependencies: ['iPhone 13', 'Desktop Chrome']
    },
    {
      name: 'Desktop Chrome · resultados',
      use: desktop,
      testMatch: WRITES,
      dependencies: ['iPhone 13 · resultados']
    }
  ]
});
