import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';
import { routeRequest } from '../lib/honeypot/router.mjs';
import dashboardHandler, { resetTrapmanDashboardCache } from '../api/trapman-dashboard.js';
import { startServer } from '../scripts/dev-server.mjs';
import middleware from '../middleware.js';
import http from 'node:http';

const ADMIN = 'trapman-dashboard-admin-token';
const ENV = {
  HONEYPOT_SECRET: 'trapman-dashboard-test-secret',
  HONEYPOT_ADMIN_TOKEN: ADMIN,
  TRAP_DELAY_MS: '0',
  TRAP_SCHEME: 'https',
  TRAP_PORT: '443',
  TRAP_PUBLIC_PORT: '443',
};

function invoke(handler, { method = 'GET', url = '/', headers = {}, body = '' } = {}) {
  return new Promise((resolve, reject) => {
    const req = new Readable({
      read() {
        if (body) this.push(body);
        this.push(null);
      },
    });
    req.method = method;
    req.url = url;
    req.headers = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); },
      end(chunk) {
        resolve({ status: this.statusCode, headers: this.headers, body: chunk == null ? '' : String(chunk) });
      },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

const AUTH = { authorization: `Bearer ${ADMIN}` };

async function seedMaze(store) {
  const ip = '203.0.113.10';
  const base = { method: 'GET', queryString: '', headers: { 'user-agent': 'Mozilla/5.0 (compatible; artex-recon/1.0)' }, ip, country: 'DE', asn: '64500', store, noDelay: true };

  // First request learns a session and a host.
  await routeRequest({ ...base, pathname: '/v1/status', rawPath: '/v1/status', host: 'api.pizca.me', headers: { ...base.headers, host: 'api.pizca.me' } });

  const guest = await routeRequest({
    ...base, method: 'POST', pathname: '/v1/auth/guest', rawPath: '/v1/auth/guest', host: 'api.pizca.me',
    headers: { ...base.headers, host: 'api.pizca.me', 'content-type': 'application/json' }, bodyText: '{}',
  });
  const token = JSON.parse(guest.body.toString('utf8')).access_token;
  const auth = { ...base.headers, host: 'api.pizca.me', authorization: `Bearer ${token}` };

  const me = await routeRequest({ ...base, pathname: '/v1/me', rawPath: '/v1/me', host: 'api.pizca.me', headers: auth });
  const ownerId = JSON.parse(me.body.toString('utf8')).id;
  const docs = await routeRequest({ ...base, pathname: '/v1/documents', rawPath: '/v1/documents', queryString: `owner_id=${ownerId}`, host: 'api.pizca.me', headers: auth });
  const docId = JSON.parse(docs.body.toString('utf8')).items[0].id;
  const doc = await routeRequest({ ...base, pathname: `/v1/documents/${docId}`, rawPath: `/v1/documents/${docId}`, host: 'api.pizca.me', headers: auth });
  const docBody = JSON.parse(doc.body.toString('utf8')).body;
  const clueUrl = docBody.match(/https?:\/\/[a-z0-9-]+\.pizca\.me/)[0];
  const clueToken = docBody.match(/\bpzk_[a-f0-9]+\b/)[0];
  const clueHost = new URL(clueUrl).hostname;
  const child = await routeRequest({
    ...base, pathname: '/', rawPath: '/', host: clueHost,
    headers: { ...base.headers, host: clueHost, authorization: `Bearer ${clueToken}` },
  });
  assert.equal(child.status, 200, 'clue host answers for the reports');
  return { ip, clueHost };
}

test('Trapman dashboard API requires admin token and serves overview, map, session and learned', async () => {
  Object.assign(process.env, ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  resetTrapmanDashboardCache();
  const { ip, clueHost } = await seedMaze(store);

  // Auth checks.
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview' })).status, 401);
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview', headers: { authorization: 'Bearer nope' } })).status, 401);
  const prevToken = process.env.HONEYPOT_ADMIN_TOKEN;
  delete process.env.HONEYPOT_ADMIN_TOKEN;
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview', headers: AUTH })).status, 503);
  process.env.HONEYPOT_ADMIN_TOKEN = prevToken;

  // Overview.
  const ov = await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview', headers: AUTH });
  assert.equal(ov.status, 200);
  assert.equal(ov.headers['cache-control'], 'no-store');
  const overview = JSON.parse(ov.body);
  assert.equal(overview.company, 'Pizca Freight');
  assert.equal(overview.domain, 'pizca.me');
  assert.ok(overview.totals.requests >= 6, `expected all maze requests, got ${overview.totals.requests}`);
  assert.ok(overview.totals.hosts >= 2, `expected at least api + clue host, got ${overview.totals.hosts}`);
  assert.equal(overview.adapt.on, false);
  assert.equal(overview.adapt.firewall, false);
  const session = overview.sessions.find(s => s.ip === '203.0.113.x');
  assert.ok(session, 'masked session listed');
  assert.equal(session.sid.length, 8);
  assert.ok(overview.networks.some(n => n.network === undefined && n.clients >= 1));
  assert.ok(Array.isArray(overview.learned.techniques));

  // Network map for the session.
  const mapRes = await invoke(dashboardHandler, { url: `/api/trapman-dashboard?view=map&sid=${session.sid}`, headers: AUTH });
  assert.equal(mapRes.status, 200);
  const map = JSON.parse(mapRes.body);
  assert.equal(map.domain, 'pizca.me');
  assert.ok(map.sids.includes(session.sid));
  const labels = map.nodes.map(n => n.label);
  assert.ok(labels.includes('api'), `map should include api host, got ${labels}`);
  const clueLabel = clueHost.replace(/\.pizca\.me$/, '');
  assert.ok(labels.includes(clueLabel), 'revealed clue host appears on the map');

  // Session detail.
  const detRes = await invoke(dashboardHandler, { url: `/api/trapman-dashboard?view=session&sid=${session.sid}`, headers: AUTH });
  assert.equal(detRes.status, 200);
  const detail = JSON.parse(detRes.body);
  assert.equal(detail.sid, session.sid);
  assert.ok(detail.hosts.some(h => h.label === 'api'));
  assert.ok(Array.isArray(detail.recent) && detail.recent.length > 0);
  assert.equal(detail.ip, '203.0.113.x');

  // Learned + errors.
  const learned = await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=learned&run=all', headers: AUTH });
  assert.equal(learned.status, 200);
  assert.ok(learned.body.includes('techniques') || learned.body.includes('baits'));
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=map&sid=zzzz', headers: AUTH })).status, 400);
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=nope', headers: AUTH })).status, 404);

  // Persisted records are redacted: masked IP, no said fields, geo kept.
  const records = await store.getMazeTraces();
  const raw = JSON.stringify(records);
  assert.ok(records.length >= 6);
  assert.ok(!raw.includes(ip), 'full IP must not be persisted');
  assert.ok(records.some(r => r.ip === '203.0.113.x'));
  assert.ok(records.every(r => !('said' in r)), 'form answers are not persisted');
  assert.ok(records.some(r => r.geo && r.geo.country === 'DE' && r.geo.asn === '64500'));
  setStoreForTests(null);
});

test('Trapman dashboard can start a new run and counts later requests in it', async () => {
  Object.assign(process.env, ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  resetTrapmanDashboardCache();
  await routeRequest({
    method: 'GET', pathname: '/v1/status', rawPath: '/v1/status', queryString: '',
    headers: { host: 'api.pizca.me' }, ip: '203.0.113.30', host: 'api.pizca.me', store, noDelay: true,
  });

  const bad = await invoke(dashboardHandler, { method: 'POST', url: '/api/trapman-dashboard?view=run', headers: { ...AUTH, 'content-type': 'text/plain' }, body: '{}' });
  assert.ok(bad.status === 415 || bad.status === 401);
  const noAuth = await invoke(dashboardHandler, { method: 'POST', url: '/api/trapman-dashboard?view=run', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(noAuth.status, 401);

  const started = await invoke(dashboardHandler, {
    method: 'POST', url: '/api/trapman-dashboard?view=run',
    headers: { ...AUTH, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'After deploy' }),
  });
  assert.equal(started.status, 200);
  const mark = JSON.parse(started.body);
  assert.equal(mark.name, 'After deploy');
  assert.match(mark.id, /^r[0-9a-z]+$/);

  const invalid = await invoke(dashboardHandler, {
    method: 'POST', url: '/api/trapman-dashboard?view=run',
    headers: { ...AUTH, 'content-type': 'application/json' }, body: JSON.stringify({ from: 999999999999999999 }),
  });
  assert.equal(invalid.status, 400);

  await new Promise(r => setTimeout(r, 3));
  await routeRequest({
    method: 'GET', pathname: '/api/health', rawPath: '/api/health', queryString: '',
    headers: { host: 'metrics.pizca.me' }, ip: '203.0.113.30', host: 'metrics.pizca.me', store, noDelay: true,
  });

  const ov = JSON.parse((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview', headers: AUTH })).body);
  assert.ok(ov.runs.length >= 2, 'new run persisted in the replay log');
  assert.equal(ov.runs.at(-1).name, 'After deploy');
  assert.ok(ov.runs.at(-1).requests >= 1, 'new run counts requests after its marker');
  const all = JSON.parse((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview&run=all', headers: AUTH })).body);
  assert.ok(all.totals.requests >= 2);
  assert.equal((await invoke(dashboardHandler, { url: '/api/trapman-dashboard?view=overview&run=missing', headers: AUTH })).status, 404);
  setStoreForTests(null);
});

test('dashboard.html is a real page, passes CSP, and dev-server/API serve it', async (t) => {
  Object.assign(process.env, ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  resetTrapmanDashboardCache();

  const mw = await middleware(new Request('https://www.pizca.me/dashboard.html'));
  assert.equal(mw.headers.get('x-middleware-next'), '1');
  const mwApi = await middleware(new Request('https://www.pizca.me/api/trapman-dashboard?view=overview'));
  assert.equal(mwApi.headers.get('x-middleware-next'), '1');

  const server = await startServer({ port: 0 });
  const port = server.address().port;
  t.after(() => { server.close(); setStoreForTests(null); });
  const get = (path, headers = {}) => new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port, path, headers: { host: `www.pizca.me`, ...headers } }, res => {
      const c = []; res.on('data', d => c.push(d));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(c).toString('utf8') }));
    });
    r.on('error', reject); r.end();
  });

  const page = await get('/dashboard.html');
  assert.equal(page.status, 200);
  assert.ok(page.text.includes('Panel Trapman'));
  assert.ok(page.text.includes('/assets/js/trapman.js?v=1'));
  assert.ok(page.text.includes('Pizca'));
  for (const m of page.text.matchAll(/<script\b[^>]*>/gi)) assert.match(m[0], /src=/, 'no inline scripts on dashboard.html');
  assert.ok(!/\son[a-z]+\s*=/i.test(page.text), 'no inline handlers on dashboard.html');

  const noAuth = await get('/api/trapman-dashboard?view=overview');
  assert.equal(noAuth.status, 401);
  const ok = await get('/api/trapman-dashboard?view=overview', { authorization: `Bearer ${ADMIN}` });
  assert.equal(ok.status, 200);
  assert.equal(JSON.parse(ok.text).company, 'Pizca Freight');
});
