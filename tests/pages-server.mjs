import { spawnSync } from 'node:child_process';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { existsSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { unstable_splitSqlQuery } from 'wrangler';

const port = Number(process.env.PGL_TEST_PORT || 43173);
const tls = process.env.PGL_TEST_TLS === '1';
const site = (tls ? 'https' : 'http') + '://localhost:' + port;
const root = resolve(process.env.PGL_TEST_ASSETS_DIR || 'dist');
const generated = resolve('.test-build/pages-' + port);
const recipient = 'manager@example.test';
const mailbox = [];
const compatibilityDate = '2026-11-17';
const contentTypes = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', png: 'image/png',
  webp: 'image/webp', svg: 'image/svg+xml', jpg: 'image/jpeg', woff2: 'font/woff2',
};
const assetHeaderRules = (await readFile(resolve(root, '_headers'), 'utf8'))
  .split(/\r?\n\s*\r?\n/)
  .map((block) => {
    const [path, ...lines] = block.trim().split(/\r?\n/);
    const headers = Object.fromEntries(lines.filter((line) => line.trim())
      .map((line) => line.trim().match(/^([^:]+):\s*(.+)$/).slice(1)));
    return { path, headers };
  });

function headersForAsset(pathname) {
  return Object.assign({}, ...assetHeaderRules
    .filter(({ path }) => path.endsWith('*') ? pathname.startsWith(path.slice(0, -1)) : pathname === path)
    .map(({ headers }) => headers));
}

await mkdir(generated, { recursive: true });
const build = spawnSync(process.execPath, [
  'node_modules/wrangler/bin/wrangler.js', 'pages', 'functions', 'build', 'functions',
  '--outdir', generated, '--compatibility-date', compatibilityDate,
], { stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: '.test-build/wrangler.log' } });
if (build.status !== 0) process.exit(build.status ?? 1);

async function assets(request) {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith('/api/') || pathname === '/_headers') return new Response(null, { status: 404 });
  const hasExtension = /\.([a-z\d]+)$/i.exec(pathname);
  const asset = resolve(root, hasExtension ? '.' + pathname : 'index.html');
  if (!asset.startsWith(root + sep)) return new Response(null, { status: 404 });
  const headers = { ...headersForAsset(pathname), 'Content-Type': contentTypes[hasExtension?.[1] ?? 'html'] ?? 'application/octet-stream' };
  try {
    const body = await readFile(asset);
    return new Response(request.method === 'HEAD' ? null : body, { headers });
  } catch (error) {
    if (error.code === 'ENOENT') return new Response(null, { status: 404 });
    throw error;
  }
}

async function outbound(request) {
  const url = new URL(request.url);
  if (request.method === 'POST' && url.href === 'https://api.resend.com/emails') {
    mailbox.push(await request.json());
    return Response.json({ id: `mock-email-${mailbox.length}` });
  }
  if (request.method === 'POST' && url.href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    const body = new URLSearchParams(await request.text());
    const action = body.get('response')?.replace('fixture-turnstile:', '');
    const success = body.get('secret') === 'fixture-turnstile-secret'
      && ['contact', 'review', 'admin_login'].includes(action);
    return Response.json({ success, action, hostname: new URL(site).hostname });
  }
  throw new Error(`Unexpected outbound request to ${url.origin}`);
}

const runtime = new Miniflare(convertV4MiniflareOptions({
  host: '127.0.0.1',
  port: 0,
  compatibilityDate,
  modules: true,
  scriptPath: resolve(generated, 'index.js'),
  d1Databases: ['DB'],
  serviceBindings: { ASSETS: assets },
  outboundService: outbound,
  bindings: {
    TURNSTILE_SITE_KEY: 'fixture-site-key',
    TURNSTILE_SECRET_KEY: 'fixture-turnstile-secret',
    RESEND_API_KEY: 'fixture-resend-key',
    FROM_EMAIL: 'Site <noreply@example.test>',
    ADMIN_EMAIL: 'owner@example.test',
    REVIEW_NOTIFICATION_EMAIL: recipient,
  },
}));
const db = await runtime.getD1Database('DB');
for (const file of (await readdir('migrations')).filter((name) => name.endsWith('.sql')).sort()) {
  const sql = await readFile(resolve('migrations', file), 'utf8');
  const statements = unstable_splitSqlQuery(sql);
  await db.batch(statements.map((statement) => db.prepare(statement)));
}

const { pbkdf2Sync } = await import('node:crypto');
const fixturePassword = 'F7!mQ2%zt4&Vx9R';
const salt = 'e17972c1684676ccdbf73781c9052c8d';
const passwordHash = `pbkdf2$100000$${salt}$${pbkdf2Sync(fixturePassword, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex')}`;
for (const role of ['admin', 'manager']) {
  await db.prepare('INSERT INTO admin_users (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .bind(role, `${role}@example.test`, `Fixture ${role}`, passwordHash, role).run();
}
const handleRequest = async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, site);
    if (url.origin !== site) { outgoing.writeHead(400).end(); return; }
    if (url.pathname === '/__test/mailbox' && incoming.method === 'GET') {
      outgoing.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(mailbox));
      return;
    }
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const response = await runtime.dispatchFetch(url.href, {
      method: incoming.method,
      redirect: 'manual',
      headers: { ...incoming.headers, 'cf-connecting-ip': '192.0.2.15' },
      ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
    });
    const headers = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) headers['set-cookie'] = cookies;
    outgoing.writeHead(response.status, headers);
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500).end();
  }
};
let proxy;
if (tls) {
  const windowsGitOpenSsl = 'C:/Program Files/Git/usr/bin/openssl.exe';
  const openssl = process.env.PGL_TEST_OPENSSL || (process.platform === 'win32' && existsSync(windowsGitOpenSsl) ? windowsGitOpenSsl : 'openssl');
  const key = resolve(generated, 'localhost.key.pem');
  const cert = resolve(generated, 'localhost.cert.pem');
  const generate = spawnSync(openssl, [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1',
  ], { stdio: 'ignore', windowsHide: true });
  if (generate.status !== 0) throw new Error('OpenSSL is required for local Playwright HTTPS. Set PGL_TEST_OPENSSL to its executable path.');
  proxy = createHttpsServer({ key: await readFile(key), cert: await readFile(cert) }, handleRequest);
} else {
  proxy = createHttpServer(handleRequest);
}
proxy.listen(port, '127.0.0.1', () => console.log(`Isolated Pages test server at ${site}`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    proxy.closeAllConnections();
    proxy.close();
    await runtime.dispose();
  });
}
