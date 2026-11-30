import { test as base, type BrowserContext } from '@playwright/test';

export async function isolateBrowser(context: BrowserContext, baseURL: string) {
  const origin = new URL(baseURL).origin;
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin ? route.continue() : route.abort();
  });
  // Exercises the real client widget adapter without contacting Cloudflare.
  await context.addInitScript(() => {
    Object.assign(window, {
      turnstile: {
        render(_: HTMLElement, options: { action: string; callback: (token: string) => void }) {
          queueMicrotask(() => options.callback('fixture-turnstile:' + options.action));
          return 'fixture-widget';
        },
        remove() {},
      },
    });
  });
}

export const test = base.extend({
  context: async ({ context, baseURL }, runWithContext) => {
    if (!baseURL) throw new Error('The loopback base URL is required.');
    await isolateBrowser(context, baseURL);
    await runWithContext(context);
  },
});

export { expect } from '@playwright/test';
