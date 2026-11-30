import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequest as middleware } from '../../functions/api/_middleware';
import { onRequestPost as contact } from '../../functions/api/contact';
import { onRequest as admin } from '../../functions/api/admin/[[path]]';
import { hashPassword, sha256 } from '../../functions/_lib/admin';
import { sealLoginPayload, type LoginChallenge } from '../../src/lib/loginEnvelope';
import { createDatabase } from '../fixtures/database';

const site = 'https://staging.example.test';
const username = 'admin@example.test';
const password = 'F7!mQ2%zt4&Vx9R';
let fixture: ReturnType<typeof createDatabase>;
let env: Parameters<typeof admin>[0]['env'];

beforeEach(() => {
  fixture = createDatabase();
  env = { DB: fixture.binding as typeof env.DB };
});
afterEach(() => {
  fixture.db.close();
  vi.unstubAllGlobals();
});

async function call(path: string, body?: unknown, overrides: Record<string, string> = {}) {
  const request = new Request(site + path, {
    method: body === undefined ? 'GET' : 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.21', ...overrides },
  });
  return middleware({ request, next: () => path === '/api/contact' ? contact({ request, env }) : admin({ request, env }) });
}

async function envelope(email: string, password: string) {
  const response = await call('/api/admin/login-challenge');
  return sealLoginPayload(await response.json() as LoginChallenge, { email, password });
}

async function createAccount() {
  fixture.db.prepare('INSERT INTO admin_users (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run('admin-id', username, 'Audit Staff', await hashPassword(password), 'admin');
}

describe('API and authentication protections', () => {
  it('rejects cross-origin and non-JSON writes before calling a handler', async () => {
    const next = vi.fn(async () => Response.json({ ok: true }));
    for (const [headers, expected] of [
      [{ Origin: 'https://external.example.test', 'Content-Type': 'application/json' }, 403],
      [{ 'Content-Type': 'text/plain' }, 415],
    ] as const) {
      const response = await middleware({ request: new Request(site + '/api/contact', { method: 'POST', headers }), next });
      expect(response.status).toBe(expected);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.has('access-control-allow-origin')).toBe(false);
    }
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects anonymous access and invalidated sessions', async () => {
    for (const suffix of ['dashboard', 'reviews', 'enquiries', 'users', 'settings']) {
      expect((await call('/api/admin/' + suffix)).status).toBe(401);
    }
    await createAccount();
    fixture.db.prepare("INSERT INTO admin_sessions (id, user_id, token_hash, expires_at) VALUES ('expired', 'admin-id', ?, datetime('now', '-1 minute'))")
      .run(await sha256('expired-fixture'));
    expect((await call('/api/admin/me', undefined, { Cookie: 'pgl_admin_session=expired-fixture' })).status).toBe(401);
  });

  it('issues secure cookies, rejects a replay, enforces CSRF and revokes the session on logout', async () => {
    await createAccount();
    const payload = await envelope(username, password);
    const response = await call('/api/admin/login', payload);
    expect(response.status).toBe(200);
    const cookie = response.headers.get('set-cookie')!;
    expect(cookie).toMatch(/Max-Age=1200; Path=\/; HttpOnly; Secure; SameSite=Strict/);
    expect((await call('/api/admin/login', payload)).status).toBe(400);
    const headers = { Cookie: cookie.split(';')[0] };
    const me = await call('/api/admin/me', undefined, headers);
    const { user, csrfToken } = await me.json();
    expect(user).toMatchObject({ email: username, role: 'admin' });
    expect(user).not.toHaveProperty('password_hash');
    expect((await call('/api/admin/logout', {}, headers)).status).toBe(403);
    expect((await call('/api/admin/logout', {}, { ...headers, 'X-CSRF-Token': csrfToken })).status).toBe(204);
    expect((await call('/api/admin/me', undefined, headers)).status).toBe(401);
  });

  it('rate limits repeated failed logins using synthetic accounts and IP addresses', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const body = await envelope('visitor@example.test', 'fixture-invalid');
      expect((await call('/api/admin/login', body)).status).toBe(401);
    }
    expect((await call('/api/admin/login', await envelope(username, password))).status).toBe(429);
  });

  it('treats apostrophes and markup-like text as data and deduplicates concurrent enquiries', async () => {
    const payload = { name: "O'Neil", email: 'customer@example.test', message: 'Please show the <em>coastal</em> listing.' };
    const responses = await Promise.all([call('/api/contact', payload), call('/api/contact', payload)]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 201]);
    const enquiries = fixture.db.prepare('SELECT name, message FROM contact_enquiries').all();
    expect(enquiries).toEqual([{ name: "O'Neil", message: payload.message }]);
  });

  it('fails closed for a configured contact verification check', async () => {
    env.TURNSTILE_SECRET_KEY = 'fixture-secret';
    const mockedFetch = vi.fn(async () => Response.json({ success: true, hostname: 'staging.example.test', action: 'review' }));
    vi.stubGlobal('fetch', mockedFetch);
    const body = { name: 'Audit fixture', email: 'customer@example.test', message: 'Please send details.' };
    expect((await call('/api/contact', body)).status).toBe(403);
    expect(mockedFetch).not.toHaveBeenCalled();
    expect((await call('/api/contact', { ...body, turnstileToken: 'wrong-action-fixture' })).status).toBe(403);
    expect(fixture.db.prepare('SELECT id FROM contact_enquiries').all()).toHaveLength(0);
  });
});
