import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { handleHoneypot } from '../lib/honeypot/handler.mjs';
import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';
import { setSelfTestSources, invalidateSelfTestCache } from '../lib/honeypot/selftest.mjs';
import { buildCtiReportData, renderCtiMarkdown } from '../lib/cti/report.mjs';
import { resetPublicReportCache } from '../api/public-report.js';
import { main as cliMain } from '../scripts/cti-report.mjs';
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

test('self-test header is unspoofable without admin token and marks only authenticated self-tests', async () => {
  const prevAdmin = process.env.HONEYPOT_ADMIN_TOKEN;
  process.env.HONEYPOT_ADMIN_TOKEN = 'real-admin-selftest-secret';
  try {
    const store = new MemoryStore();
    // Attacker tries to hide probes by setting self-test header without knowing admin token
    await handleHoneypot({
      method: 'GET', pathname: '/.env', ip: '203.0.113.10', store, noDelay: true,
      headers: { 'user-agent': 'evil-attacker', 'x-honeypot-selftest': 'wrong-token-guess' },
    });
    await handleHoneypot({
      method: 'GET', pathname: '/.env', ip: '203.0.113.11', store, noDelay: true,
      headers: { 'user-agent': 'evil-attacker', 'x-honeypot-selftest': 'real-admin-selftest-secretX' },
    });
    // Genuine owner self-test with exact admin token
    await handleHoneypot({
      method: 'GET', pathname: '/.env', ip: '203.0.113.20', store, noDelay: true,
      headers: { 'user-agent': 'owner-test', 'x-honeypot-selftest': 'real-admin-selftest-secret' },
    });

    const agg = await store.getAggregates();
    const selfTestEvents = agg.events.filter(e => e.selfTest === true);
    assert.equal(selfTestEvents.length, 1, 'exactly the correctly authenticated self-test marked');
    assert.equal(agg.events.filter(e => !e.selfTest).length, 2, 'spoofed wrong headers never mark selfTest');

    // Organic report excludes only the genuine self-test
    const data = buildCtiReportData({ events: agg.events, nowMs: Date.now(), windowHours: 24, lang: 'es', excludeSelfTest: true });
    assert.equal(data.summary.probes, 2, 'organic report keeps the 2 non-self-test probes');
    assert.equal(data.meta.selfTestsExcluded, 1);
    assert.equal(data.meta.windowTotalEvents, 3);
    assert.equal(data.meta.excludeSelfTest, true);
    const md = renderCtiMarkdown(data);
    assert.ok(md.includes('Filtro orgánico activo') && md.includes('**1**'));
  } finally {
    if (prevAdmin !== undefined) process.env.HONEYPOT_ADMIN_TOKEN = prevAdmin;
    else delete process.env.HONEYPOT_ADMIN_TOKEN;
  }
});

test('configured self-test source hashes exclude legacy unflagged self-tests via API, public-report and CLI', async () => {
  const prevAdmin = process.env.HONEYPOT_ADMIN_TOKEN;
  const prevKvUrl = process.env.KV_REST_API_URL;
  const prevKvTok = process.env.KV_REST_API_TOKEN;
  process.env.HONEYPOT_ADMIN_TOKEN = 'cfg-admin-token-123';
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;

  const store = new MemoryStore();
  setStoreForTests(store);
  invalidateSelfTestCache();
  resetPublicReportCache();

  // Seed 3 organic external events + 4 legacy self-test events (unflagged, same ipHash as our manual test IP)
  for (let i = 0; i < 3; i++) {
    await handleHoneypot({ method: 'GET', pathname: '/credentials.json', ip: `88.198.43.${10 + i}`, store, noDelay: true, headers: { 'user-agent': 'scanner-' + i } });
  }
  for (let i = 0; i < 4; i++) {
    await handleHoneypot({ method: 'GET', pathname: '/.env', ip: '185.210.18.91', store, noDelay: true, headers: { 'user-agent': 'our-manual-tests' } });
  }
  // Plus 2 new self-tests flagged via authenticated header (different IP so flagged flag handles them)
  for (let i = 0; i < 2; i++) {
    await handleHoneypot({
      method: 'GET', pathname: '/.aws/credentials', ip: '192.0.2.99', store, noDelay: true,
      headers: { 'user-agent': 'flagged-selftest', 'x-honeypot-selftest': 'cfg-admin-token-123' },
    });
  }

  const server = await startServer({ port: 0 });
  const port = server.address().port;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cti-selftest-'));

  try {
    // Unauthenticated / wrong token cannot write self-test config
    const unauth = await rawHttp({ port, path: '/api/cti-config', method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sourceHashes: ['deadbeefdeadbeef0011'] }) });
    assert.equal(unauth.status, 401);

    // Compute the actual ipHash of our legacy test IP using an event from store
    const agg0 = await store.getAggregates();
    const legacyHash = agg0.events.find(e => e.ipMasked === '185.210.18.x')?.ipHash;
    assert.ok(legacyHash, 'legacy test ipHash present');

    const put = await rawHttp({
      port, path: '/api/cti-config', method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: 'Bearer cfg-admin-token-123' },
      body: JSON.stringify({ sourceHashes: [legacyHash.slice(0, 16)] }), // 16-char id_hash format from /api/hp-logs
    });
    assert.equal(put.status, 200);
    assert.equal(JSON.parse(put.text).count, 1);

    // Private endpoint with excludeSelfTest=1: 7 total in window minus 4 legacy minus 2 flagged = 1? (3 organic + 4 legacy + 2 flagged = 9 total -> 3 organic!)
    const fullR = await rawHttp({ port, path: '/api/cti-report?format=json&hours=24', headers: { authorization: 'Bearer cfg-admin-token-123' } });
    const fullJ = JSON.parse(fullR.text);
    assert.equal(fullJ.summary.probes, 9, 'without filter sees all 9');
    assert.equal(fullJ.meta.excludeSelfTest, false);

    const orgR = await rawHttp({ port, path: '/api/cti-report?format=json&hours=24&excludeSelfTest=1', headers: { authorization: 'Bearer cfg-admin-token-123' } });
    const orgJ = JSON.parse(orgR.text);
    assert.equal(orgJ.summary.probes, 3, 'organic report only keeps the 3 external scanner probes');
    assert.equal(orgJ.meta.selfTestsExcluded, 6, 'reports 4 legacy + 2 flagged = 6 excluded self-tests');
    assert.ok(orgJ.actors.every(a => a.ipMasked !== '185.210.18.x'), 'self-test source actors removed from organic report');
    const mdOrg = await rawHttp({ port, path: '/api/cti-report?format=md&hours=24&excludeSelfTest=1', headers: { authorization: 'Bearer cfg-admin-token-123' } });
    assert.ok(mdOrg.text.includes('Filtro orgánico activo'), 'Markdown states organic filter and excluded count');

    // Public endpoint excludes self-tests by default, includes with excludeSelfTest=0
    resetPublicReportCache();
    const pubDefault = JSON.parse((await rawHttp({ port, path: '/api/public-report?format=json&days=1' })).text);
    assert.equal(pubDefault.summary.probes, 3, 'public report defaults to organic (3 probes, no self-tests)');
    const pubAll = JSON.parse((await rawHttp({ port, path: '/api/public-report?format=json&days=1&excludeSelfTest=0' })).text);
    assert.equal(pubAll.summary.probes, 9, 'public report with excludeSelfTest=0 includes all 9');

    // CLI --exclude-self-test and --organic alias
    await cliMain(['--url', `http://127.0.0.1:${port}`, '--token', 'cfg-admin-token-123', '--hours', '24', '--exclude-self-test', '--out', tmpDir, '--no-dated', '--format', 'json']);
    const cliOut = JSON.parse(fs.readFileSync(path.join(tmpDir, 'latest.json'), 'utf8'));
    assert.equal(cliOut.summary.probes, 3, 'CLI --exclude-self-test writes organic-only report (3 probes)');
    assert.equal(cliOut.meta.selfTestsExcluded, 6);
  } finally {
    server.close();
    setStoreForTests(null);
    invalidateSelfTestCache();
    resetPublicReportCache();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevAdmin !== undefined) process.env.HONEYPOT_ADMIN_TOKEN = prevAdmin; else delete process.env.HONEYPOT_ADMIN_TOKEN;
    if (prevKvUrl !== undefined) process.env.KV_REST_API_URL = prevKvUrl;
    if (prevKvTok !== undefined) process.env.KV_REST_API_TOKEN = prevKvTok;
  }
});
