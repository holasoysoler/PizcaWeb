import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';

import publicCapturesHandler, { resetPublicCapturesCache } from '../api/public-captures.js';
import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';
import { handleHoneypot, buildPublicFeed } from '../lib/honeypot/handler.mjs';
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

function assertPublicPrivacyNoLeaks(payload, secrets = []) {
  const s = JSON.stringify(payload);
  for (const item of [...(payload.events || []), ...(payload.related || []), ...(payload.sources || [])]) {
    assert.ok(!('detail' in item), 'public drill-down never includes detail');
    assert.ok(!('asn' in item), 'public drill-down never includes ASN');
    assert.ok(!('ipHash' in item), 'public drill-down never exposes raw ipHash');
    if ('time' in item) assert.match(item.time, /^\d{2}:\d{2}$/, 'time rounded to HH:MM');
    if (item.ip) assert.match(item.ip, /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.x|0\.0\.0\.x|unknown|)$|x$/i, `masked IP shape: ${item.ip}`);
  }
  assert.ok(!s.includes('ASN'), 'no ASN strings leaked');
  for (const sec of secrets) assert.ok(!s.includes(sec), `secret must not leak: ${sec.slice(0, 8)}…`);
}

test('public drill-down endpoint: filters, cross-links and strict privacy', async (t) => {
  const prevUrl = process.env.KV_REST_API_URL;
  const prevTok = process.env.KV_REST_API_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  const store = new MemoryStore();
  setStoreForTests(store);
  resetPublicCapturesCache();
  const server = await startServer({ port: 0 });
  const port = server.address().port;
  t.after(() => {
    server.close();
    setStoreForTests(null);
    resetPublicCapturesCache();
    if (prevUrl !== undefined) process.env.KV_REST_API_URL = prevUrl;
    if (prevTok !== undefined) process.env.KV_REST_API_TOKEN = prevTok;
  });

  // Generate diverse events across 3 source IPs with honeytokens and AI scores
  for (let i = 0; i < 3; i++) {
    await handleHoneypot({ method: 'GET', pathname: '/.env', ip: `203.0.113.${10 + i}`, country: 'DE', store, noDelay: true, headers: { 'user-agent': 'artex-recon/1.0' } });
    await handleHoneypot({ method: 'GET', pathname: '/credentials.json', ip: `203.0.113.${10 + i}`, country: 'DE', store, noDelay: true, headers: { 'user-agent': 'curl/8.9' } });
  }
  // Canary callback from reused credential on login
  const feed0 = await store.getAggregates();
  const envEv = feed0.events.find(e => e.trapId === 'env');
  // Trigger canary outcome via direct flagged event and via real canary callback token from token store
  await store.recordEvent({ ts: Date.now(), dayKey: new Date().toISOString().slice(0, 10), heatKey: '0_1', ipHash: 'b'.repeat(64), ipMasked: '198.51.100.x', country: 'LT', method: 'GET', path: 'canary:abc123', trapId: 'canary', score: 100, isArtex: true, isCanary: true, outcome: 'HONEYTOKEN', dwell: 'token', tarpitMs: 0, uaShort: 'python-http', family: 'Python', reasons: ['canary_token_hit'] });

  const canRes = await rawHttp({ port, path: '/api/public-captures?view=events&metric=canaries' });
  assert.equal(canRes.status, 200);
  const canJ = JSON.parse(canRes.text);
  assert.ok(canJ.events.length >= 1);
  assert.ok(canJ.events.every(e => e.isCanary === true), 'metric=canaries only returns canary events');
  assertPublicPrivacyNoLeaks(canJ);

  // Source filtering by opaque src ID from first AI event
  const aiRes = await rawHttp({ port, path: '/api/public-captures?view=sources&metric=ai' });
  const aiJ = JSON.parse(aiRes.text);
  assert.ok(aiJ.events.every(e => e.isArtex === true), 'metric=ai returns only AI-flagged events');
  assert.ok(aiJ.sources.length >= 1);
  assertPublicPrivacyNoLeaks(aiJ);

  const firstSrc = aiJ.sources[0].src;
  const srcRes = await rawHttp({ port, path: `/api/public-captures?src=${firstSrc}&view=events` });
  const srcJ = JSON.parse(srcRes.text);
  assert.ok(srcJ.events.length > 0 && srcJ.events.every(e => e.src === firstSrc), 'src filter returns only that origin');
  assert.ok(srcJ.sources.length === 1, 'grouped sources respects src filter');

  // Country filter and trapId filter
  const ccJ = JSON.parse((await rawHttp({ port, path: '/api/public-captures?cc=LT' })).text);
  assert.ok(ccJ.events.every(e => e.cc === 'LT'));
  const trJ = JSON.parse((await rawHttp({ port, path: '/api/public-captures?trapId=creds' })).text);
  assert.ok(trJ.events.length > 0 && trJ.events.every(e => e.trapId === 'creds'));

  // eid exact lookup + related events from same origin
  const eid = srcJ.events[0].eid;
  const oneJ = JSON.parse((await rawHttp({ port, path: `/api/public-captures?eid=${eid}` })).text);
  assert.equal(oneJ.view, 'single');
  assert.equal(oneJ.events.length, 1);
  assert.equal(oneJ.events[0].eid, eid);
  assert.ok(oneJ.related.every(r => r.src === oneJ.events[0].src && r.eid !== eid), 'related events share src origin');
  assertPublicPrivacyNoLeaks(oneJ);

  // Method guard 405 with Allow header
  const post = await rawHttp({ port, path: '/api/public-captures', method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers['allow'], 'GET, HEAD');

  // /api/public-feed includes eid and src matching endpoint lookup
  resetPublicCapturesCache();
  const feed = await buildPublicFeed(store, { forceFresh: true });
  assert.ok(feed.captures[0].id && feed.captures[0].src, 'public feed captures carry opaque id and src');
  const byFeedId = JSON.parse((await rawHttp({ port, path: `/api/public-captures?eid=${feed.captures[0].id}` })).text);
  assert.equal(byFeedId.events.length, 1, 'eid from public feed resolves exact record in drill-down endpoint');
  assert.equal(byFeedId.events[0].ip, feed.captures[0].ip);

  // index.html includes dialog, drilldown script and no inline scripts
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="ledgerModal"'));
  assert.ok(html.includes('/assets/js/ledger-drilldown.js'));
  for (const m of html.matchAll(/<script\b[^>]*>/gi)) assert.ok(/src=/.test(m[0]), 'no inline scripts');
});
