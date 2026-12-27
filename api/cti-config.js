import { timingSafeMatch } from '../lib/honeypot/handler.mjs';
import { getSelfTestSources, setSelfTestSources } from '../lib/honeypot/selftest.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    return typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 16_384) break;
  }
  return raw;
}

export default async function handler(req, res) {
  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';
  if (!configured) return sendJson(res, 503, { error: 'admin_token_not_configured' });
  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const tokenHeader = String(req.headers['x-honeypot-token'] || '');
  if (!timingSafeMatch(tokenHeader, configured) && !timingSafeMatch(bearer, configured)) {
    return sendJson(res, 401, { error: 'unauthorized' });
  }

  const method = req.method || 'GET';
  const store = getStore();
  try {
    if (method === 'GET') {
      const sources = await getSelfTestSources(store);
      return sendJson(res, 200, { ok: true, selfTestSourceHashes: sources, count: sources.length });
    }
    if (method === 'PUT' || method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const sources = await setSelfTestSources(store, body.sourceHashes);
      return sendJson(res, 200, { ok: true, selfTestSourceHashes: sources, count: sources.length });
    }
    if (method === 'DELETE') {
      const sources = await setSelfTestSources(store, []);
      return sendJson(res, 200, { ok: true, selfTestSourceHashes: sources, count: 0 });
    }
    res.setHeader('Allow', 'GET, PUT, POST, DELETE');
    return sendJson(res, 405, { error: 'method_not_allowed' });
  } catch {
    return sendJson(res, 400, { error: 'invalid_config_payload' });
  }
}
