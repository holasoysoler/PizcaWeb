import { timingSafeMatch } from '../lib/honeypot/handler.mjs';
import { getAwsPool, setAwsPool } from '../lib/honeypot/aws-canary-pool.mjs';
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
    if (raw.length > 32_768) break;
  }
  return raw;
}

export default async function handler(req, res) {
  const token = String(req.headers['x-honeypot-token'] || '');
  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';
  if (!configured) return sendJson(res, 503, { error: 'admin_token_not_configured' });
  if (!timingSafeMatch(token, configured) && !timingSafeMatch(bearer, configured)) {
    return sendJson(res, 401, { error: 'unauthorized' });
  }

  const method = req.method || 'GET';
  const store = getStore();
  try {
    if (method === 'GET') {
      const pool = await getAwsPool(store);
      // Never return secretAccessKey or manage tokens in summary.
      return sendJson(res, 200, { ok: true, count: pool.length, keys: pool.map(p => ({ poolId: p.poolId, accessKeyId: p.accessKeyId })) });
    }
    if (method === 'PUT' || method === 'POST') {
      const body = JSON.parse(await readBody(req) || '{}');
      const clean = await setAwsPool(store, body.pool);
      return sendJson(res, 200, { ok: true, count: clean.length });
    }
    if (method === 'DELETE') {
      await setAwsPool(store, []);
      return sendJson(res, 200, { ok: true, count: 0 });
    }
    res.setHeader('Allow', 'GET, PUT, POST, DELETE');
    return sendJson(res, 405, { error: 'method_not_allowed' });
  } catch {
    return sendJson(res, 400, { error: 'invalid_pool_payload' });
  }
}
