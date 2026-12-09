import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onRequest as middleware } from '../../functions/api/_middleware';
import { onRequest as admin } from '../../functions/api/admin/[[path]]';
import { onRequestGet as media } from '../../functions/api/media/[id]';
import { hashPassword } from '../../functions/_lib/admin';
import { sealLoginPayload, type LoginChallenge } from '../../src/lib/loginEnvelope';
import { createDatabase } from '../fixtures/database';

const site = 'https://staging.example.test';
const username = 'admin@example.test';
const password = 'F7!mQ2%zt4&Vx9R';
let fixture: ReturnType<typeof createDatabase>;
let env: Parameters<typeof admin>[0]['env'];
let headers: Record<string, string>;

const request = (path: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}) => new Request(site + path, {
  method, body: body === undefined ? undefined : JSON.stringify(body),
  headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.31', ...extra },
});
const call = (path: string, method = 'GET', body?: unknown) => {
  const req = request(path, method, body, headers);
  return middleware({ request: req, next: () => admin({ request: req, env }) });
};

beforeEach(async () => {
  fixture = createDatabase();
  env = { DB: fixture.binding as typeof env.DB };
  headers = {};
  fixture.db.prepare('INSERT INTO admin_users (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run('admin-id', username, 'Listing Admin', await hashPassword(password), 'admin');
  const challenge = await (await call('/api/admin/login-challenge')).json() as LoginChallenge;
  const login = await call('/api/admin/login', 'POST', await sealLoginPayload(challenge, { email: username, password }));
  headers = { Cookie: login.headers.get('set-cookie')!.split(';')[0] };
  const { csrfToken } = await (await call('/api/admin/me')).json() as { csrfToken: string };
  headers['X-CSRF-Token'] = csrfToken;
});
afterEach(() => fixture.db.close());

const webp = btoa(String.fromCharCode(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2, 3, 4));

describe('Hospitality Collection and media', () => {
  it('uploads an image, serves it with long-lived caching and lists it in the Media Gallery', async () => {
    expect((await call('/api/admin/media', 'POST', { filename: 'fake.png', contentType: 'image/png', data: webp })).status).toBe(400);
    const upload = await call('/api/admin/media', 'POST', { filename: 'villa.webp', contentType: 'image/webp', data: webp, width: 1600, height: 900 });
    expect(upload.status).toBe(200);
    const { id, url } = await upload.json() as { id: string; url: string };
    expect(url).toBe(`/api/media/${id}`);

    const servedRequest = request(url);
    const served = await middleware({ request: servedRequest, next: () => media({ params: { id }, env }) });
    expect(served.headers.get('content-type')).toBe('image/webp');
    expect(served.headers.get('cache-control')).toContain('immutable');
    expect(new Uint8Array(await served.arrayBuffer())).toHaveLength(16);

    const list = await (await call('/api/admin/media')).json() as { items: { id: string; url: string }[] };
    expect(list.items).toEqual([expect.objectContaining({ id, url })]);
    expect((await call(`/api/admin/media/${id}`, 'DELETE')).status).toBe(200);
    expect((await media({ params: { id }, env })).status).toBe(404);
  });

  it('enforces listing rules on save and on publish, and only publishes complete listings', async () => {
    const data = { category: 'Resort', district: 'Matara', address: 'Beach Road, Mirissa', shortDescription: 'Beachfront resort.', images: ['/api/media/abcdef123456'], carouselImages: [] as string[] };
    const tooMany = await call('/api/admin/content', 'POST', { contentType: 'hospitality', slug: 'resort', title: 'Resort', data: { ...data, images: Array(9).fill('/photo.jpg') } });
    expect(tooMany.status).toBe(400);
    expect((await call('/api/admin/content', 'POST', { contentType: 'hospitality', slug: 'resort', title: 'Resort', data, isPublished: true })).status).toBe(400);

    const draft = await call('/api/admin/content', 'POST', { contentType: 'hospitality', slug: 'resort', title: 'Resort', data, isPublished: false });
    expect(draft.status).toBe(200);
    const { id } = await draft.json() as { id: string };
    expect((await call('/api/admin/content/publish', 'POST', { id, published: true })).status).toBe(400);

    const bookingUrl = 'https://www.booking.com/hotel/lk/resort.html';
    expect((await call('/api/admin/content', 'POST', { id, contentType: 'hospitality', slug: 'resort', title: 'Resort', data: { ...data, bookingUrl }, isPublished: true })).status).toBe(200);
    const saved = fixture.db.prepare("SELECT slug, is_published, data_json FROM content_items WHERE content_type = 'hospitality'").all() as { slug: string; is_published: number; data_json: string }[];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ slug: 'resort', is_published: 1 });
    expect(JSON.parse(saved[0].data_json)).toMatchObject({ bookingUrl });
  });
});
