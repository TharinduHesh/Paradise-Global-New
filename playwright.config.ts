import { defineConfig, devices } from '@playwright/test';

const baseURL = 'https://localhost:' + Number(process.env.PGL_TEST_PORT || 43173);
const artifacts = process.env.PGL_TEST_ARTIFACTS_DIR || 'test-artifacts';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 3,
  timeout: 45_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: artifacts + '/playwright', open: 'never' }],
    ['json', { outputFile: artifacts + '/playwright-results.json' }],
  ],
  outputDir: artifacts + '/browser',
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chromium', testMatch: /public\.spec\.ts/, use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node tests/pages-server.mjs',
    url: baseURL + '/api/contact',
    env: { PGL_TEST_TLS: '1' },
    ignoreHTTPSErrors: true,
    timeout: 120_000,
    reuseExistingServer: false,
    stdout: 'pipe',
  },
});
