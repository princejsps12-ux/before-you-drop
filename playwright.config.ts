import { defineConfig, devices } from '@playwright/test';

// Lets several test runs share servers that are already up.
const reuseExistingServer = process.env['E2E_REUSE'] === '1';
const portal = /(portal|results|story)\.spec/;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 20_000,
  expect: { timeout: 7_000 },
  use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testMatch: portal, use: { ...devices['Desktop Chrome'], permissions: ['clipboard-read', 'clipboard-write'] } },
    { name: 'phone', testMatch: portal, use: { ...devices['iPhone 14'] } },
    { name: 'extension', testMatch: /extension\.spec/ },
  ],
  // Run "npm run build" first. The app talks to the stand-in, never to the real GradBuddy.
  webServer: [
    { command: 'node e2e/mock-gradbuddy.ts', url: 'http://localhost:4010', reuseExistingServer },
    {
      command: 'npm start',
      url: 'http://localhost:3000',
      reuseExistingServer,
      env: { GRADBUDDY_TEST_URL: 'http://localhost:4010', GRADBUDDY_TIMEOUT_MS: '1000' },
    },
  ],
});
