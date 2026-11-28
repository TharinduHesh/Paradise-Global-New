import type { Page } from '@playwright/test';
import { properties } from '../../src/data/properties';
import { services } from '../../src/data/services';
import { expect, test } from '../fixtures/browser';

const property = properties[0];
const paths = [
  '/', '/about', '/services', '/properties', '/destinations', '/projects', '/contact',
  '/reviews', '/privacy-policy', '/terms-of-service', '/unknown-audit-page',
  ...services.map(({ slug }) => '/services/' + slug), '/services/architectural-support',
  ...properties.map(({ slug }) => '/properties/' + slug),
];
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() =>
  document.documentElement.scrollWidth - document.documentElement.clientWidth,
)).toBeLessThanOrEqual(1);

for (const path of paths) {
  test(`public route renders at ${path}`, async ({ page }) => {
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page).toHaveTitle(/Paradise Global Leisures/i);
    await noOverflow(page);
  });
}

test('navigation switches to Hebrew and keeps RTL on reload', async ({ page }) => {
  await page.goto('/');
  const switchLanguage = page.locator('button[lang=he]:visible').first();
  if (!(await switchLanguage.isVisible())) await page.getByRole('button', { name: /toggle menu/i }).first().click();
  await switchLanguage.click();
  await page.goto('/contact');
  await expect(page.locator('html')).toHaveAttribute('lang', 'he');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('main h1')).toContainText(/[\u0590-\u05ff]/);
  await noOverflow(page);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('public navigation opens property and legal pages', async ({ page }) => {
  await page.goto('/');
  await page.locator('main a[href="/properties"]').first().click();
  await expect(page).toHaveURL(/\/properties$/);
  await page.locator('footer a[href="/privacy-policy"]').click();
  await expect(page).toHaveURL(/\/privacy-policy$/);
});

test('filters by location and property type, then clears the selection', async ({ page }) => {
  await page.goto('/properties');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  const controls = page.locator('#property-filter-fields');
  if (!(await controls.isVisible())) await page.getByRole('button', { name: 'Filter Properties' }).click();
  await expect(controls).toBeVisible();
  const listing = (slug: string) => page.locator(`main a[href="/properties/${slug}"]`);
  await expect(listing(property.slug).first()).toBeVisible();
  await controls.getByLabel('Location', { exact: true }).selectOption('Unawatuna');
  await expect(listing('surf-villa-weligama')).toHaveCount(0);
  await controls.getByLabel('Property Type').selectOption('Land');
  await expect(page.getByText(/no properties found/i)).toBeVisible();
  await page.getByRole('button', { name: 'Clear Filters', exact: true }).first().click();
  await expect(listing('surf-villa-weligama').first()).toBeVisible();
});

test('property gallery changes image', async ({ page }) => {
  await page.goto('/properties/' + property.slug);
  const next = page.getByRole('button', { name: 'Next photo' });
  await next.click();
  await expect(page.locator(`main img[src="${property.images![1]}"]`).first()).toBeVisible();
});

test('property filters and navigation fit phone, tablet, and desktop widths in Hebrew', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pgl-language', 'he'));
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/properties');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('main h1')).toContainText(/[\u0590-\u05ff]/);
    await noOverflow(page);
    const filters = page.locator('#property-filter-fields');
    if (!(await filters.isVisible())) await page.locator('button[aria-controls="property-filter-fields"]').click();
    await expect(filters).toBeVisible();
    await noOverflow(page);
  }
});
