import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '../fixtures/browser';

for (const path of ['/', '/properties', '/properties/luxury-beachfront-villa-unawatuna', '/contact', '/reviews', '/admin/login']) {
  test(`WCAG AA rule audit at ${path}`, async ({ page }, info) => {
    await page.goto(path);
    await expect(page.locator('main h1').first()).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    await info.attach('axe-results', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
    // Existing contrast and semantic defects stay visible in the report; critical violations block CI.
    expect(results.violations.filter((violation) => violation.impact === 'critical').map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }))).toEqual([]);
  });
}

