import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';
import handler from '../api/hp-logs.js';

const ADMIN = 'reset-test-admin-token';

function invoke(method, headers = {}) {
  return new Promise((resolve) => {
    const req = { method, headers, url: '/api/hp-logs' };
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      end(body) { resolve({ status: this.statusCode, body: String(body || '') }); },
    };
    Promise.resolve(handler(req, res)).catch(err => resolve({ status: 500, body: err.message }));
  });
}

test('DELETE /api/hp-logs requires admin token and clears telemetry', async () => {
  const prev = process.env.HONEYPOT_ADMIN_TOKEN;
  process.env.HONEYPOT_ADMIN_TOKEN = ADMIN;
  const store = new MemoryStore();
  setStoreForTests(store);
  await store.recordEvent({
    now: Date.now(), ip: '203.0.113.5', ipHash: 'a'.repeat(64), method: 'GET', path: '/.env',
    trapId: 'env', score: 55, outcome: 'SEÑUELO', isArtex: false, ua: 'curl', uaShort: 'curl',
    country: 'DE', reasons: [], selfTest: false,
  });
  assert.equal((await store.getAggregates()).stats.probes, 1);

  assert.equal((await invoke('DELETE')).status, 401);
  assert.equal((await invoke('DELETE', { authorization: 'Bearer wrong' })).status, 401);

  const ok = await invoke('DELETE', { authorization: `Bearer ${ADMIN}` });
  assert.equal(ok.status, 200);
  assert.equal(JSON.parse(ok.body).ok, true);
  const agg = await store.getAggregates();
  assert.equal(agg.stats.probes, 0);
  assert.equal(agg.events.length, 0);
  assert.equal(agg.stats.maze_tarpit, 0);

  process.env.HONEYPOT_ADMIN_TOKEN = prev;
  setStoreForTests(null);
});
