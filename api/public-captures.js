// Public read-only drill-down endpoint for KPI cards, tables and capture rows.
// Strict privacy identical to public feed: masked a.b.c.x IP, HH:MM time, no ASN,
// no request detail/body, displayPath-masked paths, opaque salted correlation IDs only.

import { getStore, trapBucket } from '../lib/honeypot/store.mjs';
import { displayPath } from '../lib/honeypot/handler.mjs';
import { publicEventId, publicSourceId } from '../lib/honeypot/public-ids.mjs';

// Cache aggregates once per 25s per warm instance so repeated user clicks never hammer Upstash.
const AGG_CACHE_MS = 25_000;
let aggCache = { store: null, at: 0, agg: null };

const ALLOWED_TRAPS = new Set(['env', 'git', 'docker', 'creds', 'canary', 'maze', 'login', 'other']);
const TRAP_LABELS = [
  ['env', '/.env'], ['git', '/.git/config'], ['docker', 'Docker API'], ['creds', 'credentials.json'],
  ['canary', 'canary callback'], ['maze', 'maze / tarpit'], ['login', '/admin/login'], ['other', 'Otras rutas'],
];

const METRIC_PREDICATES = {
  probes: () => true,
  sources: () => true,
  countries: () => true,
  ai: ev => Boolean(ev.isArtex),
  canaries: ev => Boolean(ev.isCanary),
  tarpit: ev => Number(ev.tarpitMs || 0) > 0 || Boolean(ev.isTarpit),
  baseline: ev => Boolean(ev.isBaseline),
  secrets: ev => Boolean(ev.isSecretHit),
  maze: ev => Boolean(ev.isMaze || ev.isTarpit),
  bait: ev => Boolean(ev.isBait),
};

export function resetPublicCapturesCache() {
  aggCache = { store: null, at: 0, agg: null };
}

function toPublicEvent(ev) {
  const rawPath = String(ev.path || '/').split('?')[0];
  return {
    eid: publicEventId(ev),
    src: publicSourceId(ev),
    time: new Date(Number(ev.ts)).toISOString().slice(11, 16),
    ip: String(ev.ipMasked || ''),
    cc: String(ev.country || '--'),
    ua: String(ev.uaShort || 'other'),
    family: String(ev.family || ''),
    path: displayPath(rawPath),
    score: Number(ev.score || 0),
    outcome: String(ev.outcome || 'REGISTRADO'),
    dwell: String(ev.dwell || '—'),
    trapId: trapBucket(ev),
    reasons: (Array.isArray(ev.reasons) ? ev.reasons : [])
      .map(r => String(r).replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 40))
      .filter(Boolean).slice(0, 8),
    isCanary: Boolean(ev.isCanary),
    isArtex: Boolean(ev.isArtex),
    tarpitMs: Number(ev.tarpitMs || 0),
  };
}

function groupSources(events) {
  const map = new Map();
  for (const ev of events) {
    const src = ev.src;
    if (!map.has(src)) {
      map.set(src, { src, ip: ev.ip, cc: ev.cc, probes: 0, canaries: 0, ai: 0, maxScore: 0, lastTime: ev.time, uas: {}, scoreSum: 0 });
    }
    const g = map.get(src);
    g.probes += 1;
    g.scoreSum += ev.score;
    if (ev.isCanary) g.canaries += 1;
    if (ev.isArtex) g.ai += 1;
    if (ev.score > g.maxScore) g.maxScore = ev.score;
    g.lastTime = ev.time;
    g.uas[ev.ua] = (g.uas[ev.ua] || 0) + 1;
  }
  return [...map.values()]
    .sort((a, b) => b.probes - a.probes || b.maxScore - a.maxScore)
    .slice(0, 50)
    .map(g => {
      const topUa = Object.entries(g.uas).sort((a, b) => b[1] - a[1])[0];
      return {
        src: g.src, ip: g.ip, cc: g.cc, probes: g.probes, canaries: g.canaries, ai: g.ai,
        maxScore: g.maxScore, avgScore: Math.round(g.scoreSum / g.probes), lastTime: g.lastTime,
        ua: topUa ? topUa[0] : 'other',
      };
    });
}

function groupCountries(events) {
  const map = new Map();
  for (const ev of events) {
    const cc = ev.cc || '--';
    if (!map.has(cc)) map.set(cc, { cc, count: 0, canaries: 0, sources: new Set() });
    const g = map.get(cc);
    g.count += 1;
    if (ev.isCanary) g.canaries += 1;
    g.sources.add(ev.src);
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count)
    .map(g => ({ cc: g.cc, count: g.count, canaries: g.canaries, sources: g.sources.size }));
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', status === 200 ? 'public, max-age=15, s-maxage=15, stale-while-revalidate=30' : 'no-store');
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
    const viewRaw = q.get('view') || 'events';
    const view = ['events', 'sources', 'countries', 'traps'].includes(viewRaw) ? viewRaw : 'events';
    const metricRaw = q.get('metric') || '';
    const metric = Object.prototype.hasOwnProperty.call(METRIC_PREDICATES, metricRaw) ? metricRaw : '';
    const trapParam = q.get('trapId') || '';
    const trapFilter = ALLOWED_TRAPS.has(trapParam) ? trapParam : '';
    const uaRaw = (q.get('ua') || '').slice(0, 60);
    const ccRaw = (q.get('cc') || '').toUpperCase();
    const ccFilter = /^[A-Z]{2}$/.test(ccRaw) || ccRaw === '--' ? ccRaw : '';
    const srcRaw = (q.get('src') || '').toLowerCase();
    const srcFilter = /^[a-f0-9]{16}$/.test(srcRaw) ? srcRaw : '';
    const eidRaw = (q.get('eid') || '').toLowerCase();
    const eidFilter = /^[a-f0-9]{16}$/.test(eidRaw) ? eidRaw : '';

    const now = Date.now();
    const store = getStore();
    let agg = aggCache.agg;
    if (!agg || aggCache.store !== store || now - aggCache.at > AGG_CACHE_MS) {
      agg = await store.getAggregates();
      aggCache = { store, at: now, agg };
    }

    const rawAll = Array.isArray(agg.events) ? agg.events : [];
    let filtered = rawAll.filter(METRIC_PREDICATES[metric] || (() => true));
    if (trapFilter) filtered = filtered.filter(ev => trapBucket(ev) === trapFilter);
    if (uaRaw) filtered = filtered.filter(ev => String(ev.uaShort || '') === uaRaw);
    if (ccFilter) filtered = filtered.filter(ev => String(ev.country || '--') === ccFilter);
    if (srcFilter) filtered = filtered.filter(ev => publicSourceId(ev) === srcFilter);

    const st = agg.stats || {};
    const globalSummary = {
      probes: Number(st.probes || 0),
      sources: Number(agg.sourceCount || 0),
      aiSources: Number(agg.artexSourceCount || 0),
      canaries: Number(st.canaries || 0),
      countries: Number(agg.countryCount || 0),
      tarpitHours: Number(((Number(st.tarpit_ms || 0)) / 3_600_000).toFixed(2)),
    };

    let bodyObj;
    if (eidFilter) {
      const allPub = rawAll.map(toPublicEvent);
      const match = allPub.find(e => e.eid === eidFilter) || null;
      const related = match ? allPub.filter(e => e.src === match.src && e.eid !== match.eid).slice(0, 12) : [];
      bodyObj = {
        ok: true, view: 'single', eid: eidFilter, generatedAt: new Date(now).toISOString(),
        globalSummary, matchingInRing: match ? 1 : 0, returned: match ? 1 : 0,
        events: match ? [match] : [], related, sources: [], countries: [], traps: [],
      };
    } else {
      const pubFiltered = filtered.map(toPublicEvent);
      const events = pubFiltered.slice(0, 50);
      const sources = groupSources(pubFiltered);
      const countries = groupCountries(pubFiltered);
      const trapCountsMap = {};
      for (const ev of pubFiltered) trapCountsMap[ev.trapId] = (trapCountsMap[ev.trapId] || 0) + 1;
      const traps = TRAP_LABELS.map(([id, label]) => ({
        id, label, count: trapCountsMap[id] || 0, globalCount: Number((agg.traps || {})[id] || 0),
      }));

      bodyObj = {
        ok: true, view, generatedAt: new Date(now).toISOString(),
        applied: { metric: metric || null, trapId: trapFilter || null, ua: uaRaw || null, cc: ccFilter || null, src: srcFilter || null },
        globalSummary,
        ringSize: rawAll.length,
        matchingInRing: pubFiltered.length,
        returned: events.length,
        events, sources, countries, traps,
        related: [],
      };
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=15, stale-while-revalidate=30');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(method === 'HEAD' ? undefined : JSON.stringify(bodyObj));
  } catch {
    sendJson(res, 500, { error: 'captures_unavailable' });
  }
}
