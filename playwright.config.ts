import { defineConfig, devices } from '@playwright/test';

const port = 4174;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI's default is half the cores, and its runners have few to begin with.
  ...(process.env.CI ? { workers: '100%' } : {}),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'on-first-retry' },
  // The pages load the built library from dist/, so run `pnpm build` first.
  webServer: {
    command: 'node e2e/static-server.mjs',
    env: { PORT: String(port) },
    url: `http://localhost:${port}/e2e/pages/harness.html`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
