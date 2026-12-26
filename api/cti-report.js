import { buildCtiReportData, renderCtiMarkdown } from '../lib/cti/report.mjs';
import { timingSafeMatch } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}

export default async function handler(req, res) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';
  if (!configured) {
    sendJson(res, 503, { error: 'admin_token_not_configured' });
    return;
  }

  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const tokenHeader = String(req.headers['x-honeypot-token'] || '');
  if (!timingSafeMatch(tokenHeader, configured) && !timingSafeMatch(bearer, configured)) {
    sendJson(res, 401, { error: 'unauthorized' });
    return;
  }

  try {
    const q = new URL(req.url || '/', 'http://localhost').searchParams;

    let hours = 168;
    const rawHours = Number(q.get('hours'));
    const rawDays = Number(q.get('days'));
    if (q.get('hours') !== null && Number.isFinite(rawHours) && rawHours > 0) {
      hours = rawHours;
    } else if (q.get('days') !== null && Number.isFinite(rawDays) && rawDays > 0) {
      hours = rawDays * 24;
    }
    hours = Math.min(720, Math.max(1, Math.round(hours)));

    const lang = q.get('lang') === 'en' ? 'en' : 'es';
    const format = q.get('format') === 'json' ? 'json' : 'md';
    const download = q.get('download') === '1';

    const agg = await getStore().getAggregates();
    const data = buildCtiReportData({
      events: Array.isArray(agg.events) ? agg.events : [],
      nowMs: Date.now(),
      windowHours: hours,
      lang,
    });

    data.meta.access = 'full';
    const body = format === 'json' ? JSON.stringify(data) : renderCtiMarkdown(data);
    res.statusCode = 200;
    res.setHeader('Content-Type', format === 'json' ? 'application/json; charset=utf-8' : 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (download) {
      const day = data.meta.generatedAt.slice(0, 10);
      res.setHeader('Content-Disposition', `attachment; filename="cti-${day}.${format}"`);
    }
    res.end(method === 'HEAD' ? undefined : body);
  } catch {
    sendJson(res, 500, { error: 'report_unavailable' });
  }
}
