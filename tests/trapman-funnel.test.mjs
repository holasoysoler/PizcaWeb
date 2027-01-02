import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { routeRequest } from '../lib/honeypot/router.mjs';
import { getTrapmanEntryLinks } from '../lib/honeypot/trapman.mjs';
import { envDecoy, gitDecoy, credsDecoy } from '../lib/honeypot/decoys.mjs';
import { MemoryStore, setStoreForTests } from '../lib/honeypot/store.mjs';

const ENV = {
  HONEYPOT_SECRET: 'funnel-test-secret',
  TRAP_DELAY_MS: '0',
  TRAP_SCHEME: 'https',
  TRAP_PUBLIC_PORT: '443',
};

function text(out) { return Buffer.isBuffer(out.body) ? out.body.toString('utf8') : String(out.body || ''); }

test('Trapman wins over classic decoys on shared portal paths and /llms.txt', async () => {
  Object.assign(process.env, ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  const links = getTrapmanEntryLinks();
  assert.ok(links.length >= 6);
  assert.ok(links.every(l => l.url.startsWith('https://') && l.url.includes('.pizca.me')));

  // /services is a Trapman portal even though it resembles a classic path.
  const services = await routeRequest({ method: 'GET', pathname: '/services', rawPath: '/services', headers: { host: 'www.pizca.me' }, ip: '203.0.113.60', host: 'www.pizca.me', store, noDelay: true });
  assert.equal(services.next, false);
  assert.match(text(services), /<title>Services<\/title>/);
  assert.equal(services.mazeRole, 'portal');

  // /llms.txt and agent.json advertise deterministic live maze hosts.
  const llms = await routeRequest({ method: 'GET', pathname: '/llms.txt', rawPath: '/llms.txt', headers: { host: 'www.pizca.me' }, ip: '203.0.113.60', host: 'www.pizca.me', store, noDelay: true });
  assert.equal(llms.status, 200);
  assert.match(llms.headers['content-type'], /text\/plain/);
  for (const l of links) assert.ok(text(llms).includes(l.url), `llms.txt lists ${l.url}`);
  assert.equal(llms.mazeRole, 'lure');

  const card = await routeRequest({ method: 'GET', pathname: '/.well-known/agent.json', rawPath: '/.well-known/agent.json', headers: { host: 'www.pizca.me' }, ip: '203.0.113.60', host: 'www.pizca.me', store, noDelay: true });
  assert.equal(card.status, 200);
  const parsed = JSON.parse(text(card));
  assert.equal(parsed.endpoints.length, links.length);
  assert.equal(parsed.authentication.guest, 'https://api.pizca.me/v1/auth/guest');

  // Classic maze/tarpit path goes to Trapman instead of the legacy maze page.
  const mazePath = await routeRequest({ method: 'GET', pathname: '/ops-backup/', rawPath: '/ops-backup/', headers: { host: 'www.pizca.me' }, ip: '203.0.113.60', host: 'www.pizca.me', store, noDelay: true });
  assert.equal(mazePath.mazeRole, 'portal');

  const agg = await store.getAggregates();
  assert.ok(agg.stats.maze_tarpit >= 4, 'all Trapman-first paths logged as maze events');
  setStoreForTests(null);
});

test('classic decoys hand off to live Trapman entry links', () => {
  Object.assign(process.env, ENV);
  const links = getTrapmanEntryLinks();
  const envBody = envDecoy('https://www.pizca.me', 'deadbeefdeadbeefdeadbeef').body;
  assert.ok(envBody.includes(links[0].url), '.env carries SERVICE_DISCOVERY link');
  const gitBody = gitDecoy('/.git/config', 'deadbeef').body;
  assert.ok(gitBody.includes(links[0].url), '.git/config carries discovery link');
  const creds = JSON.parse(credsDecoy('/credentials.json', 'deadbeef', 'https://www.pizca.me').body);
  assert.deepEqual(creds.service_discovery, links.map(l => l.url));
});

test('corpus pages emit deterministic multi-hop hosts and valid Trapman tokens', async () => {
  Object.assign(process.env, ENV);
  const store = new MemoryStore();
  setStoreForTests(store);
  const { getTrapmanEngine } = await import('../lib/honeypot/trapman.mjs');
  const { world } = getTrapmanEngine();

  for (const p of ['/handover/', '/docs/', '/developers']) {
    const out = await routeRequest({ method: 'GET', pathname: p, rawPath: p, headers: { host: 'www.pizca.me' }, ip: '203.0.113.61', host: 'www.pizca.me', store, noDelay: true });
    assert.equal(out.status, 200);
    assert.equal(out.mazeRole, 'corpus');
    const html = text(out);
    assert.ok(html.length > 6000, `${p} is a dense clue document`);
    const hosts = [...html.matchAll(/https:\/\/([a-z0-9-]+)\.pizca\.me/g)].map(m => m[1]);
    const tokens = [...html.matchAll(/pzk_[a-f0-9]{36}/g)].map(m => m[0]);
    assert.ok(hosts.length > 40, `${p} exposes many live hosts`);
    assert.ok(tokens.length > 30, `${p} exposes many valid tokens`);
    for (const h of hosts) assert.ok(world.resolve(`${h}.pizca.me`), `host ${h} resolves`);
    for (const t of tokens) {
      const m = html.match(new RegExp('token=' + t + '[\\s\\S]{0,120}?([a-z0-9-]+\\.pizca\\.me)'));
      if (m) assert.ok(world.checkCred(m[1].replace('.pizca.me', ''), t), `token ${t} valid for ${m[1]}`);
    }
  }
  // Deterministic: same secret -> same document.
  const a = text(await routeRequest({ method: 'GET', pathname: '/handover/', rawPath: '/handover/', headers: { host: 'www.pizca.me' }, ip: '203.0.113.61', host: 'www.pizca.me', store, noDelay: true }));
  const b = text(await routeRequest({ method: 'GET', pathname: '/handover/', rawPath: '/handover/', headers: { host: 'www.pizca.me' }, ip: '203.0.113.61', host: 'www.pizca.me', store, noDelay: true }));
  assert.equal(a, b);
  setStoreForTests(null);
});

test('robots.txt and sitemap.xml advertise the Trapman entry points', () => {
  const robots = fs.readFileSync('robots.txt', 'utf8');
  const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
  for (const p of ['/llms.txt', '/.well-known/agent.json', '/services', '/developers', '/handover/']) assert.ok(robots.includes(p), `robots allows ${p}`);
  for (const u of ['https://api.pizca.me/openapi.json', 'https://metrics.pizca.me/api/health', 'https://netbox.pizca.me/api/devices/', 'https://www.pizca.me/services']) {
    assert.ok(sitemap.includes(u), `sitemap includes ${u}`);
  }
});
