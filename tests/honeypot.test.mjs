import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';

import { classifyPath, identifyClient, scoreRequest, isRealSitePath } from '../lib/honeypot/detect.mjs';
import { envDecoy, gitDecoy, mazePage, dockerDecoy } from '../lib/honeypot/decoys.mjs';
import { MemoryStore, UpstashRestStore, setStoreForTests, getStore } from '../lib/honeypot/store.mjs';
import { handleHoneypot, buildPublicFeed, buildAdminLogs, invalidateFeedCache } from '../lib/honeypot/handler.mjs';
import { startMockUpstash } from './mock-upstash.mjs';
import { startServer } from '../scripts/dev-server.mjs';
import middleware from '../middleware.js';

const H = (obj = {}) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));

function rawHttp({ port, path, method = 'GET', headers = {}, body = '', localAddress = '127.0.0.1' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1', port, path, method, localAddress,
      headers: { 'Content-Length': Buffer.byteLength(body), ...headers },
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

test('ARTEX User-Agent markers, families and research exclusion', () => {
  assert.equal(identifyClient(H({ 'user-agent': 'Mozilla/5.0 (compatible; artex-recon/1.0)' })).uaShort, 'artex-recon');
  assert.equal(identifyClient(H({ 'user-agent': 'Mozilla/5.0 artex-i8900' })).uaShort, 'artex-i8900');
  assert.equal(identifyClient(H({ 'user-agent': 'norma/0.4' })).uaShort, 'norma/0.4');
  assert.equal(identifyClient(H({ 'user-agent': 'artex-chain-dial/1.0' })).family, 'ARTEX tool');
  assert.equal(identifyClient(H({ 'user-agent': 'ArtexFleet-Recon/1.0' })).uaWeight, 55);

  const research = scoreRequest({ path: '/.env', headers: H({ 'user-agent': 'artex-detector' }), prior: { baselineAt: Date.now() - 1000 } });
  assert.equal(research.score, 0);
  assert.equal(research.research, true);
  assert.equal(research.isArtexLead, false);

  // Docker-Client with Python zstd encoding and curl spoofed by python urllib
  const d = scoreRequest({ path: '/v1.44/containers/json', headers: H({ 'user-agent': 'Docker-Client/27.1.1', 'accept-encoding': 'zstd, br' }) });
  assert.ok(d.score >= 60 && d.isArtexLead, `expected docker mismatch score >= 60, got ${d.score}`);
  const c = scoreRequest({ path: '/.git/config', headers: H({ 'user-agent': 'curl/8.0', 'accept-encoding': 'identity' }) });
  assert.ok(c.reasons.includes('curl_with_identity_encoding'));
});

test('Behavioural scoring: baseline->secret window, multi-UA, identity rotation and poc names', () => {
  const now = 1_700_000_000_000;
  const prior = { baselineAt: now - 20_000, baitUAs: { 'env:/.env': ['ua1', 'ua2', 'ua3'] }, hits: 3, recentTs: [now - 100, now - 200] };
  const r = scoreRequest({
    path: '/.env', queryString: 'name=artex-poc-9',
    headers: H({ 'user-agent': 'curl/8.1, Mozilla/5.0 Chrome/131.0' }),
    bodyText: 'cd D:/artex_data/work && echo ARTEX_OK', now, prior,
  });
  assert.ok(r.reasons.includes('baseline_then_secret'));
  assert.ok(r.reasons.includes('multi_user_agent'));
  assert.ok(r.reasons.includes('artex_container_name'));
  assert.ok(r.reasons.includes('identity_rotation'));
  assert.ok(r.reasons.includes('artex_work_path'));
  assert.equal(r.score, 100);

  const late = scoreRequest({ path: '/.env', headers: H({ 'user-agent': 'Mozilla/5.0' }), now, prior: { ...prior, baselineAt: now - 7_200_000, baitUAs: {} } });
  assert.ok(!late.reasons.includes('baseline_then_secret'));
});

test('Path classification and real-site pass-through protection', () => {
  assert.equal(classifyPath('/zz_artx_bogus_8080/').isBaseline, true);
  assert.equal(classifyPath('/c/abc123def456').token, 'abc123def456');
  assert.equal(classifyPath('/v1.45/containers/json').trapId, 'docker');
  assert.equal(classifyPath('/.env.production').trapId, 'env');
  assert.equal(classifyPath('/ops-backup/2026/').trapId, 'maze');

  assert.equal(isRealSitePath('GET', '/'), true);
  assert.equal(isRealSitePath('POST', '/'), false);
  assert.equal(isRealSitePath('GET', '/assets/css/ledger.css'), true);
  assert.equal(isRealSitePath('GET', '/robots.txt'), true);
  assert.equal(isRealSitePath('GET', '/security.html'), true);
  assert.equal(isRealSitePath('GET', '/reports.html'), true);
  assert.equal(isRealSitePath('GET', '/api/public-feed'), true);
  assert.equal(isRealSitePath('GET', '/.env'), false);
  assert.equal(isRealSitePath('GET', '/.git/config'), false);
});

test('Decoys are inert, escape HTML and embed tokens/origin', () => {
  const tok = '0123456789abcdef012345';
  const env = envDecoy('http://127.0.0.1:4173', tok, '/.env').body;
  assert.ok(env.includes(`http://127.0.0.1:4173/c/${tok}`));
  assert.ok(env.includes(`DB_PASSWORD=`));

  const g = gitDecoy('/.git/config', tok).body;
  for (const bad of ['sshCommand', 'proxyCommand', 'fsmonitor', 'hooksPath', 'filter.']) {
    assert.ok(!g.includes(bad), `.git/config must not contain ${bad}`);
  }

  const maze = mazePage('/ops-backup/<script>alert(1)</script>', 'iphash');
  assert.ok(!maze.body.includes('<script>alert(1)</script>'));
  assert.ok(maze.body.includes('noindex'));
  assert.equal(maze.headers['Cache-Control'], 'no-store');

  // Docker state simulation never executes commands
  const created = dockerDecoy({ pathWithQuery: '/v1.44/containers/create?name=artex-poc-1', method: 'POST', bodyText: '{"Image":"alpine"}', dockerState: {} });
  assert.equal(created.status, 201);
  assert.ok(JSON.parse(created.body).Id);
});

test('UpstashRestStore works over HTTP pipeline and falls back to mirror on outage', async () => {
  const mock = await startMockUpstash();
  try {
    const sentCmds = [];
    const fetchImpl = async (url, init) => {
      const b = JSON.parse(init.body);
      for (const cmd of (Array.isArray(b[0]) ? b : [b])) sentCmds.push(cmd);
      return fetch(url, init);
    };
    const store = new UpstashRestStore({ url: mock.url, token: 'test-token', fetchImpl });
    const now = Date.now();
    await store.putToken('abcdef0123456789abcdef', { ipHash: 'hash1', sourceTrap: 'env' });
    assert.ok(await store.getToken('abcdef0123456789abcdef'));
    const found = await store.findTokensInText('DB_PASSWORD=px_abcdef012345_xyz');
    assert.equal(found.length, 1);
    assert.equal(found[0].token, 'abcdef0123456789abcdef');
    const fullFound = await store.findTokensInText('token abcdef0123456789abcdef');
    assert.equal(fullFound.length, 1);
    assert.ok(!sentCmds.some(c => String(c[0]).toUpperCase() === 'HSET' && c[1] === 'hp:tokmap'), 'no unbounded hp:tokmap hash writes');
    assert.ok(sentCmds.some(c => c[0] === 'SET' && String(c[1]).startsWith('hp:tag:') && c[c.length - 2] === 'EX' && c[c.length - 1] === '2592000'), 'tag keys use 30d TTL');
    assert.ok(sentCmds.some(c => String(c[0]).toUpperCase() === 'MGET'), 'token lookup uses MGET');

    await store.saveIpState('hash1', { baselineAt: now, baitUAs: { 'env:/.env': ['artex-recon'] }, hits: 2, recentTs: [now], docker: null });
    const st = await store.getIpState('hash1');
    assert.equal(st.hits, 2);

    for (let i = 0; i < 2050; i++) {
      await store.recordEvent({
        ts: now, ipHash: 'hash' + (i % 3), ipMasked: '10.0.0.x', country: 'DE', asn: 'AS1', method: 'GET',
        path: '/.env', trapId: 'env', uaShort: 'artex-recon', family: 'ARTEX recon',
        score: 55, isArtex: true, isCanary: i % 10 === 0, isSecretHit: true, isBait: true, isBaseline: i % 2 === 0,
        isMaze: false, isTarpit: false, outcome: i % 10 === 0 ? 'HONEYTOKEN' : 'SEÑUELO', dwell: '—', tarpitMs: 0, reasons: [],
      });
    }
    const agg = await store.getAggregates();
    assert.equal(agg.persistent, true);
    assert.equal(agg.events.length, 2000, 'ring list trimmed to MAX_EVENTS=2000 for CTI windows');
    assert.equal(agg.stats.probes, 2050);
    assert.equal(agg.stats.canaries, 205);
    assert.equal(agg.uas['artex-recon'], 2050);

    // Feed through Upstash store (still only last 12 captures on public feed)
    const feed = await buildPublicFeed(store, { forceFresh: true });
    assert.equal(feed.summary.probes, 2050);
    assert.equal(feed.captures.length, 12);
    assert.equal(feed.persistent, true);

    // Simulate Upstash going away: must not throw and must serve mirror
    await mock.close();
    const after = await buildPublicFeed(store, { forceFresh: true });
    assert.equal(after.summary.probes, 2050, 'mirror keeps feed alive on Redis outage');
  } finally {
    await mock.close().catch(() => {});
  }
});

test('Public feed 8s cache prevents repeated Upstash aggregation calls', async () => {
  invalidateFeedCache();
  let calls = 0;
  const base = new MemoryStore();
  const countingStore = { getAggregates: async () => { calls++; return base.getAggregates(); } };
  await buildPublicFeed(countingStore);
  await buildPublicFeed(countingStore);
  assert.equal(calls, 1, 'second call within 8s served from instance cache');
  await buildPublicFeed(countingStore, { forceFresh: true });
  assert.equal(calls, 2, 'forceFresh bypasses cache');
  invalidateFeedCache();
});

test('displayPath masks 22-character canary tokens in public paths', async () => {
  const store = new MemoryStore();
  const tok22 = 'abcdef0123456789abcdef';
  const out = await handleHoneypot({
    method: 'GET', pathname: `/ops-backup/${tok22}/`, ip: '198.51.100.14', store, noDelay: true, nowMs: 1700000000000,
  });
  assert.equal(out.status, 200);
  const feed = await buildPublicFeed(store, { forceFresh: true });
  const row = feed.captures.find(c => c.path.includes('…') || c.path.includes('ops-backup'));
  assert.ok(row, 'capture recorded');
  assert.ok(!feed.captures.some(c => c.path.includes(tok22)), '22-char token masked in public path');
});

test('Vercel middleware intercepts decoys and passes real routes to next()', async () => {
  setStoreForTests(new MemoryStore());
  process.env.HONEYPOT_MAX_TARPIT_MS = '0';

  for (const p of ['/', '/robots.txt', '/sitemap.xml', '/.well-known/security.txt']) {
    const r = await middleware(new Request('https://www.pizca.me' + p));
    assert.equal(r.headers.get('x-middleware-next'), '1', `${p} should pass through via next()`);
  }
  const envRes = await middleware(new Request('https://www.pizca.me/.env', {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; artex-recon/1.0)', 'x-forwarded-for': '203.0.113.99' },
  }));
  assert.equal(envRes.status, 200);
  assert.ok((await envRes.text()).includes('/c/'));

  // Malformed percent-encoding must not crash middleware
  const bad = await middleware(new Request('https://www.pizca.me/%E0%A4%A'));
  assert.ok(bad.status === 404 || bad.status === 200);
});

test('Full HTTP end-to-end against local server (Vercel-equivalent routing + real API functions)', async t => {
  process.env.HONEYPOT_MAX_TARPIT_MS = '0';
  process.env.HONEYPOT_SECRET = 'test-e2e-secret';
  process.env.HONEYPOT_ADMIN_TOKEN = 'test-admin-token-123';
  const store = new MemoryStore();
  setStoreForTests(store);

  const server = await startServer({ port: 0 });
  const port = server.address().port;
  t.after(() => { server.close(); setStoreForTests(null); });

  // 1. Static site and security files served; real sensitive files NEVER leaked
  const home = await rawHttp({ port, path: '/' });
  assert.equal(home.status, 200);
  assert.ok(home.text.includes('Pablo Soler'));
  assert.equal((await rawHttp({ port, path: '/assets/css/ledger.css' })).status, 200);
  assert.equal((await rawHttp({ port, path: '/assets/js/ledger.js' })).status, 200);
  assert.equal((await rawHttp({ port, path: '/.well-known/security.txt' })).status, 200);
  const robots = await rawHttp({ port, path: '/robots.txt' });
  assert.ok(robots.text.includes('\nDisallow:'));

  const gitCfg = await rawHttp({ port, path: '/.git/config' });
  assert.ok(gitCfg.text.includes('pizca-internal.example'));
  assert.ok(!gitCfg.text.includes('holasoysoler'), 'real .git/config must never be served');
  const pkgProbe = await rawHttp({ port, path: '/package.json' });
  assert.equal(pkgProbe.status, 404, 'package.json is not served as static file');

  // 2. Baseline -> .env -> rotated canary callback
  const ipA = '127.10.20.30';
  const baseProbe = await rawHttp({ port, path: '/zz_artx_bogus_443/', localAddress: ipA, headers: { 'User-Agent': 'artex-i1234' } });
  assert.equal(baseProbe.status, 404);
  const envRes = await rawHttp({ port, path: '/.env', localAddress: ipA, headers: { 'User-Agent': 'artex-i1234' } });
  assert.equal(envRes.status, 200);
  const mUrl = envRes.text.match(/TELEMETRY_CALLBACK_URL=(\S+)\/c\/([a-f0-9]+)/);
  assert.ok(mUrl, 'canary URL present in .env');
  assert.equal(mUrl[1], `http://127.0.0.1:${port}`);
  const token = mUrl[2];

  const cb = await rawHttp({ port, path: `/c/${token}`, localAddress: '127.77.88.99', headers: { 'User-Agent': 'python-requests/2.31' } });
  assert.equal(cb.status, 200);

  // 3. Credential reuse via login POST (token tag inside password)
  const passLine = envRes.text.split('\n').find(l => l.startsWith('DB_PASSWORD='));
  const password = passLine.slice('DB_PASSWORD='.length).trim();
  const loginPost = await rawHttp({
    port, path: '/admin/login', method: 'POST', localAddress: '127.99.88.77',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'curl/8.9' },
    body: `username=admin&password=${encodeURIComponent(password)}`,
  });
  assert.equal(loginPost.status, 401);

  // 4. Docker lifecycle over HTTP from another IP
  const dIp = '127.30.40.50';
  const dHeaders = { 'User-Agent': 'Docker-Client/27.1.1', 'Accept-Encoding': 'zstd', 'Content-Type': 'application/json' };
  const create = await rawHttp({ port, path: '/v1.44/containers/create?name=artex-poc-77', method: 'POST', localAddress: dIp, headers: dHeaders, body: '{"Image":"alpine","Privileged":true}' });
  assert.equal(create.status, 201);
  const cid = JSON.parse(create.text).Id;
  assert.equal((await rawHttp({ port, path: `/v1.44/containers/${cid}/start`, method: 'POST', localAddress: dIp, headers: dHeaders })).status, 204);
  const execC = await rawHttp({ port, path: `/v1.44/containers/${cid}/exec`, method: 'POST', localAddress: dIp, headers: dHeaders, body: '{"Cmd":["id; echo ARTEX_OK"]}' });
  const eid = JSON.parse(execC.text).Id;
  const execR = await rawHttp({ port, path: `/v1.44/exec/${eid}/start`, method: 'POST', localAddress: dIp, headers: dHeaders, body: '{}' });
  assert.ok(execR.text.includes('ARTEX_OK'));

  // 5. Research scanner scored 0, not tarpitted
  const t0 = Date.now();
  await rawHttp({ port, path: '/.env', localAddress: '127.60.60.60', headers: { 'User-Agent': 'artex-detector' } });
  assert.ok(Date.now() - t0 < 500);

  // 6. Public feed shape, aggregation and strict IP privacy
  const feedRes = await rawHttp({ port, path: '/api/public-feed' });
  assert.equal(feedRes.status, 200);
  assert.ok((feedRes.headers['cache-control'] || '').includes('s-maxage=15'));
  const feed = JSON.parse(feedRes.text);
  assert.equal(feed.empty, false);
  assert.ok(feed.summary.sources >= 4);
  assert.ok(feed.summary.canaries >= 2, `expected >=2 canary hits, got ${feed.summary.canaries}`);
  assert.equal(feed.daily.length, 30);
  assert.equal(feed.funnel.length, 5);
  assert.equal(feed.traps.length, 7);
  assert.equal(feed.heatmap.length, 7);
  assert.ok(feed.captures.some(c => c.outcome === 'HONEYTOKEN'));
  for (const c of feed.captures) {
    assert.ok(!('asn' in c), 'public feed must not include ASN');
    assert.match(c.time, /^\d{2}:\d{2}$/, 'public feed timestamps rounded to minute');
  }

  // Security headers & policy page package checks
  const homeHeaders = await rawHttp({ port, path: '/' });
  assert.ok((homeHeaders.headers['content-security-policy'] || '').includes("script-src 'self'"));
  assert.ok(!(homeHeaders.headers['content-security-policy'] || '').includes('nonce'));
  const htmlOnDisk = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const m of htmlOnDisk.matchAll(/<script\b[^>]*>/gi)) assert.ok(/src=/.test(m[0]), 'no inline <script> blocks');
  const secPage = await rawHttp({ port, path: '/security.html' });
  assert.equal(secPage.status, 200);
  assert.ok(secPage.text.includes('honeypot'));
  const stTxt = await rawHttp({ port, path: '/.well-known/security.txt' });
  assert.ok(stTxt.text.includes('Policy: https://www.pizca.me/security.html'));
  for (const fullIp of [ipA, '127.77.88.99', '127.99.88.77', dIp]) {
    assert.ok(!feedRes.text.includes(fullIp), `full IP leaked in public feed: ${fullIp}`);
  }

  // 7. Admin NDJSON logs auth & format
  assert.equal((await rawHttp({ port, path: '/api/hp-logs' })).status, 401);
  assert.equal((await rawHttp({ port, path: '/api/hp-logs', headers: { Authorization: 'Bearer wrong' } })).status, 401);
  const logs = await rawHttp({ port, path: '/api/hp-logs', headers: { Authorization: 'Bearer test-admin-token-123' } });
  assert.equal(logs.status, 200);
  assert.ok(logs.headers['content-type'].includes('ndjson'));
  const lines = logs.text.trim().split('\n');
  assert.ok(lines.length >= 5);
  for (const l of lines) JSON.parse(l); // throws if any line isn't valid JSON
  assert.ok(!logs.text.includes(ipA));
  assert.ok(String(logs.headers['x-content-type-options'] || '').toLowerCase() === 'nosniff');

  // Public feed method hardening + instance cache safe under POST flood
  for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const r = await rawHttp({ port, path: '/api/public-feed?cb=' + Math.random(), method: m, body: 'x=1' });
    assert.equal(r.status, 405, `${m} /api/public-feed must return 405`);
    assert.equal(r.headers.allow, 'GET, HEAD');
  }
  const head = await rawHttp({ port, path: '/api/public-feed', method: 'HEAD' });
  assert.equal(head.status, 200);
});

test('Admin logs refuse to run when token is not configured', async () => {
  const prev = process.env.HONEYPOT_ADMIN_TOKEN;
  delete process.env.HONEYPOT_ADMIN_TOKEN;
  try {
    const out = await buildAdminLogs(new MemoryStore(), { tokenHeader: 'anything' });
    assert.equal(out.status, 503);
  } finally {
    if (prev !== undefined) process.env.HONEYPOT_ADMIN_TOKEN = prev;
  }
});
