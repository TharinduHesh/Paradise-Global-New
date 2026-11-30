import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { isolateBrowser } from '../fixtures/browser';

const publicPages = [
  '/', '/about', '/services', '/services/plan-approvals', '/properties',
  '/properties/luxury-beachfront-villa-unawatuna', '/destinations', '/projects',
  '/reviews', '/contact', '/privacy-policy', '/terms-of-service',
];
const rtlPages = ['/', '/services', '/properties', '/properties/luxury-beachfront-villa-unawatuna', '/contact', '/reviews'];
const mediaHosts = new Set(['images.unsplash.com', 'images.pexels.com', 'fonts.googleapis.com', 'fonts.gstatic.com']);
const visualRoot = resolve('test-artifacts/phase2/visual');
const isBaseline = process.env.PGL_VISUAL_RECORD === '1';

async function visit(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'load' });
  await expect(page.getByRole('main').getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Full-page capture includes below-the-fold image content at every viewport.
    for (const image of document.images) image.loading = 'eager';
    // Trigger the same lazy images and intersection animations as a visitor scrolling the page.
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      window.scrollTo(0, y);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    window.scrollTo(0, 0);
    await Promise.all(Array.from(document.images)
      .map((image) => image.decode().catch(() => {})));
    const webAnimations = document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
    await Promise.all(webAnimations.map((animation) => animation.finished.catch(() => {})));
  });
  await page.waitForLoadState('networkidle');
}

test.beforeEach(async ({ context, page, baseURL }, info) => {
  await isolateBrowser(context, baseURL!);
  // Capture approved public assets once. Replay the same responses for both builds.
  await page.route((url) => mediaHosts.has(url.hostname) && url.protocol === 'https:', async (route) => {
    const key = createHash('sha256').update(route.request().url()).digest('hex');
    const directory = resolve(visualRoot, 'external', info.project.name);
    const base = resolve(directory, key);
    const saved = await readFile(base + '.json', 'utf8').catch(() => '');
    if (saved) {
      const metadata = JSON.parse(saved) as { status: number; headers: Record<string, string> };
      await route.fulfill({ ...metadata, body: await readFile(base + '.body') });
      return;
    }
    if (!isBaseline) {
      await route.abort();
      throw new Error('No visual baseline response for ' + route.request().url());
    }
    let status = 503;
    let headers: Record<string, string> = {};
    let body: Buffer = Buffer.alloc(0);
    const response = await route.fetch({ timeout: 8000, maxRedirects: 0 }).catch(() => undefined);
    if (response) {
      status = response.status();
      for (const name of ['content-type', 'access-control-allow-origin', 'location']) {
        if (response.headers()[name]) headers[name] = response.headers()[name];
      }
      body = await response.body().catch(() => Buffer.alloc(0));
    }
    await mkdir(directory, { recursive: true });
    await writeFile(base + '.body', body);
    await writeFile(base + '.json', JSON.stringify({ url: route.request().url(), status, headers }));
    await route.fulfill({ status, headers, body });
  });
});

async function capture(page: Page, name: string, project: string) {
  const options = { fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css' } as const;
  try {
    await expect(page).toHaveScreenshot(name, options);
  } finally {
    if (!isBaseline) {
      const path = resolve(visualRoot, 'after', project, name);
      await mkdir(dirname(path), { recursive: true });
      await page.screenshot({ ...options, path });
    }
  }
}

for (const [language, paths] of [['en', publicPages], ['he', rtlPages]] as const) {
  for (const path of paths) {
    test(`${language} ${path}`, async ({ page }, info) => {
      await page.addInitScript((locale) => localStorage.setItem('pgl-language', locale), language);
      await visit(page, path);
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'he' ? 'rtl' : 'ltr');
      await capture(page, language + '-' + (path === '/' ? 'home' : path.slice(1).replaceAll('/', '-')) + '.png', info.project.name);
    });
  }
}

test('staff sign-in', async ({ page }, info) => {
  await visit(page, '/admin/login');
  await capture(page, 'staff-sign-in.png', info.project.name);
});

for (const role of ['admin', 'manager'] as const) {
  test(role + ' dashboard and reviews', async ({ page }, info) => {
    await visit(page, '/admin/login');
    await page.getByPlaceholder('example@paradise.com').fill(role + '@example.test');
    await page.locator('input[type=password]').fill('F7!mQ2%zt4&Vx9R');
    await page.getByRole('button', { name: 'Sign in securely' }).click();
    const dashboard = role === 'admin' ? '/admin' : '/admin/enquiries';
    await expect(page).toHaveURL(new RegExp(dashboard + '$'));
    // Staff sign-in updates the shared synthetic audit log while these snapshots run in parallel.
    await page.route('**/api/admin/dashboard', async (route) => {
      const response = await route.fetch();
      if (!response.ok()) { await route.fulfill({ response }); return; }
      const dashboard = await response.json();
      await route.fulfill({ response, json: { ...dashboard, activity: [] } });
    });
    await visit(page, dashboard);
    await capture(page, role + '-dashboard.png', info.project.name);
    await visit(page, '/admin/reviews');
    await capture(page, role + '-reviews.png', info.project.name);
  });
}
