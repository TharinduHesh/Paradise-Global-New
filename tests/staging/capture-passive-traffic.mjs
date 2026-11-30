import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const origin = (process.env.TEST_ORIGIN || '').replace(/\/$/, '');
const loopback = ['http://localhost:43173', 'http://127.0.0.1:43173'].includes(origin);
const approvedStaging = /^https:\/\/(?:staging|qa|preview)[.-][a-z0-9.-]+$/i.test(origin)
  && origin === process.env.APPROVED_STAGING_ORIGIN;
if (!loopback && !approvedStaging) throw new Error('Set TEST_ORIGIN to the loopback test server or an explicitly approved staging origin.');

const output = process.env.PGL_ZAP_ARTIFACT_DIR || 'test-artifacts/zap';
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ recordHar: { path: join(output, 'public-traffic.har') } });
  try {
    // Passive ZAP input only. No forms, staff sessions, tokens or third-party requests.
    await context.route('**/*', (route) => {
      const request = route.request();
      return new URL(request.url()).origin === origin && request.method() === 'GET'
        ? route.continue()
        : route.abort();
    });
    const page = await context.newPage();
    for (const path of ['/', '/properties', '/contact', '/reviews', '/admin/login', '/api/settings', '/api/reviews']) {
      const response = await page.goto(origin + path, { waitUntil: 'networkidle' });
      if (!response?.ok()) throw new Error(`Unexpected response for ${path}: ${response?.status()}`);
    }
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
}
