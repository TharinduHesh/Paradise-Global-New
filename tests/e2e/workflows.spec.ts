import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { expect, isolateBrowser, test } from '../fixtures/browser';

type Mail = { to: string[]; text: string };
const secureCookie = /HttpOnly; Secure; SameSite=Strict/;
const propertyPath = '/properties/luxury-beachfront-villa-unawatuna';

async function signIn(page: Page, role: 'admin' | 'manager') {
  await page.goto('/admin/login');
  await page.getByPlaceholder('example@paradise.com').fill(role + '@example.test');
  await page.locator('input[type=password]').fill('F7!mQ2%zt4&Vx9R');
  const response = page.waitForResponse((request) => new URL(request.url()).pathname === '/api/admin/login');
  await page.getByRole('button', { name: 'Sign in securely' }).click();
  const login = await response;
  expect(login.status()).toBe(200);
  expect(await login.headerValue('set-cookie')).toMatch(secureCookie);
  await expect(page).toHaveURL(role === 'admin' ? /\/admin$/ : /\/admin\/enquiries$/);
  await expect(page.getByRole('heading', { name: role === 'admin' ? 'Dashboard' : 'Enquiry Inbox' })).toBeVisible();
}

async function findMail(request: APIRequestContext, text: string) {
  let match: Mail | undefined;
  await expect.poll(async () => {
    const response = await request.get('/__test/mailbox');
    const emails = await response.json() as Mail[];
    match = emails.find((mail) => mail.to.includes('manager@example.test') && mail.text.includes(text));
    return Boolean(match);
  }).toBe(true);
  return match!;
}

function localModerationLink(email: Mail, action: 'Approve' | 'Reject') {
  const origin = new RegExp(action + ' review: (https://paradisegloballeisures\\.com/review-moderation#token=[a-f0-9]{64})');
  const productionLink = new URL(email.text.match(origin)![1]);
  // Use the same fragment with the isolated local server.
  return productionLink.pathname + productionLink.hash;
}

test('contact and property enquiry forms submit to the Pages API and appear in the Admin inbox', async ({ page }) => {
  const refs: string[] = [];
  for (const path of ['/contact', propertyPath]) {
    const reference = 'Audit-' + randomUUID();
    refs.push(reference);
    await page.goto(path);
    const form = page.locator('main form');
    await form.getByLabel('Full Name', { exact: false }).fill(reference);
    await form.getByLabel('Email Address', { exact: false }).fill(reference + '@example.test');
    await form.getByLabel('Message', { exact: false }).fill('Please provide more information about this enquiry.');
    const response = page.waitForResponse((result) => result.url().endsWith('/api/contact') && result.request().method() === 'POST');
    await form.getByRole('button', { name: /send/i }).click();
    expect((await response).status()).toBe(201);
    await expect(page.getByText(/your enquiry has been received/i)).toBeVisible();
  }
  await signIn(page, 'admin');
  await page.goto('/admin/enquiries');
  for (const reference of refs) await expect(page.getByText(reference, { exact: true }).first()).toBeVisible();
  const opener = page.getByRole('button', { name: refs[0], exact: true });
  await opener.press('Enter');
  const dialog = page.getByRole('dialog', { name: refs[0], exact: true });
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Delete enquiry' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Close enquiry' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test.describe('admin activity timestamps', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('shows Sri Lanka time across midnight in Recent Activity and Activity Logs', async ({ page }) => {
    const activity = [{
      id: 'activity-fixture', user_name: 'Test Admin', action: 'login', entity_type: 'session',
      entity_id: null, created_at: '2026-11-30 21:15:30',
    }];
    await page.route('**/api/admin/dashboard', (route) => route.fulfill({ json: { metrics: {}, activity } }));
    await page.route('**/api/admin/activity', (route) => route.fulfill({ json: { activity } }));

    await signIn(page, 'admin');
    await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible();
    const timestamp = page.locator('time');
    const expected = '1 Dec 2026, 02:45:30 (Sri Lanka time)';
    await expect(timestamp).toHaveText(expected);
    await expect(timestamp).toHaveAttribute('datetime', '2026-11-30T21:15:30.000Z');

    await page.getByRole('link', { name: 'Activity Logs' }).click();
    await expect(page.getByRole('heading', { name: 'Activity Logs' })).toBeVisible();
    await expect(timestamp).toHaveText(expected);
    await expect(timestamp).toHaveAttribute('datetime', '2026-11-30T21:15:30.000Z');
  });
});

test('maintenance preview loads its design without the admin sidebar', async ({ page }) => {
  await page.route('**/api/admin/settings', (route) => route.fulfill({ json: {
    settings: { maintenance: { design: 'launch', enabled: false, reopeningAt: '2026-12-01T09:00' } },
  } }));
  await signIn(page, 'admin');
  await page.getByRole('link', { name: 'Maintenance Mode' }).click();
  await page.getByRole('link', { name: 'Preview maintenance page' }).click();
  await expect(page).toHaveURL(/\/admin\/maintenance-preview$/);
  await expect(page.getByRole('heading', { name: /Launching Soon!/ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Admin sections' })).toHaveCount(0);
  await expect(page.getByRole('main')).toHaveCount(1);

  const logo = page.getByRole('img', { name: 'Paradise Global Leisures logo' });
  await expect(logo).toHaveCSS('object-fit', 'contain');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(logo).toHaveCSS('width', '60px');
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Close preview' }).click();
  await expect(page.getByRole('heading', { name: 'Maintenance Mode' })).toBeVisible();
});

test('anonymous customers and managers are blocked from restricted pages and APIs', async ({ page, request }) => {
  await page.goto('/admin/reviews');
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await request.get('/api/admin/reviews')).status()).toBe(401);
  expect((await request.get('/api/admin/dashboard')).status()).toBe(401);
  expect((await request.post('/api/review-moderation', { data: { step: 'confirm', action: 'approve' } })).status()).toBe(404);
  await signIn(page, 'manager');
  await expect(page.getByRole('link', { name: 'Review Management' })).toBeVisible();
  for (const path of ['/admin/users', '/admin/content', '/api/admin/settings', '/api/admin/activity', '/api/admin/enquiries?format=csv']) {
    expect((await page.request.get(path)).status(), path).toBe(403);
  }
});

test('email approval needs a human confirmation, updates both dashboards, and maintains privacy', async ({ page, context, request, browser, baseURL }) => {
  test.setTimeout(90_000);
  const name = 'Review ' + randomUUID();
  const email = randomUUID() + '@example.test';
  const message = 'The audit team appreciated the clear updates and friendly support.';
  await page.goto('/reviews');
  const form = page.locator('main form');
  const rating = form.getByRole('radio', { name: '5 stars' });
  await rating.press('Space');
  await expect(rating).toBeChecked();
  await form.getByLabel('Your Name', { exact: false }).fill(name);
  await form.getByLabel('Email Address', { exact: false }).fill(email);
  await form.getByLabel('Your Review', { exact: false }).fill(message);
  await form.getByRole('button', { name: 'Submit Review' }).click();
  await expect(page.getByText('Thank You for Your Review!')).toBeVisible();
  const approve = localModerationLink(await findMail(request, name), 'Approve');
  const publicReviews = async () => (await request.get('/api/reviews')).text();
  expect(await publicReviews()).not.toContain(name);

  // A GET, followed by the JavaScript preview that a browser-based scanner might load.
  await request.get(approve.split('#')[0]);
  await page.goto(approve);
  await expect(page.getByRole('heading', { name: 'Approve this review?' })).toBeVisible();
  expect(await publicReviews()).not.toContain(name);

  await signIn(page, 'manager');
  await page.goto('/admin/reviews');
  const managerCard = page.locator('article').filter({ hasText: name });
  await expect(managerCard.getByText('Pending', { exact: true })).toBeVisible();
  const adminContext = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  await isolateBrowser(adminContext, baseURL!);
  try {
    const adminPage = await adminContext.newPage();
    await signIn(adminPage, 'admin');
    await adminPage.goto('/admin/reviews');
    const adminCard = adminPage.locator('article').filter({ hasText: name });
    await expect(adminCard.getByText('Pending', { exact: true })).toBeVisible();

    const moderation = await context.newPage();
    await moderation.goto(approve);
    await moderation.getByRole('button', { name: 'Confirm approval and publish' }).click();
    await expect(moderation.getByRole('heading', { name: /review.*(approved|published)/i })).toBeVisible();
    await moderation.close();
    expect(await publicReviews()).toContain(name);
    expect(await publicReviews()).not.toContain(email);
    const reopened = await context.newPage();
    await reopened.goto(approve);
    await expect(reopened.getByRole('heading', { name: 'Link unavailable' })).toBeVisible();
    await reopened.close();

    const publishedReviews = await context.newPage();
    await publishedReviews.goto('/reviews');
    await expect(publishedReviews.getByText(name, { exact: true })).toBeVisible();
    await expect(publishedReviews.getByText(email, { exact: false })).toHaveCount(0);
    await publishedReviews.close();

    await page.reload();
    await adminPage.reload();
    await page.getByRole('button', { name: /^Published/ }).click();
    await adminPage.getByRole('button', { name: /^Published/ }).click();
    await expect(managerCard.getByText('Published', { exact: true })).toBeVisible();
    await expect(adminCard.getByText('Published', { exact: true })).toBeVisible();
    await expect(managerCard.getByRole('button', { name: /delete review/i })).toHaveCount(0);
    await managerCard.getByRole('button', { name: 'Hide', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /hidden/i })).toBeVisible();
    await page.getByRole('button', { name: /^Hidden/ }).click();
    await expect(managerCard.getByText('Hidden', { exact: true })).toBeVisible();
    expect(await publicReviews()).not.toContain(name);
    await adminPage.reload();
    await adminPage.getByRole('button', { name: /^Hidden/ }).click();
    await expect(adminCard.getByText('Hidden', { exact: true })).toBeVisible();
  } finally {
    await adminContext.close();
  }
});

test('email rejection keeps a review off the public site', async ({ page, request }) => {
  const name = 'Rejection ' + randomUUID();
  const response = await request.post('/api/reviews', {
    data: { name, email: randomUUID() + '@example.test', rating: 3, message: 'This isolated review should never appear publicly.', turnstileToken: 'fixture-turnstile:review' },
  });
  expect(response.status()).toBe(201);
  await page.goto(localModerationLink(await findMail(request, name), 'Reject'));
  await page.getByLabel(/reason/i).fill('Synthetic moderation reason');
  await page.getByRole('button', { name: 'Confirm rejection' }).click();
  await expect(page.getByRole('heading', { name: /review.*rejected/i })).toBeVisible();
  expect(await (await request.get('/api/reviews')).text()).not.toContain(name);
});

test('an admin adds a hospitality listing with an uploaded photo and visitors can book it', async ({ page }) => {
  const name = 'Audit Lagoon Villa ' + randomUUID().slice(0, 6);
  const bookingUrl = 'https://www.booking.com/hotel/lk/audit-lagoon-villa.html';
  // Hebrew translation is unavailable on the test server; save the English anyway.
  page.on('dialog', (dialog) => void dialog.accept());
  await signIn(page, 'admin');
  await page.goto('/admin/hospitality');
  await page.getByRole('button', { name: 'Add listing' }).click();
  const form = page.locator('form');
  await form.getByLabel('Villa, resort or hotel name').fill(name);
  await form.getByLabel('Category').selectOption('Villa');
  await form.getByLabel('District').selectOption('Galle');
  await form.getByLabel('Complete address').fill('12 Lighthouse Street, Galle Fort');
  await form.getByLabel('Short description (listing card)').fill('A quiet villa beside the lagoon.');
  await form.getByLabel('Full description (details page)').fill('Three bedrooms around a private pool.');
  await form.locator('input[type=file]').setInputFiles('public/leadership-owner.jpg');
  await expect(form.getByText('Cover', { exact: true })).toBeVisible({ timeout: 20_000 });
  await form.getByRole('button', { name: 'Add room category' }).click();
  await form.getByLabel('Room 1 name').fill('Garden Suite');
  await form.getByLabel('Facilities & amenities').fill('Private pool\nFree Wi-Fi');
  await form.getByLabel('Booking.com link').fill(bookingUrl);

  await form.getByRole('button', { name: 'Preview listing' }).click();
  const preview = page.getByRole('dialog', { name: 'Preview' });
  await expect(preview.getByRole('heading', { name })).toHaveCount(2);
  await preview.getByRole('button', { name: 'Close preview' }).click();

  const saved = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/admin/content' && response.request().method() === 'POST');
  await form.getByRole('button', { name: 'Add listing' }).click();
  expect((await saved).status()).toBe(200);

  await page.goto('/hospitality');
  const card = page.locator('article', { hasText: name });
  await expect(card.getByText('Galle District', { exact: true })).toBeVisible();
  await expect(card.getByText('Private pool')).toBeVisible();
  const book = card.getByRole('link', { name: `Book ${name} on Booking.com (opens in a new tab)` }).last();
  await expect(book).toHaveAttribute('href', bookingUrl);
  await expect(book).toHaveAttribute('target', '_blank');
  await card.getByRole('link', { name: `See More: ${name}` }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Garden Suite' })).toBeVisible();
  await expect(page.getByText('Free Wi-Fi')).toBeVisible();
  await expect(page.getByRole('link', { name: `Book ${name} on Booking.com (opens in a new tab)` })).toHaveAttribute('href', bookingUrl);
});
