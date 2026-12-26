import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { handleHoneypot } from '../lib/honeypot/handler.mjs';
import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';
import { parseCredentialAttempts, buildCredentialMeta, dailyHmacHex } from '../lib/honeypot/infostealer.mjs';
import { buildCtiReportData, renderCtiMarkdown } from '../lib/cti/report.mjs';
import { sanitizePublicReport, resetPublicReportCache } from '../api/public-report.js';
import { handleAwsCanaryWebhook } from '../lib/honeypot/aws-canary.mjs';
import { setAwsPool, invalidateAwsPoolCache } from '../lib/honeypot/aws-canary-pool.mjs';
import { startServer } from '../scripts/dev-server.mjs';

function rawHttp({ port, path: reqPath = '/', method = 'GET', headers = {}, body = '' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: reqPath, method, headers }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', c => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

test('credential parsers handle form, JSON, multipart and XML-RPC system.multicall', () => {
  const f1 = parseCredentialAttempts('/wp-login.php', { 'content-type': 'application/x-www-form-urlencoded' }, 'log=alice%40corp.es&pwd=S3cret%21');
  assert.equal(f1.totalAttempts, 1);
  assert.equal(f1.attempts[0].user, 'alice@corp.es');
  assert.equal(f1.attempts[0].pass, 'S3cret!');

  const f2 = parseCredentialAttempts('/login', { 'content-type': 'application/json' }, '{"email":"bob@example.io","password":"pw2"}');
  assert.equal(f2.attempts[0].pass, 'pw2');

  const f3 = parseCredentialAttempts('/login', { 'content-type': 'multipart/form-data; boundary=x' }, '--x\r\nContent-Disposition: form-data; name="username"\r\n\r\nmultijuan\r\n--x\r\nContent-Disposition: form-data; name="password"\r\n\r\nmultipart-pass\r\n--x--');
  assert.equal(f3.attempts[0].user, 'multijuan');
  assert.equal(f3.attempts[0].pass, 'multipart-pass');

  const calls = [1, 2, 3].map(i =>
    `<methodCall><methodName>wp.getUsersBlogs</methodName><params>` +
    `<param><value><string>u${i}@corp.org</string></value></param>` +
    `<param><value><string>pw_${i}</string></value></param>` +
    `</params></methodCall>`).join('');
  const xml = `<methodCall><methodName>system.multicall</methodName><params><param><value><array><data>${calls}</data></array></value></param></params></methodCall>`;
  // Note: outer methodCall wraps inner methodCalls in nested XML; parseXmlCredentials matches non-greedy inner blocks via <methodCall>.
  const innerXml = `<methodCall><methodName>system.multicall</methodName><params>${calls}</params></methodCall>`;
  const r = parseCredentialAttempts('/xmlrpc.php', { 'content-type': 'text/xml' }, innerXml || xml);
  assert.ok(r.totalAttempts >= 3, `expected >=3 attempts from multicall, got ${r.totalAttempts}`);
  assert.ok(r.multicall >= 3, `multicall credential count >=3, got ${r.multicall}`);
});

test('HMAC fingerprints correlate within the day and rotate after UTC midnight', () => {
  const t1 = Date.UTC(2026, 0, 10, 10, 0, 0);
  const t2 = Date.UTC(2026, 0, 10, 22, 30, 0);
  const nextDay = Date.UTC(2026, 0, 11, 0, 30, 0);
  const m1 = buildCredentialMeta({ attempts: [{ user: 'A@B.es', pass: 'SamePass99' }], totalAttempts: 1 }, 's', t1);
  const m2 = buildCredentialMeta({ attempts: [{ user: 'a@b.es', pass: 'SamePass99' }], totalAttempts: 1 }, 's', t2);
  const m3 = buildCredentialMeta({ attempts: [{ user: 'a@b.es', pass: 'SamePass99' }], totalAttempts: 1 }, 's', nextDay);
  assert.equal(m1.passFps[0], m2.passFps[0], 'same password same day correlates');
  assert.equal(m1.userFps[0], m2.userFps[0], 'case-insensitive account correlates');
  assert.notEqual(m1.passFps[0], m3.passFps[0], 'daily salt rotates password fingerprint next day');
  assert.notEqual(dailyHmacHex('s', 'p', 'a', t1), dailyHmacHex('other-secret', 'p', 'a', t1), 'secret changes fingerprint');
  assert.ok(!JSON.stringify(m1).includes('SamePass99') && !JSON.stringify(m1).includes('a@b.es'), 'no plaintext in fingerprint meta');
});

test('honeypot decoys, transport token reuse, session cookie replay and credential stuffing', async () => {
  const store = new MemoryStore();
  const T0 = Date.UTC(2026, 0, 10, 12, 0, 0);
  const H = (ua = 'Mozilla/5.0 (compatible; artex-recon/1.0)') => ({ 'user-agent': ua });

  // D: new credential files
  const awsFile = await handleHoneypot({ method: 'GET', pathname: '/.aws/credentials', ip: '203.0.113.10', store, noDelay: true, nowMs: T0, headers: H('aws-cli/2.15') });
  assert.equal(awsFile.status, 200);
  assert.ok(awsFile.body.includes('aws_access_key_id'));
  const kube = await handleHoneypot({ method: 'GET', pathname: '/.kube/config', ip: '203.0.113.11', store, noDelay: true, nowMs: T0, headers: H() });
  assert.ok(kube.body.includes('token: kube.'));
  const dock = await handleHoneypot({ method: 'GET', pathname: '/.docker/config.json', ip: '203.0.113.12', store, noDelay: true, nowMs: T0, headers: H() });
  assert.ok(JSON.parse(dock.body).auths['registry.pizca-internal.example'].identitytoken.length === 22);
  const fz = await handleHoneypot({ method: 'GET', pathname: '/sitemanager.xml', ip: '203.0.113.13', store, noDelay: true, nowMs: T0, headers: H() });
  assert.ok(fz.body.includes('<Pass encoding="base64">'));

  // C: session cookie issued on login POST and replayed from another IP
  const loginPost = await handleHoneypot({
    method: 'POST', pathname: '/admin/login', ip: '198.51.100.20', store, noDelay: true, nowMs: T0,
    headers: { ...H('Mozilla/5.0 curl-checker'), 'content-type': 'application/x-www-form-urlencoded' },
    bodyText: 'username=bot&password=WrongPass123',
  });
  assert.equal(loginPost.status, 401);
  const setCookie = loginPost.headers['Set-Cookie'] || '';
  const sidMatch = setCookie.match(/session_id=([a-f0-9]{22})/);
  assert.ok(sidMatch, `session_id cookie issued, got: ${setCookie}`);

  // Same cookie same IP -> normal 200 panel without cookie_replay event
  const sameOrigin = await handleHoneypot({
    method: 'GET', pathname: '/admin', ip: '198.51.100.20', store, noDelay: true, nowMs: T0 + 1000,
    headers: { ...H('Mozilla/5.0 curl-checker'), cookie: `session_id=${sidMatch[1]}` },
  });
  assert.equal(sameOrigin.status, 200);
  assert.ok(sameOrigin.body.includes('Ops Console'));

  // Same cookie from another IP -> session_cookie_replay canary hit + panel
  const replay = await handleHoneypot({
    method: 'GET', pathname: '/admin', ip: '198.51.100.99', store, noDelay: true, nowMs: T0 + 2000,
    headers: { ...H('python-requests/2.31'), cookie: `session_id=${sidMatch[1]}` },
  });
  assert.equal(replay.status, 200);
  let agg = await store.getAggregates();
  assert.ok(agg.events.some(e => e.reasons.includes('session_cookie_replay') && e.isCanary), 'cookie replay recorded as canary');
  assert.ok(!agg.events.filter(e => e.reasons.includes('session_cookie_replay')).some(e => e.ipMasked === '198.51.100.20'), 'same IP did not trigger replay');

  // Reuse of kube token inside Authorization Basic on GET -> token_reuse_header_or_body
  const kubeTok = kube.body.match(/token: kube\.([a-f0-9]{22})\./)[1];
  await handleHoneypot({
    method: 'GET', pathname: '/admin/settings', ip: '192.0.2.44', store, noDelay: true, nowMs: T0 + 3000,
    headers: { ...H('curl/8.9'), authorization: 'Basic ' + Buffer.from(`ci:${kubeTok}`).toString('base64') },
  });
  agg = await store.getAggregates();
  assert.ok(agg.events.some(e => e.reasons.includes('token_reuse_header_or_body')), 'Basic-auth token reuse detected');

  // B: cross-IP credential pair replay and spray
  const secretPass = 'SuperSecretVictimPass!987';
  for (const ip of ['203.0.113.50', '203.0.113.51']) {
    await handleHoneypot({
      method: 'POST', pathname: '/wp-login.php', ip, store, noDelay: true, nowMs: T0 + 4000,
      headers: { ...H('Mozilla/5.0'), 'content-type': 'application/x-www-form-urlencoded' },
      bodyText: `log=maria%40empresa.es&pwd=${encodeURIComponent(secretPass)}`,
    });
  }
  const xmlCalls = ['u1', 'u2', 'u3', 'u4', 'u5'].map((u, i) =>
    `<methodCall><methodName>wp.getUsersBlogs</methodName><params>` +
    `<param><value><string>${u}@correo-target.com</string></value></param>` +
    `<param><value><string>SprayKey${i}</string></value></param></params></methodCall>`).join('');
  // Same password for all 5 accounts -> spray fingerprint
  const sprayXml = xmlCalls.replace(/SprayKey\d/g, 'OneSprayPass555');
  const xmlRes = await handleHoneypot({
    method: 'POST', pathname: '/xmlrpc.php', ip: '192.0.2.77', store, noDelay: true, nowMs: T0 + 5000,
    headers: { ...H('python-xmlrpc'), 'content-type': 'text/xml' }, bodyText: sprayXml,
  });
  assert.equal(xmlRes.status, 200);
  assert.ok(xmlRes.headers['Content-Type'].includes('text/xml'));

  agg = await store.getAggregates();
  const eventsJson = JSON.stringify(agg.events);
  assert.ok(!eventsJson.includes(secretPass), 'raw victim password never persisted');
  assert.ok(!eventsJson.includes('maria@empresa.es'), 'raw email never persisted');
  assert.ok(!eventsJson.includes('OneSprayPass555'), 'raw spray password never persisted');

  const data = buildCtiReportData({ events: agg.events, nowMs: T0 + 10_000, windowHours: 24, lang: 'es' });
  const inf = data.infostealer;
  assert.ok(inf, 'infostealer section present in report data');
  assert.ok(inf.loginAttempts >= 7, `expected >=7 login password attempts, got ${inf.loginAttempts}`);
  assert.ok(inf.crossIpCredentialReplayCount >= 1, `cross-IP replay detected: ${JSON.stringify(inf.topReplayPairs)}`);
  assert.ok(inf.sprayingPasswordCount >= 1, `password spraying detected: ${inf.sprayingPasswordCount}`);
  assert.ok(inf.cookieReplays >= 1 && inf.cookieIssued >= 1);
  assert.ok(inf.topDomains.some(d => d.domain === 'empresa.es'), 'target email domain counted without local part');

  const mitreIds = data.mitre.map(m => m.id);
  assert.ok(mitreIds.includes('T1110.004'), 'MITRE Credential Stuffing present on evidence');
  assert.ok(mitreIds.includes('T1539'), 'MITRE Steal Web Session Cookie present on evidence');
  assert.ok(mitreIds.includes('T1110.003'), 'MITRE Password Spraying present on evidence');

  const mdEs = renderCtiMarkdown(data);
  assert.ok(mdEs.includes('## Infostealers: credential stuffing'));
  assert.ok(mdEs.includes('| Indicador | Valor |'));
  assert.ok(!mdEs.includes(secretPass) && !mdEs.includes('maria@empresa.es'), 'Markdown never leaks raw credentials');

  // Public report sanitized: no passFp hashes in pairs and hour-rounded times
  const pub = sanitizePublicReport(data, 'es');
  for (const p of pub.infostealer.topReplayPairs) {
    assert.ok(!('passFp' in p) && !('userHint' in p), 'public pair strips HMAC hashes');
  }
  for (const s of pub.infostealer.recentSignals) {
    assert.match(s.time, /:00:00\.000Z$/, 'public signal timestamp rounded to hour');
  }
});

test('AWS pool admin API and canary webhook membership, dedup and probes', async () => {
  const prevStore = process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_URL;
  const prevTok = process.env.KV_REST_API_TOKEN;
  delete process.env.KV_REST_API_TOKEN;
  const prevAdmin = process.env.HONEYPOT_ADMIN_TOKEN;
  process.env.HONEYPOT_ADMIN_TOKEN = 'pool-admin-test-token';
  const store = new MemoryStore();
  setStoreForTests(store);
  invalidateAwsPoolCache();
  resetPublicReportCache();
  const server = await startServer({ port: 0 });
  const port = server.address().port;

  try {
    // Pool admin endpoint auth & upload via HTTP
    assert.equal((await rawHttp({ port, path: '/api/canary-pool' })).status, 401);
    const poolTok = 'aabbccdd001122334455667788';
    const testPoolItem = { poolId: 'p-test', token: poolTok, accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' };
    const put = await rawHttp({
      port, path: '/api/canary-pool', method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: 'Bearer pool-admin-test-token' },
      body: JSON.stringify({ pool: [testPoolItem, { bad: 'row' }] }),
    });
    assert.equal(put.status, 200);
    assert.equal(JSON.parse(put.text).count, 1, 'invalid rows dropped by sanitizer');
    const sum = await rawHttp({ port, path: '/api/canary-pool', headers: { authorization: 'Bearer pool-admin-test-token' } });
    assert.ok(!sum.text.includes('wJalrXUtnFEMI'), 'pool summary never exposes secretAccessKey');

    // Method guard on webhook
    const g = await rawHttp({ port, path: '/api/canary-aws' });
    assert.equal(g.status, 405);

    // Unknown/probe token (like canarytokens validate_webhook test POST) -> 200, nothing recorded
    const probe = await handleAwsCanaryWebhook(store, { token: 'dummy_validation_probe_123', token_type: 'aws_keys' }, { pool: [testPoolItem], dedup: new Map() });
    assert.equal(probe.recorded, false);

    // Assign pool key to a simulated visitor
    await store.putToken(poolTok, { kind: 'aws_pool', poolId: 'p-test', sourcePath: '/.env', ipHash: 'visitorhash' });

    const payload = JSON.stringify({
      token_type: 'aws_keys', token: poolTok, src_ip: '198.51.100.222',
      time: new Date(Date.now()).toISOString(), memo: 'test',
      additional_data: { aws_key_log_data: { service_used: ['sts.amazonaws.com'] } },
      manage_url: 'https://canarytokens.org/manage?secret=should_not_leak',
    });
    const r1 = await rawHttp({ port, path: '/api/canary-aws', method: 'POST', headers: { 'content-type': 'application/json' }, body: payload });
    assert.equal(r1.status, 200);
    assert.equal(JSON.parse(r1.text).recorded, true);

    // Exact retry -> deduplicated
    const r2 = await rawHttp({ port, path: '/api/canary-aws', method: 'POST', headers: { 'content-type': 'application/json' }, body: payload });
    assert.equal(JSON.parse(r2.text).recorded, false, 'duplicate webhook retry deduplicated');

    // Unknown pool token via HTTP -> 200 recorded false (Canarytokens validation compatibility)
    const unknown = await rawHttp({ port, path: '/api/canary-aws', method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: 'not_in_pool_token_xyz' }) });
    assert.equal(unknown.status, 200);
    assert.equal(JSON.parse(unknown.text).recorded, false);

    const agg = await store.getAggregates();
    const hits = agg.events.filter(e => e.reasons.includes('aws_canary_key_used'));
    assert.equal(hits.length, 1, 'exactly one AWS canary hit recorded after dedup');
    assert.equal(hits[0].ipMasked, '198.51.100.x');
    assert.ok(!hits[0].detail.includes('should_not_leak') && !JSON.stringify(hits[0]).includes('manage?secret'), 'manage URL/auth never stored');

    const data = buildCtiReportData({ events: agg.events, nowMs: Date.now(), windowHours: 24, lang: 'en' });
    assert.equal(data.infostealer.awsHits, 1);
    assert.ok(data.infostealer.recentSignals.some(s => s.kind === 'aws_canary'));
  } finally {
    invalidateAwsPoolCache();
    server.close();
    setStoreForTests(null);
    resetPublicReportCache();
    if (prevStore !== undefined) process.env.KV_REST_API_URL = prevStore;
    if (prevTok !== undefined) process.env.KV_REST_API_TOKEN = prevTok;
    if (prevAdmin !== undefined) process.env.HONEYPOT_ADMIN_TOKEN = prevAdmin;
    else delete process.env.HONEYPOT_ADMIN_TOKEN;
  }
});

test('AWS canary pool assignment embeds pool keys and registers kind=aws_pool', async () => {
  const dummy = { poolId: 'test-unit-pool', token: 'unittestawstok0000001abc', accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' };
  try {
    const store = new MemoryStore();
    await setAwsPool(store, [dummy]);
    invalidateAwsPoolCache();
    await setAwsPool(store, [dummy]);
    const T0 = Date.UTC(2026, 0, 10, 12, 0, 0);
    const out = await handleHoneypot({ method: 'GET', pathname: '/.env', ip: '203.0.113.88', store, noDelay: true, nowMs: T0, headers: { 'user-agent': 'artex-recon' } });
    assert.ok(out.body.includes(`AWS_ACCESS_KEY_ID=${dummy.accessKeyId}`), 'env serves real pool access key id');
    assert.ok(out.body.includes(dummy.secretAccessKey), 'env serves pool secret access key');

    const meta = await store.getToken(dummy.token);
    assert.ok(meta && meta.kind === 'aws_pool', 'pool token registered in store as kind=aws_pool for webhook lookup');
    assert.equal(meta.sourcePath, '/.env');

    const agg = await store.getAggregates();
    const data = buildCtiReportData({ events: agg.events, nowMs: T0 + 1000, windowHours: 1, lang: 'es' });
    assert.equal(data.infostealer.awsAssigned, 1, 'assignment reason counted in CTI summary');
  } finally {
    invalidateAwsPoolCache();
  }
});
