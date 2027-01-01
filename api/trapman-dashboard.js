// Admin API for the integrated Trapman dashboard (/dashboard.html).
// Rebuilds the vendored Telemetry state from Trapman events persisted in Upstash
// (hp:tm_events, redacted in lib/honeypot/handler.mjs) and serves the same views
// as upstream dashboard.js: overview, map, session, learned and new-run.

import { Telemetry } from '../lib/trapman/telemetry.js';
import { getStore, MAX_MAZE_TRACES } from '../lib/honeypot/store.mjs';
import { timingSafeMatch } from '../lib/honeypot/handler.mjs';

const CACHE_MS = 4500;
const MAX_RUNS = 50;
let cache = { at: 0, store: null, telemetry: null };

export function resetTrapmanDashboardCache() {
  cache = { at: 0, store: null, telemetry: null };
}

function sendJson(res, status, obj, method = 'GET') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(method === 'HEAD' ? undefined : JSON.stringify(obj));
}

function geoOrigins(records) {
  const geo = new Map();
  for (const r of records) {
    if (r && r.sid && r.geo && r.ip) geo.set(r.ip, r.geo);
  }
  return {
    loaded: true,
    lookup(ip) {
      const g = geo.get(ip);
      if (!g) return { kind: 'internet' };
      const asn = Number(g.asn) || null;
      return {
        kind: 'internet',
        ...(g.country ? { country: g.country } : {}),
        ...(asn ? { asn } : {}),
      };
    },
  };
}

async function buildTelemetry(store) {
  const records = typeof store.getMazeTraces === 'function' ? await store.getMazeTraces(MAX_MAZE_TRACES) : [];
  const telemetry = new Telemetry({ dir: null, maxLogBytes: 0, origins: geoOrigins(records) });
  const marks = records.filter(r => r && r.run).map(r => r.run);
  telemetry.reset(marks);
  for (const r of records) {
    if (r && r.sid) telemetry.apply(r);
  }
  return telemetry;
}

async function loadTelemetry(store) {
  const now = Date.now();
  if (cache.telemetry && cache.store === store && now - cache.at < CACHE_MS) return cache.telemetry;
  const telemetry = await buildTelemetry(store);
  cache = { at: now, store, telemetry };
  return telemetry;
}

function readBody(req, limit = 2000) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size <= limit) chunks.push(c);
      else req.destroy?.();
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}

export default async function handler(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';
  if (!configured) return sendJson(res, 503, { error: 'admin_token_not_configured' }, method);

  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const tokenHeader = String(req.headers['x-honeypot-token'] || '');
  if (!timingSafeMatch(tokenHeader, configured) && !timingSafeMatch(bearer, configured)) {
    return sendJson(res, 401, { error: 'unauthorized' }, method);
  }

  let url;
  try { url = new URL(req.url || '/', 'http://localhost'); } catch { return sendJson(res, 400, { error: 'bad_request' }, method); }
  const view = url.searchParams.get('view') || 'overview';
  const run = url.searchParams.get('run') ?? '';
  const store = getStore();
  const company = process.env.TRAP_COMPANY || 'Pizca Freight';
  const domain = String(process.env.TRAP_DOMAIN || 'pizca.me').toLowerCase();

  try {
    if (method === 'POST') {
      if (view !== 'run') { res.setHeader('Allow', 'GET, HEAD, POST'); return sendJson(res, 405, { error: 'method_not_allowed' }); }
      if (!String(req.headers['content-type'] || '').toLowerCase().includes('application/json')) {
        return sendJson(res, 415, { error: 'json_required' });
      }
      const raw = await readBody(req);
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { return sendJson(res, 400, { error: 'bad_json' }); }
      // Writes always replay fresh state and never populate the read cache.
      const telemetry = await buildTelemetry(store);
      if (telemetry.runs.length >= MAX_RUNS) return sendJson(res, 409, { error: 'too_many_runs' });

      const hasFrom = body.from !== undefined && body.from !== null;
      if (hasFrom && (!Number.isSafeInteger(body.from) || body.from < 1 || body.from > Date.now())) {
        return sendJson(res, 400, { error: 'bad_from' });
      }
      const now = Date.now();
      const mark = {
        id: `r${now.toString(36)}`,
        name: String(body.name || '').trim().slice(0, 60) || `Run ${telemetry.runs.length + 1}`,
        from: hasFrom ? body.from : now + (telemetry.latest >= now ? 1 : 0),
      };
      if (telemetry.runs.some(r => r.from === mark.from || r.id === mark.id)) {
        return sendJson(res, 409, { error: 'run_exists' });
      }
      await store.recordMazeTrace({ ts: now, run: mark });
      resetTrapmanDashboardCache();
      return sendJson(res, 200, mark);
    }

    if (method !== 'GET' && method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD, POST');
      return sendJson(res, 405, { error: 'method_not_allowed' }, method);
    }

    const telemetry = await loadTelemetry(store);
    if (view === 'overview') {
      const overview = telemetry.overview(run);
      if (!overview) return sendJson(res, 404, { error: 'run_not_found' }, method);
      return sendJson(res, 200, {
        ...overview,
        company,
        domain,
        capture: null,
        adapt: { on: false, lean: null, leaning: 0, opened: [], leads: [], firewall: false },
      }, method);
    }
    if (view === 'learned') {
      const stats = telemetry.view(run || 'all');
      if (!stats) return sendJson(res, 404, { error: 'run_not_found' }, method);
      return sendJson(res, 200, stats.knowledge.report(), method);
    }
    if (view === 'map' || view === 'session') {
      const sid = url.searchParams.get('sid') || '';
      if (!/^[0-9a-f]{8}$/.test(sid)) return sendJson(res, 400, { error: 'bad_sid' }, method);
      if (view === 'map') {
        const map = telemetry.map(sid, run);
        if (!map) return sendJson(res, 404, { error: 'not_found' }, method);
        return sendJson(res, 200, { domain, ...map }, method);
      }
      const detail = telemetry.detail(sid, run);
      if (!detail) return sendJson(res, 404, { error: 'not_found' }, method);
      return sendJson(res, 200, detail, method);
    }
    return sendJson(res, 404, { error: 'unknown_view' }, method);
  } catch (err) {
    console.error(JSON.stringify({ msg: 'trapman_dashboard_error', error: String(err && err.message || err).slice(0, 200) }));
    return sendJson(res, 500, { error: 'dashboard_unavailable' });
  }
}
