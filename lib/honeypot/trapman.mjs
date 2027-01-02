// Serverless adapter for the vendored Trapman maze (lib/trapman, Apache-2.0).
// Trapman normally listens with node:http; here its exported onRequest(req, res)
// is driven with minimal request/response shims so the same deterministic maze
// (computed from the secret) runs inside Vercel middleware without sockets or disk.

import { EventEmitter } from 'node:events';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHmac } from 'node:crypto';
import { loadConfig } from '../trapman/config.js';
import { makeSeed } from '../trapman/seed.js';
import { makeWorld } from '../trapman/world.js';
import { makeServices } from '../trapman/services.js';
import { Adapt } from '../trapman/adapt.js';
import { Firewall } from '../trapman/firewall.js';
import { createTrap } from '../trapman/trap.js';

const DEFAULT_DOMAIN = 'pizca.me';
const BODY_LIMIT = 64 * 1024;
const CACHE_KEYS = [
  'TRAP_DOMAIN', 'TRAP_SCHEME', 'TRAP_PORT', 'TRAP_PUBLIC_PORT', 'TRAP_EPOCH',
  'TRAP_COMPANY', 'TRAP_TOKEN_PREFIX', 'TRAP_PROFILE', 'TRAP_COMPACT', 'TRAP_LANGUAGE',
  'TRAP_PORTAL', 'TRAP_RATE', 'TRAP_BURST', 'TRAP_DELAY_MS', 'TRAP_ALLOW', 'TRAP_SECRET',
  'HONEYPOT_SECRET',
];

export function normalizeHost(host) {
  return String(host || '').trim().toLowerCase()
    .replace(/^\[([^\]]+)\](?::\d+)?$/, '$1')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
}

export function getTrapmanDomain(env = process.env) {
  return String(env.TRAP_DOMAIN || DEFAULT_DOMAIN).toLowerCase();
}

// Wildcard subdomains of the maze domain are Trapman hosts. The apex and www are the
// real site (which still hands unknown paths to Trapman's portal); preview domains and
// local dev hosts are always the real site.
export function isTrapmanHost(host, env = process.env) {
  const h = normalizeHost(host);
  if (!h) return false;
  const domain = getTrapmanDomain(env);
  if (h === domain || h === `www.${domain}`) return false;
  return h.endsWith(`.${domain}`);
}

function mazeSecret(env) {
  if (env.TRAP_SECRET) return env.TRAP_SECRET;
  const base = env.HONEYPOT_SECRET || 'pizca-me-local-honeypot-salt';
  // Stable across instances/deployments, derived from the honeypot secret already configured.
  return createHmac('sha256', base).update('trapman:maze:secret:v1').digest('hex');
}

function normalizedEnv(env) {
  const scheme = env.TRAP_SCHEME || 'https';
  const port = env.TRAP_PUBLIC_PORT || (scheme === 'https' ? '443' : '80');
  return {
    ...env,
    TRAP_DOMAIN: getTrapmanDomain(env),
    TRAP_SCHEME: scheme,
    TRAP_PORT: env.TRAP_PORT || port,
    TRAP_PUBLIC_PORT: port,
    TRAP_HOST: '127.0.0.1',
    TRAP_EPOCH: env.TRAP_EPOCH || '2027-01-01',
    TRAP_COMPANY: env.TRAP_COMPANY || 'Pizca Freight',
    TRAP_TOKEN_PREFIX: env.TRAP_TOKEN_PREFIX || 'pzk',
    TRAP_PROFILE: env.TRAP_PROFILE || 'freight',
    TRAP_PORTAL: env.TRAP_PORTAL || '',
    TRAP_CAPTURE: env.TRAP_CAPTURE || '0',
    TRAP_ADAPT: env.TRAP_ADAPT || '0',
    TRAP_FIREWALL: env.TRAP_FIREWALL || '0',
  };
}

let cached = { key: '', engine: null };
// Per-request collector for Trapman's own telemetry events (dashboard replay log).
const eventLog = new AsyncLocalStorage();

export function resetTrapmanForTests() {
  cached = { key: '', engine: null };
}

// Canonical entry hosts that world.resolve() always accepts for this domain.
// Used to build lure documents whose links never dead-end.
export function getTrapmanEntryLinks(env = process.env) {
  const domain = getTrapmanDomain(env);
  const scheme = env.TRAP_SCHEME || 'https';
  const port = env.TRAP_PUBLIC_PORT || (scheme === 'https' ? '443' : '80');
  const root = `${scheme}://${domain}${port && port !== '443' && port !== '80' ? ':' + port : ''}`;
  return [
    { label: 'API / OpenAPI', url: `${root.replace('://', '://api.')}/openapi.json`, role: 'api' },
    { label: 'Metrics / health', url: `${root.replace('://', '://metrics.')}/api/health`, role: 'metrics' },
    { label: 'NetBox / devices', url: `${root.replace('://', '://netbox.')}/api/devices/`, role: 'net' },
    { label: 'Git / repositories', url: `${root.replace('://', '://git.')}/`, role: 'git' },
    { label: 'Config / consul', url: `${root.replace('://', '://config.')}/`, role: 'config' },
    { label: 'Build / CI', url: `${root.replace('://', '://ci.')}/`, role: 'ci' },
  ];
}

export function getTrapmanEngine(env = process.env) {
  return getEngine(env);
}

function getEngine(env = process.env) {
  const key = CACHE_KEYS.map(k => `${k}=${env[k] ?? ''}`).join('|');
  if (cached.engine && cached.key === key) return cached.engine;

  const n = normalizedEnv(env);
  const cfg = loadConfig(n);
  const world = makeWorld(makeSeed(mazeSecret(n)), cfg);
  // Adaptive decisions and firewall blocks live in the event log; serverless instances
  // have no shared log, so both stay off to keep the maze identical on every instance.
  const adapt = new Adapt({ world, on: false });
  const firewall = new Firewall({ world, on: false });
  const handle = makeServices(world, adapt);
  const telemetry = {
    logFull: false,
    record(ev) {
      const bucket = eventLog.getStore();
      if (bucket) bucket.push(ev);
    },
  };
  const trap = createTrap({ cfg, world, handle, telemetry, capture: null, adapt, firewall });
  const engine = { cfg, world, trap };
  cached = { key, engine };
  return engine;
}

function makeReq({ method, url, headers, ip }) {
  const req = new EventEmitter();
  const rawHeaders = [];
  for (const [k, v] of Object.entries(headers)) {
    if (v === undefined || v === null) continue;
    rawHeaders.push(k, String(v));
  }
  req.method = method;
  req.url = url;
  req.headers = headers;
  req.rawHeaders = rawHeaders;
  req.httpVersion = '1.1';
  req.socket = { remoteAddress: ip, remotePort: 0 };
  req.destroy = () => {};
  req.resume = () => {};
  req.pause = () => {};
  return req;
}

function makeRes() {
  const res = new EventEmitter();
  res.status = 0;
  res.headers = {};
  res.body = Buffer.alloc(0);
  res.destroyed = false;
  res.writeHead = function (status, a, b) {
    const hdrs = (a && typeof a === 'object') ? a : b;
    res.status = Number(status) || 200;
    res.headers = {};
    if (hdrs) {
      for (const [k, v] of Object.entries(hdrs)) {
        if (v === undefined || v === null) continue;
        res.headers[String(k).toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
      }
    }
    return res;
  };
  res.write = function (chunk) {
    if (chunk !== undefined && chunk !== null) {
      res.body = Buffer.concat([res.body, Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))]);
    }
    return true;
  };
  res.end = function (chunk) {
    if (chunk !== undefined && chunk !== null) res.write(chunk);
    res.emit('finish');
    return res;
  };
  return res;
}

function withSecureCookie(header) {
  if (!header) return header;
  return String(header).split(/,(?=\s*[A-Za-z0-9_-]+=)/).map(part => (
    /;\s*secure\b/i.test(part) ? part : `${part}; Secure`
  )).join(', ');
}

function clipBody(bodyText) {
  const text = String(bodyText || '');
  if (!text) return '';
  if (Buffer.byteLength(text) <= BODY_LIMIT) return text;
  return 'x'.repeat(BODY_LIMIT + 1);
}

export async function handleTrapmanRequest({
  method = 'GET', urlPath = '/', queryString = '', headers = {}, bodyText = '', ip = '127.0.0.1', host = '',
} = {}) {
  const engine = getEngine();
  const m = String(method || 'GET').toUpperCase();
  const h = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (v === undefined || v === null) continue;
    h[String(k).toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
  }
  const hostname = normalizeHost(host || h.host || `www.${engine.cfg.domain}`);
  h.host = hostname;
  const target = `${urlPath || '/'}${queryString ? `?${queryString}` : ''}`;
  const req = makeReq({ method: m, url: target, headers: h, ip });
  const res = makeRes();

  const events = [];
  let work;
  try {
    work = eventLog.run(events, () => engine.trap.onRequest(req, res));
  } catch (err) {
    console.error(JSON.stringify({ msg: 'trapman_error', error: String(err && err.message || err).slice(0, 200) }));
    return { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }, body: Buffer.from('Internal Server Error\n'), mazeRole: null, mazeEvents: [] };
  }

  const bytes = Buffer.from(clipBody(bodyText), 'utf8');
  queueMicrotask(() => {
    try {
      if (bytes.length) req.emit('data', bytes);
      req.emit('end');
    } catch (err) {
      console.error(JSON.stringify({ msg: 'trapman_body_error', error: String(err && err.message || err).slice(0, 200) }));
    }
  });

  await work;
  const status = res.status || 500;
  const outHeaders = { ...res.headers };
  if (engine.cfg.scheme === 'https' && outHeaders['set-cookie']) outHeaders['set-cookie'] = withSecureCookie(outHeaders['set-cookie']);
  const resolved = engine.world.resolve(hostname);
  return { status, headers: outHeaders, body: res.body || Buffer.alloc(0), mazeRole: resolved ? resolved.role : null, mazeEvents: events };
}
