import { describe, expect, it } from 'vitest';
import { onRequest } from '../../functions/_middleware';
import { createDatabase } from '../fixtures/database';

describe('maintenance request handling', () => {
  for (const design of ['standard', 'launch']) {
    it('responds with 503 in ' + design + ' mode and keeps review confirmation available', async () => {
      const fixture = createDatabase();
      try {
        fixture.db.prepare("UPDATE site_settings SET value_json = ? WHERE key = 'maintenance'").run(JSON.stringify({
          enabled: true, design, message: 'Audit maintenance window',
        }));
        const get = (path: string) => onRequest({
          request: new Request('https://staging.example.test' + path, { headers: { Accept: 'text/html' } }),
          env: { DB: fixture.binding },
          next: async () => new Response('Page available'),
        });
        const maintenance = await get('/about');
        expect(maintenance.status).toBe(503);
        expect(maintenance.headers.get('retry-after')).toBe('3600');
        expect(maintenance.headers.get('cache-control')).toBe('no-store');
        if (design === 'launch') {
          const html = await maintenance.text();
          expect(html).toContain('<link rel="stylesheet" href="/launch-page.css" />');
          expect(html).not.toContain('<style>');
        }
        expect(await (await get('/review-moderation')).text()).toBe('Page available');
        expect(await (await get('/admin/login')).text()).toBe('Page available');
      } finally {
        fixture.db.close();
      }
    });
  }
});
