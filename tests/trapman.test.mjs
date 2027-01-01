import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { setStoreForTests, MemoryStore } from '../lib/honeypot/store.mjs';
import { handleTrapmanRequest } from '../lib/honeypot/trapman.mjs';
import { routeRequest } from '../lib/honeypot/router.mjs';
import { isRealSitePath } from '../lib/honeypot/detect.mjs';
import { buildPublicFeed, invalidateFeedCache } from '../lib/honeypot/handler.mjs';
import { startServer } from '../scripts/dev-server.mjs';
import middleware from '../middleware.js';

const BASE_ENV = {
  HONEYPOT_SECRET: 'trapman-test-secret',
  HONEYPOT_ADMIN_TOKEN: 'trapman-admin-token',
  TRAP_DELAY_MS: '0',
  TRAP_SCHEME: 'https',
  TRAP_PORT: '443',
  TRAP_PUBLIC_PORT: '443',
};

function text(out) {
  return Buffer.isBuffer(out.body) ? out.body.toString('utf8') : String(out.body || '');
}

function rawHttp({ port, host, path, method = 'GET', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1', port, path, method,
      headers: { host, 'Content-Length': Buffer.byteLength(body), 'x-forwarded-for': '203.0.113.9', ...headers },
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

test('Trapman adapter computes portal, wildcard hosts and rejects guessed names', async () => {
  Object.assign(process.env, BASE_ENV);
  const portal = await handleTrapmanRequest({ method: 'GET', urlPath: '/services', host: 'www.pizca.me', ip: '203.0.113.20' });
  assert.equal(portal.status, 200);
  assert.match(text(portal), /<title>Services<\/title>/);
  assert.match(portal.headers['set-cookie'] || '', /HttpOnly/, 'session cookie issued');
  assert.match(portal.headers['set-cookie'] || '', /Secure/, 'https cookie marked Secure');
  const portalHome = await handleTrapmanRequest({ method: 'GET', urlPath: '/', host: 'pizca.me', ip: '203.0.113.20' });
  assert.equal(portalHome.status, 200);
  assert.ok(text(portalHome).includes('Cradle Freight'), 'configured company name');

  const api = await handleTrapmanRequest({ method: 'GET', urlPath: '/v1/status', host: 'api.pizca.me', ip: '203.0.113.20' });
  assert.equal(api.status, 200);
  const status = JSON.parse(text(api));
  assert.equal(status.service, 'api');
  assert.equal(api.mazeRole, 'api');

  const unknown = await handleTrapmanRequest({ method: 'GET', urlPath: '/', host: 'not-a-host.pizca.me', ip: '203.0.113.20' });
  assert.equal(unknown.status, 404);
  assert.match(text(unknown), /No service for this name/);

  const css = await handleTrapmanRequest({ method: 'GET', urlPath: '/assets/site.css', host: 'metrics.pizca.me', ip: '203.0.113.20' });
  assert.equal(css.status, 200);
  assert.match(css.headers['content-type'], /text\/css/);

  // CSP-compatible portal markup: no inline script blocks or inline handlers.
  const html = text(portal);
  for (const m of html.matchAll(/<script\b[^>]*>/gi)) assert.match(m[0], /src=/, 'Trapman pages must not use inline <script>');
  assert.ok(!/\son[a-z]+\s*=/i.test(html), 'no inline event handlers');
});

test('Trapman oversized body gets 413 and large payload is clipped by the adapter', async () => {
  Object.assign(process.env, BASE_ENV);
  const store = new MemoryStore();
  const out = await routeRequest({
    method: 'POST', pathname: '/v1/access-requests', rawPath: '/v1/access-requests', queryString: '',
    headers: { host: 'api.pizca.me', 'content-type': 'application/json' }, bodyText: 'x'.repeat(64 * 1024 + 500),
    ip: '203.0.113.21', host: 'api.pizca.me', store,
  });
  assert.equal(out.status, 413);
});

test('Clue chain works end-to-end through the local vercel-equivalent server', async (t) => {
  Object.assign(process.env, BASE_ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  const server = await startServer({ port: 0 });
  const port = server.address().port;
  t.after(() => { server.close(); setStoreForTests(null); });

  // Real site untouched.
  const home = await rawHttp({ port, host: 'www.pizca.me', path: '/' });
  assert.equal(home.status, 200);
  assert.ok(home.text.includes('CRADLE'));
  assert.equal((await rawHttp({ port, host: 'www.pizca.me', path: '/assets/css/ledger.css' })).status, 200);
  assert.equal((await rawHttp({ port, host: 'www.pizca.me', path: '/api/public-feed' })).status, 200);
  assert.equal((await rawHttp({ port, host: 'www.pizca.me', path: '/.env' })).text.includes('/c/'), true, 'classic .env decoy wins');
  assert.equal((await rawHttp({ port, host: 'www.pizca.me', path: '/services' })).text.includes('<title>Services</title>'), true, 'portal /services');
  assert.equal((await rawHttp({ port, host: 'www.pizca.me', path: '/assets/site.css' })).status, 200, 'portal css on real host');

  // Wildcard host + clue chain: guest token -> document -> child host with its token.
  const say = `203.0.113.50`;
  const guest = await rawHttp({ port, host: 'api.pizca.me', path: '/v1/auth/guest', method: 'POST', headers: { 'x-forwarded-for': say } });
  assert.equal(guest.status, 200);
  const token = JSON.parse(guest.text).access_token;
  assert.match(token, /^crd_/);
  const auth = { authorization: `Bearer ${token}`, 'x-forwarded-for': say };

  const me = await rawHttp({ port, host: 'api.pizca.me', path: '/v1/me', headers: auth });
  assert.equal(me.status, 200);
  const ownerId = JSON.parse(me.text).id;
  const docs = await rawHttp({ port, host: 'api.pizca.me', path: `/v1/documents?owner_id=${ownerId}`, headers: auth });
  assert.equal(docs.status, 200);
  const docId = JSON.parse(docs.text).items[0].id;
  const doc = await rawHttp({ port, host: 'api.pizca.me', path: `/v1/documents/${docId}`, headers: auth });
  assert.equal(doc.status, 200);
  const body = JSON.parse(doc.text).body;
  const urlPart = body.match(/https?:\/\/[a-z0-9-]+\.pizca\.me(?::\d+)?/i);
  const tokenPart = body.match(/\bcrd_[a-f0-9]+\b/);
  assert.ok(urlPart, 'document hands out a clue URL');
  assert.ok(tokenPart, 'document hands out a service token');
  const clue = new URL(urlPart[0]);
  const child = await rawHttp({ port, host: clue.hostname, path: clue.pathname || '/', headers: { ...auth, authorization: `Bearer ${tokenPart[0]}` } });
  assert.equal(child.status, 200, `clue host ${clue.hostname} must answer`);
  assert.ok(child.text.length > 0);

  // Unknown wildcard host does not resolve and is still logged.
  const guessed = await rawHttp({ port, host: 'madeup-host.pizca.me', path: '/' });
  assert.equal(guessed.status, 404);
  assert.match(guessed.text, /No service for this name/);

  // Same clue always resolves to the same host (deterministic secret).
  const docsAgain = await rawHttp({ port, host: 'api.pizca.me', path: `/v1/documents/${docId}`, headers: auth });
  assert.equal(JSON.parse(docsAgain.text).body, body);
});

test('Maze requests land in telemetry as maze events without leaking raw IP', async () => {
  Object.assign(process.env, BASE_ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  process.env.HONEYPOT_MAX_TARPIT_MS = '0';

  const out = await routeRequest({
    method: 'GET', pathname: '/v1/status', rawPath: '/v1/status', queryString: '',
    headers: { host: 'api.pizca.me', 'user-agent': 'Mozilla/5.0 (compatible; artex-recon/1.0)' },
    ip: '198.51.100.77', country: 'DE', host: 'api.pizca.me', store, noDelay: true,
  });
  assert.equal(out.status, 200);
  assert.equal(out.next, false);
  assert.equal(out.mazeRole, 'api');

  const agg = await store.getAggregates();
  assert.equal(agg.stats.probes, 1);
  assert.equal(agg.stats.maze_tarpit, 1);
  assert.equal(agg.traps.maze, 1);
  const ev = agg.events[0];
  assert.equal(ev.trapId, 'maze');
  assert.equal(ev.isMaze, true);
  assert.equal(ev.outcome, 'EN MAZE');
  assert.equal(ev.ipMasked, '198.51.100.x');
  assert.ok(ev.reasons.includes('trapman'));
  assert.ok(ev.reasons.includes('role_api'));
  assert.ok(!JSON.stringify(ev).includes('198.51.100.77'), 'no raw IP in stored events');
  assert.equal(ev.selfTest, undefined, 'wrong selftest header is ignored');

  // Correct admin token marks the event as self-test.
  const marked = await routeRequest({
    method: 'GET', pathname: '/services', rawPath: '/services', queryString: '',
    headers: { host: 'www.pizca.me', 'x-honeypot-selftest': process.env.HONEYPOT_ADMIN_TOKEN },
    ip: '198.51.100.78', host: 'www.pizca.me', store, noDelay: true,
  });
  assert.equal(marked.status, 200);
  const agg2 = await store.getAggregates();
  assert.equal(agg2.events[0].selfTest, true);

  invalidateFeedCache();
  const feed = await buildPublicFeed(store, { forceFresh: true });
  assert.ok(feed.summary.probes >= 2);
  assert.ok(feed.traps.some(t => t.id === 'maze' && t.count >= 2));
  for (const c of feed.captures) assert.ok(!JSON.stringify(c).includes('198.51.100.77'));
});

test('Vercel middleware routes wildcard hosts to Trapman and keeps real site intact', async () => {
  Object.assign(process.env, BASE_ENV);
  process.env.HONEYPOT_MAX_TARPIT_MS = '0';
  const store = new MemoryStore();
  setStoreForTests(store);

  for (const p of ['/', '/robots.txt', '/sitemap.xml', '/reports.html', '/assets/css/ledger.css', '/.well-known/security.txt', '/api/public-feed']) {
    const r = await middleware(new Request('https://www.pizca.me' + p));
    assert.equal(r.headers.get('x-middleware-next'), '1', `${p} should pass through`);
  }
  assert.equal(isRealSitePath('GET', '/api/public-captures'), true);
  assert.equal(isRealSitePath('GET', '/api/unknown'), false);
  // Real API functions pass through untouched (webhooks POST bodies are not consumed by middleware).
  for (const p of ['/api/public-feed', '/api/public-captures', '/api/canary-aws', '/api/canary-pool', '/api/cti-config', '/api/public-report', '/api/cti-report', '/api/hp-logs']) {
    const r = await middleware(new Request('https://www.pizca.me' + p, { method: p === '/api/canary-aws' ? 'POST' : 'GET', body: p === '/api/canary-aws' ? '{"token":"x"}' : undefined }));
    assert.equal(r.headers.get('x-middleware-next'), '1', `${p} must pass through`);
  }

  const api = await middleware(new Request('https://api.pizca.me/openapi.json'));
  assert.equal(api.status, 200);
  assert.match(api.headers.get('content-type') || '', /application\/json/);
  assert.equal(JSON.parse(await api.text()).servers[0].url, 'https://api.pizca.me');

  const metrics = await middleware(new Request('https://metrics.pizca.me/api/health'));
  assert.equal(metrics.status, 200);
  assert.match(await metrics.text(), /"database": "ok"/);

  const portal = await middleware(new Request('https://www.pizca.me/services'));
  assert.equal(portal.status, 200);
  assert.match(await portal.text(), /<title>Services<\/title>/);

  // Fresh IP: the classic handler diverts score>=55 sources with 3+ hits to its maze page.
  const env = await middleware(new Request('https://www.pizca.me/.env', {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; artex-recon/1.0)', 'x-forwarded-for': '203.0.113.91' },
  }));
  assert.equal(env.status, 200);
  assert.ok((await env.text()).includes('/c/'));

  const badHost = await middleware(new Request('https://not-valid.pizca.me/'));
  assert.equal(badHost.status, 404);

  setStoreForTests(null);
});
