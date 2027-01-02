import { buildAdminLogs, invalidateFeedCache, timingSafeMatch } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';
import { resetTrapmanDashboardCache } from './trapman-dashboard.js';

export default async function handler(req, res) {
  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const tokenHeader = String(req.headers['x-honeypot-token'] || '');
  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';

  if (String(req.method || 'GET').toUpperCase() === 'DELETE') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (!configured || (!timingSafeMatch(tokenHeader, configured) && !timingSafeMatch(bearer, configured))) {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: 'unauthorized' }));
      return;
    }
    try {
      const store = getStore();
      if (typeof store.resetTelemetry === 'function') await store.resetTelemetry();
      invalidateFeedCache();
      resetTrapmanDashboardCache();
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, message: 'telemetry reset' }));
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: String(err && err.message || err).slice(0, 160) }));
    }
    return;
  }

  const out = await buildAdminLogs(getStore(), { tokenHeader, bearer });
  res.statusCode = out.status;
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  res.end(out.body);
}
