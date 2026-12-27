import { buildCtiReportData, renderCtiMarkdown } from '../lib/cti/report.mjs';
import { getStore } from '../lib/honeypot/store.mjs';
import { getSelfTestSources } from '../lib/honeypot/selftest.mjs';

const CACHE_TTL_MS = 180_000; // 3 min server-side cache protects Upstash quota
let cache = { store: null, key: '', at: 0, data: null };

export function resetPublicReportCache() {
  cache = { store: null, key: '', at: 0, data: null };
}

function toHourIso(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return iso;
  return new Date(Math.floor(t / 3_600_000) * 3_600_000).toISOString();
}

// Strip sensitive/private intel from report data for anonymous visitors.
export function sanitizePublicReport(data, lang = 'es') {
  const es = lang !== 'en';
  const pub = JSON.parse(JSON.stringify(data));
  pub.meta.access = 'public';

  pub.actors = (pub.actors || []).map((a, i) => {
    const out = { ...a };
    out.sourceId = `actor-${i + 1}`;
    out.firstSeen = toHourIso(out.firstSeen);
    out.lastSeen = toHourIso(out.lastSeen);
    return out;
  });

  pub.canaryIncidents = (pub.canaryIncidents || []).map((c) => {
    const out = { ...c, time: toHourIso(c.time) };
    delete out.detail;
    return out;
  });

  pub.dockerActivity = (pub.dockerActivity || []).map((d) => {
    const out = { ...d, time: toHourIso(d.time) };
    delete out.detail;
    return out;
  });

  if (pub.infostealer && typeof pub.infostealer === 'object') {
    pub.infostealer.topReplayPairs = (pub.infostealer.topReplayPairs || []).map(p => ({
      domain: p.domain || '', sources: p.sources || 0,
    }));
    pub.infostealer.recentSignals = (pub.infostealer.recentSignals || []).map(s => ({
      ...s, time: toHourIso(s.time),
    }));
  }

  if (pub.iocs) {
    pub.iocs.actionableWarning = es
      ? 'Vista pública sanitizada: los identificadores (actor-N) son correlacionales solo para este informe y los hashes originales, horas exactas y comandos detallados requieren token. Los rangos /24 enmascarados NO deben usarse como bloqueo en firewalls (bloquearían usuarios legítimos).'
      : 'Sanitized public view: actor-N labels are correlational within this report only, and original hashes, exact timestamps and command details require a token. Masked /24 ranges MUST NOT be used as firewall blocklist entries (they would block innocent users).';
  }
  return pub;
}

function sendJson(res, status, obj, cacheHeader = 'no-store') {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheHeader);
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

  try {
    const q = new URL(req.url || '/', 'http://localhost').searchParams;
    let days = 7;
    const rawDays = Number(q.get('days'));
    const rawHours = Number(q.get('hours'));
    if (q.get('days') !== null && Number.isFinite(rawDays) && rawDays > 0) {
      days = rawDays;
    } else if (q.get('hours') !== null && Number.isFinite(rawHours) && rawHours > 0) {
      days = rawHours / 24;
    }
    days = Math.min(30, Math.max(1, Math.round(days)));
    const hours = days * 24;

    const lang = q.get('lang') === 'en' ? 'en' : 'es';
    const format = q.get('format') === 'md' ? 'md' : 'json';
    const download = q.get('download') === '1';
    const excludeSelfTest = q.get('excludeSelfTest') !== '0' && q.get('excludeSelfTest') !== 'false';
    const store = getStore();
    const key = `${days}:${lang}:${excludeSelfTest}`;
    const now = Date.now();

    if (!cache.data || cache.store !== store || cache.key !== key || now - cache.at > CACHE_TTL_MS) {
      const agg = await store.getAggregates();
      const selfTestSources = excludeSelfTest ? await getSelfTestSources(store) : [];
      const full = buildCtiReportData({
        events: Array.isArray(agg.events) ? agg.events : [],
        nowMs: now,
        windowHours: hours,
        lang,
        excludeSelfTest,
        selfTestSources,
      });
      cache = { store, key, at: now, data: sanitizePublicReport(full, lang) };
    }

    const data = cache.data;
    const body = format === 'md' ? renderCtiMarkdown(data) : JSON.stringify(data);
    res.statusCode = 200;
    res.setHeader('Content-Type', format === 'md' ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (download) {
      const day = data.meta.generatedAt.slice(0, 10);
      res.setHeader('Content-Disposition', `attachment; filename="cti-public-${day}.${format}"`);
    }
    res.end(method === 'HEAD' ? undefined : body);
  } catch {
    sendJson(res, 500, { error: 'report_unavailable' });
  }
}
