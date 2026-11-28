import { defineConfig, devices } from '@playwright/test';
import { resolve } from 'node:path';

const port = Number(process.env.PGL_TEST_PORT || 43190);
const baseURL = 'https://localhost:' + port;
const root = resolve('test-artifacts/phase2/visual');
const assets = process.env.PGL_TEST_ASSETS_DIR || 'dist';

export default defineConfig({
  testDir: 'tests/visual',
  timeout: 120_000,
  workers: 3,
  updateSnapshots: 'none',
  snapshotPathTemplate: root + '/before/{projectName}/{arg}{ext}',
  outputDir: root + '/comparisons',
  reporter: [['list'], ['html', { outputFolder: root + '/report', open: 'never' }], ['json', { outputFile: root + '/results.json' }]],
  expect: { toHaveScreenshot: { threshold: 0.1, maxDiffPixelRatio: 0.0005, timeout: 10_000 } },
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'Asia/Colombo',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 960 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: 'node tests/pages-server.mjs',
    url: baseURL + '/api/contact',
    env: { PGL_TEST_TLS: '1', PGL_TEST_PORT: String(port), PGL_TEST_ASSETS_DIR: assets },
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
