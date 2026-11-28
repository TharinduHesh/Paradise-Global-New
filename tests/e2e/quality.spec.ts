import { expect, test } from '../fixtures/browser';

test('mobile menu contains keyboard focus and restores it after Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/properties');
  const opener = page.getByRole('button', { name: 'Toggle menu' });
  await opener.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Toggle menu' });
  await expect(menu).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  const last = await menu.evaluate((element) => element.contains(document.activeElement) && document.activeElement?.textContent);
  expect(last).toBeTruthy();
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: /Home/i })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('private pages and APIs avoid caching while fingerprinted assets are immutable', async ({ page, request }) => {
  let settingsRequests = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/settings') settingsRequests++;
  });
  const response = await page.goto('/');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect.poll(() => settingsRequests).toBe(1);
  const policy = await response?.headerValue('content-security-policy');
  expect(policy).toContain("style-src 'self' 'sha256-");
  expect(policy).not.toContain('unsafe-inline');
  const style = await page.locator('link[href^="/assets/"][rel="stylesheet"]').getAttribute('href');
  expect(style).toBeTruthy();
  const asset = await request.head(style!);
  expect(asset.ok()).toBe(true);
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  for (const path of ['/admin/login', '/review-moderation', '/api/admin/me', '/api/reviews']) {
    const privateResponse = await request.get(path);
    expect(privateResponse.headers()['cache-control'], path).toBe('no-store');
    expect(privateResponse.headers()['referrer-policy'], path).toBe('no-referrer');
  }
});

test('the approved first-visit intro still appears and finishes with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const intro = page.getByRole('status', { name: 'Loading Paradise Global Leisures' });
  await expect(intro).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-intro-done', '', { timeout: 10_000 });
  await expect(intro).toBeHidden({ timeout: 10_000 });
});
