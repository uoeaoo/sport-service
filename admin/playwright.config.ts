import { defineConfig, devices } from '@playwright/test';

/**
 * E2E формы админки.
 *
 * Backend поднимается скриптом backend/scripts/e2e-server.mjs с in-memory MongoDB,
 * админка — dev-сервером Vite на 5173 (проксирует /api на 3000).
 *
 * Локально браузеры Playwright лежат в workspace: PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers
 * (см. README). В CI — стандартный путь.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/admin.json' },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      command: 'node ../backend/scripts/e2e-server.mjs',
      url: 'http://127.0.0.1:3000/api/v1/health',
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      // Явно на IPv4: в CI localhost может резолвиться в ::1, и Playwright
      // не дождётся сервер на 127.0.0.1.
      command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
});
