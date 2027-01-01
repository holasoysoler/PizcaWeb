import crypto from 'node:crypto';

import { scoreRequest, identifyClient } from './detect.mjs';
import {
  sha256Hex, makeToken, envDecoy, gitDecoy, credsDecoy, dockerDecoy,
  loginDecoy, fakeLoginFailure, notFoundPage, mazePage, xmlRpcFault, panelDecoy,
} from './decoys.mjs';
import { dayKeyUTC, heatCell } from './store.mjs';
import { getAwsPool } from './aws-canary-pool.mjs';
import { publicEventId, publicSourceId } from './public-ids.mjs';
import { parseCredentialAttempts, buildCredentialMeta, safeCredentialDetail, extractSearchableText } from './infostealer.mjs';

export function maskIp(rawIp) {
  let ip = String(rawIp || '').replace(/^::ffff:/i, '').trim();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ip)) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean).slice(0, 3);
    return `${parts.join(':') || '::'}::x`;
  }
  return '0.0.0.x';
}

function getSecret() {
  return process.env.HONEYPOT_SECRET || 'pizca-me-local-honeypot-salt';
}

function getMaxTarpitMs(opts) {
  if (opts && opts.noDelay) return 0;
  const raw = process.env.HONEYPOT_MAX_TARPIT_MS;
  if (raw === undefined || raw === '') return 800;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 2500) : 800;
}

const JSON_HEADERS = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };

export function displayPath(pathname) {
  return String(pathname || '/')
    .replace(/[a-f0-9]{22,64}/gi, '…')
    .replace(/\/{2,}/g, '/')
    .slice(0, 56);
}

function sanitizeDetail(bodyText) {
  return String(bodyText || '').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
}

function makeEvent({ now, ip, ipHash, country, asn, method, path, trapId, score, outcome, isArtex, isCanary = false, isSecretHit = false, isBait = false, isBaseline = false, isMaze = false, isTarpit = false, tarpitMs = 0, ua, reasons = [], dwell = '—', detail = '', cred = null, selfTest = false }) {
  return {
    ts: now, dayKey: dayKeyUTC(now), heatKey: heatCell(now),
    ipHash, ipMasked: maskIp(ip), country: String(country || '').slice(0, 2).toUpperCase(), asn: String(asn || '').slice(0, 24),
    method: String(method || 'GET').toUpperCase().slice(0, 10),
    path: String(path || '/').slice(0, 80), trapId: String(trapId || 'other').slice(0, 20),
    uaShort: (ua?.uaShort || 'other').slice(0, 60), family: ua?.family || '',
    score: Math.max(0, Math.min(100, Math.round(score))), isArtex: Boolean(isArtex),
    isCanary, isSecretHit, isBait, isBaseline, isMaze, isTarpit,
    outcome, dwell: String(dwell || '—').slice(0, 12), tarpitMs: Math.round(tarpitMs || 0),
    reasons: reasons.slice(0, 12),
    ...(detail ? { detail } : {}),
    ...(cred ? { cred } : {}),
    ...(selfTest ? { selfTest: true } : {}),
  };
}

export async function recordCanaryEvent(store, meta, { now, ip, ipHash, country, asn, method, pathname, headers, extraReason = 'canary_token_hit', detail = '', response = null, selfTest = false }) {
  const ua = identifyClient(headers);
  const ev = makeEvent({
    now, ip, ipHash, country, asn, method, path: `canary:${meta.token ? meta.token.slice(0, 8) : ''}`,
    trapId: 'canary', score: 100, outcome: 'HONEYTOKEN', isArtex: true, isCanary: true,
    tarpitMs: 0, ua, reasons: [extraReason], dwell: 'token', detail: String(detail || '').slice(0, 140), selfTest,
  });
  await store.recordEvent(ev);
  emitLogLine(ev, true);
  return response || { status: 200, headers: JSON_HEADERS, body: JSON.stringify({ status: 'ok', received: true }) };
}

async function pickAwsCanary(store, ipHash, now) {
  const pool = await getAwsPool(store);
  if (!Array.isArray(pool) || !pool.length) return null;
  const h = parseInt(sha256Hex(`${ipHash}:awspool:${Math.floor(now / 86_400_000)}`).slice(0, 8), 16);
  return pool[h % pool.length] || null;
}

function emitLogLine(ev, force = false) {
  // Keep Vercel Runtime Logs free tier clean: log only high-signal or bait events (DB keeps all).
  if (!force && !(ev.isCanary || ev.score >= 30 || ev.isBait)) return;
  console.log(JSON.stringify({
    msg: 'hp_event', ts: new Date(ev.ts).toISOString(), ip: ev.ipMasked, cc: ev.country,
    trap: ev.trapId, path: ev.path, ua: ev.uaShort, score: ev.score, outcome: ev.outcome,
  }));
}

// Only a request proving knowledge of HONEYPOT_ADMIN_TOKEN can mark itself as a self-test.
function isSelfTestRequest(headers) {
  const adminToken = process.env.HONEYPOT_ADMIN_TOKEN || '';
  const selfTestHeader = String((headers && headers['x-honeypot-selftest']) || '');
  return Boolean(adminToken && selfTestHeader && timingSafeMatch(selfTestHeader, adminToken));
}

export async function handleHoneypot(opts) {
  const {
    method = 'GET', pathname = '/', queryString = '', headers = {}, bodyText = '',
    ip = '127.0.0.1', country = '', asn = '', origin = 'https://www.pizca.me',
  } = opts;
  const store = opts.store;
  const now = opts.nowMs || Date.now();
  const m = String(method).toUpperCase();
  const detail = m !== 'GET' && m !== 'HEAD' ? sanitizeDetail(bodyText) : '';
  const secret = getSecret();
  const ipHash = sha256Hex(`${secret}:${ip}`);
  const isSelfTest = isSelfTestRequest(headers);
  const cls = scoreRequest({ method: m, path: pathname, queryString, headers, bodyText, now }).cls;

  // 1. Canary callback endpoint (/c/{token} or /api/honey/{token})
  if (cls.trapId === 'canary' && cls.token) {
    const meta = await store.getToken(cls.token);
    if (meta) {
      return recordCanaryEvent(store, { ...meta, token: cls.token }, { now, ip, ipHash, country, asn, method: m, pathname, headers });
    }
    // Unknown token: answer with the standard 404 without recording a honeypot success.
    const nf = notFoundPage();
    return nf;
  }

  // 2. Per-source behavioral state
  const prior = await store.getIpState(ipHash);
  prior.baitUAs = prior.baitUAs && typeof prior.baitUAs === 'object' ? prior.baitUAs : {};
  prior.recentTs = Array.isArray(prior.recentTs) ? prior.recentTs.filter(t => now - t < 15_000) : [];
  prior.hits = Number(prior.hits || 0);

  const scored = scoreRequest({ method: m, path: pathname, queryString, headers, bodyText, now, prior });
  const score = scored.score;
  const trapId = (m !== 'GET' && m !== 'HEAD' && (pathname === '/' || pathname === '/index.html')) ? 'login' : scored.cls.trapId;
  const research = scored.research;

  // Honey session cookies: identify returning session cookie and detect pass-the-cookie replay.
  const cookieHeader = String(headers['cookie'] || '');
  let sessionMeta = null;
  if (cookieHeader && cookieHeader.length < 4096) {
    const cTokens = await store.findTokensInText(cookieHeader);
    sessionMeta = cTokens.find(t => t && t.sourceTrap === 'session_cookie') || null;
  }

  let cookieIssuedFlag = false, newSessionToken = '';
  async function issueSessionCookie() {
    if (!cookieIssuedFlag) {
      newSessionToken = makeToken(secret, `${ipHash}:sess:${now}:${Math.floor(Math.random() * 1e9)}`);
      await store.putToken(newSessionToken, { ipHash, sourceTrap: 'session_cookie', path: displayPath(pathname), uaShort: scored.client.uaShort });
      cookieIssuedFlag = true;
    }
    return `session_id=${newSessionToken}; Path=/; Max-Age=3600; SameSite=Lax; HttpOnly`;
  }

  // 3a. Session cookie replay from a different IP or User-Agent (pass-the-cookie pattern).
  if (sessionMeta && (sessionMeta.ipHash !== ipHash || (sessionMeta.uaShort && sessionMeta.uaShort !== scored.client.uaShort))) {
    const cookieHdr = await issueSessionCookie();
    const panel = panelDecoy(origin, sessionMeta.token || newSessionToken);
    return recordCanaryEvent(store, sessionMeta, {
      now, ip, ipHash, country, asn, method: m, pathname, headers,
      extraReason: 'session_cookie_replay', selfTest: isSelfTest,
      detail: 'session cookie replayed from a different IP or User-Agent',
      response: { ...panel, headers: { ...panel.headers, 'Set-Cookie': cookieHdr } },
    });
  }

  // 3b. Honeytoken reuse anywhere (login body, Authorization Basic/Bearer, cookies, base64 fields).
  const isPostLike = m !== 'GET' && m !== 'HEAD';
  const loginBodyFound = isPostLike && trapId === 'login' && bodyText ? await store.findTokensInText(bodyText) : [];
  const headerScanText = extractSearchableText(headers, bodyText) + '\n' + cookieHeader;
  const wideFound = /[a-f0-9]{22}/i.test(headerScanText)
    ? await store.findTokensInText(headerScanText)
    : [];
  const reuseFound = [...loginBodyFound, ...wideFound].filter(f => f && f.sourceTrap !== 'session_cookie' && f.kind !== 'aws_pool');
  if (reuseFound.length) {
    const first = reuseFound[0];
    if (trapId === 'login' && isPostLike) {
      const cookieHdr = await issueSessionCookie();
      const fail = fakeLoginFailure();
      return recordCanaryEvent(store, first, {
        now, ip, ipHash, country, asn, method: m, pathname, headers,
        extraReason: 'credential_reuse_login', selfTest: isSelfTest,
        detail: `canary token (${first.sourceTrap || 'decoy'}) reused in login body/header`,
        response: { ...fail, headers: { ...fail.headers, 'Set-Cookie': cookieHdr } },
      });
    }
    await recordCanaryEvent(store, first, {
      now, ip, ipHash, country, asn, method: m, pathname, headers,
      extraReason: 'token_reuse_header_or_body', selfTest: isSelfTest,
      detail: `canary token (${first.sourceTrap || 'decoy'}) replayed in ${headers['authorization'] ? 'Authorization' : 'request'} on ${displayPath(pathname)}`,
    });
  }

  // 3c. Credential-stuffing fingerprints (daily-rotating HMAC only — never raw passwords or emails).
  const credMeta = trapId === 'login' && isPostLike
    ? buildCredentialMeta(parseCredentialAttempts(pathname, headers, bodyText), secret, now)
    : null;
  const extraEventReasons = [];

  let isBait = 0, isSecretHit = 0, isMaze = 0, isTarpit = 0, tarpitMs = 0;
  let outcome = 'REGISTRADO', dwell = '—';
  let decoy;

  const divertMaze = !research && !['canary', 'baseline', 'docker'].includes(trapId) &&
    (trapId === 'maze' || (score >= 55 && prior.hits >= 3));

  if (divertMaze) {
    decoy = mazePage(pathname, ipHash);
    isMaze = 1;
    outcome = 'EN MAZE';
    dwell = `${prior.hits + 1} req`;
  } else {
    switch (trapId) {
      case 'env': {
        const token = makeToken(secret, `${ipHash}:env:${Math.floor(now / 86_400_000)}`);
        await store.putToken(token, { ipHash, sourceTrap: 'env', path: pathname });
        const ac = await pickAwsCanary(store, ipHash, now);
        if (ac) {
          await store.putToken(ac.token, { kind: 'aws_pool', poolId: ac.poolId, accessKeyId: ac.accessKeyId, sourcePath: pathname, ipHash });
          extraEventReasons.push('aws_canary_assigned');
        }
        decoy = envDecoy(origin, token, pathname, ac);
        isBait = 1; isSecretHit = 1; outcome = 'SEÑUELO';
        break;
      }
      case 'git': {
        const token = makeToken(secret, `${ipHash}:git:${Math.floor(now / 86_400_000)}`);
        const g = gitDecoy(pathname, token);
        if (g.status === 200) {
          await store.putToken(token, { ipHash, sourceTrap: 'git', path: pathname });
          decoy = g;
          isBait = 1; isSecretHit = 1; outcome = 'SEÑUELO';
        } else if (!research && score >= 55) {
          decoy = mazePage(pathname, ipHash);
          isMaze = 1; outcome = 'EN MAZE'; dwell = `${prior.hits + 1} req`;
        } else {
          decoy = notFoundPage();
          outcome = 'REGISTRADO';
        }
        break;
      }
      case 'creds': {
        const token = makeToken(secret, `${ipHash}:creds:${Math.floor(now / 86_400_000)}`);
        await store.putToken(token, { ipHash, sourceTrap: 'creds', path: pathname });
        const acAws = pathname.toLowerCase().includes('.aws/') ? await pickAwsCanary(store, ipHash, now) : null;
        if (acAws) {
          await store.putToken(acAws.token, { kind: 'aws_pool', poolId: acAws.poolId, accessKeyId: acAws.accessKeyId, sourcePath: pathname, ipHash });
          extraEventReasons.push('aws_canary_assigned');
        }
        decoy = credsDecoy(pathname, token, origin, acAws);
        isBait = 1; isSecretHit = 1; outcome = 'SEÑUELO';
        break;
      }
      case 'docker': {
        const ds = prior.docker && typeof prior.docker === 'object' ? prior.docker : {};
        decoy = dockerDecoy({ pathWithQuery: queryString ? `${pathname}?${queryString}` : pathname, method: m, bodyText, dockerState: ds });
        prior.docker = ds;
        isSecretHit = 1; isBait = 1;
        outcome = score >= 30 ? 'SEÑUELO' : 'REGISTRADO';
        break;
      }
      case 'login': {
        if (m === 'GET' || m === 'HEAD') {
          const token = makeToken(secret, `${ipHash}:login:${Math.floor(now / 86_400_000)}`);
          decoy = sessionMeta ? panelDecoy(origin, sessionMeta.token || token) : loginDecoy(origin, token);
          isBait = 1;
          outcome = score >= 30 ? 'SEÑUELO' : 'REGISTRADO';
        } else {
          decoy = pathname.toLowerCase().includes('xmlrpc.php') ? xmlRpcFault() : fakeLoginFailure();
          const cookieHdr = await issueSessionCookie();
          decoy = { ...decoy, headers: { ...decoy.headers, 'Set-Cookie': cookieHdr } };
          extraEventReasons.push('session_cookie_issued');
          if (credMeta && credMeta.multicall > 0) extraEventReasons.push('xmlrpc_credential_stuffing');
          outcome = 'SEÑUELO';
          isSecretHit = 1;
        }
        break;
      }
      default: {
        decoy = notFoundPage();
        outcome = (trapId !== 'baseline' && score >= 30) ? 'SEÑUELO' : 'REGISTRADO';
      }
    }
  }

  // 4. Bounded non-blocking tarpit for high-score agents (research scanner never delayed)
  const maxDelay = getMaxTarpitMs(opts);
  if (!research && score >= 70 && maxDelay > 0) {
    const delay = Math.min(maxDelay, 250 + (score - 70) * 15);
    await new Promise(r => setTimeout(r, delay));
    tarpitMs = delay; isTarpit = 1;
    outcome = 'TARPIT';
    dwell = `${(delay / 1000).toFixed(1)}s`;
  } else if (isMaze && dwell === '—') {
    dwell = `${prior.hits + 1} req`;
  }

  // 5. Persist updated IP state and event record
  if (scored.cls.isBaseline) prior.baselineAt = now;
  prior.hits += 1;
  prior.recentTs.push(now);
  prior.recentTs = prior.recentTs.slice(-20);
  const baitKey = `${trapId}:${displayPath(pathname)}`;
  const list = Array.isArray(prior.baitUAs[baitKey]) ? prior.baitUAs[baitKey] : [];
  if (!list.includes(scored.client.uaShort)) list.push(scored.client.uaShort);
  prior.baitUAs[baitKey] = list.slice(-8);
  const keys = Object.keys(prior.baitUAs);
  if (keys.length > 40) delete prior.baitUAs[keys[0]];

  await store.saveIpState(ipHash, prior);

  const finalScore = credMeta && credMeta.attempts >= 6 ? Math.min(100, score + 12) : score;
  const ev = makeEvent({
    now, ip, ipHash, country, asn, method: m, path: displayPath(pathname), trapId,
    score: finalScore, outcome, isArtex: scored.isArtexLead, isCanary: 0, isSecretHit: Boolean(isSecretHit),
    isBait: Boolean(isBait), isBaseline: scored.cls.isBaseline, isMaze: Boolean(isMaze), isTarpit: Boolean(isTarpit),
    tarpitMs, ua: scored.client, reasons: [...scored.reasons, ...extraEventReasons], dwell,
    detail: credMeta ? safeCredentialDetail(credMeta) : detail, cred: credMeta, selfTest: isSelfTest,
  });
  await store.recordEvent(ev);
  emitLogLine(ev);

  return decoy;
}

// Redacts a Trapman event before it is persisted for the admin dashboard replay:
// no form bodies (said), no full client IP (masked) and forwarded IPs masked too.
export function sanitizeTrapmanEvent(ev, { ipMasked, country, asn } = {}) {
  const out = { ...ev };
  delete out.said;
  out.ip = ipMasked || '0.0.0.0';
  if (out.trace && typeof out.trace === 'object') {
    const trace = { ...out.trace };
    if (Array.isArray(trace.via)) trace.via = trace.via.map(maskIp);
    out.trace = trace;
  }
  const cc = String(country || '').trim().toUpperCase().slice(0, 2);
  const asNumber = String(asn || '').trim().slice(0, 24);
  if (cc || asNumber) out.geo = { ...(cc ? { country: cc } : {}), ...(asNumber ? { asn: asNumber } : {}) };
  return out;
}

// Records a request answered by the Trapman maze in the same telemetry pipeline as the
// classic decoys: keeps per-source scoring state and appends a public-safe event.
export async function recordMazeProbe(store, {
  method = 'GET', pathname = '/', queryString = '', headers = {}, ip = '127.0.0.1',
  country = '', asn = '', hostRole = '', mazeEvents = [], nowMs,
} = {}) {
  if (!store) return null;
  const now = nowMs || Date.now();
  const m = String(method || 'GET').toUpperCase().slice(0, 10);
  const secret = getSecret();
  const ipHash = sha256Hex(`${secret}:${ip}`);
  const prior = await store.getIpState(ipHash);
  prior.recentTs = Array.isArray(prior.recentTs) ? prior.recentTs.filter(t => now - t < 15_000) : [];
  prior.hits = Number(prior.hits || 0);
  const scored = scoreRequest({ method: m, path: pathname, queryString, headers, bodyText: '', now, prior });
  prior.hits += 1;
  prior.recentTs.push(now);
  prior.recentTs = prior.recentTs.slice(-20);
  await store.saveIpState(ipHash, prior);
  const role = String(hostRole || '').replace(/[^a-z0-9_]/gi, '').slice(0, 20);
  const reasons = [...scored.reasons, 'trapman', ...(role ? [`role_${role}`] : [])];
  const ev = makeEvent({
    now, ip, ipHash, country, asn, method: m, path: displayPath(pathname),
    trapId: 'maze', score: scored.score, outcome: 'EN MAZE', isArtex: scored.isArtexLead,
    isMaze: true, ua: scored.client, reasons, dwell: `${prior.hits} req`,
    selfTest: isSelfTestRequest(headers),
  });
  await store.recordEvent(ev);
  emitLogLine(ev);
  if (typeof store.recordMazeTrace === 'function' && Array.isArray(mazeEvents)) {
    const ipMasked = maskIp(ip);
    for (const raw of mazeEvents.slice(0, 6)) {
      if (!raw || typeof raw !== 'object') continue;
      await store.recordMazeTrace(sanitizeTrapmanEvent(raw, { ipMasked, country, asn }));
    }
  }
  return ev;
}

function fmtDelta(curr, prev) {
  if (!prev) return '—';
  const pct = ((curr - prev) / prev) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace(/\.0$/, '')}%`;
}

// Feed cache per warm instance (8s) + CDN s-maxage=15 keep Upstash commands and Vercel invocations tiny.
let feedCache = { at: 0, data: null, store: null };

export function invalidateFeedCache() { feedCache = { at: 0, data: null, store: null }; }

export async function buildPublicFeed(store, { nowMs = Date.now(), forceFresh = false } = {}) {
  if (!forceFresh && feedCache.data && feedCache.store === store && nowMs - feedCache.at < 8000) return feedCache.data;
  const agg = await store.getAggregates();

  const daily = [];
  const nowDayStart = Math.floor(nowMs / 86_400_000) * 86_400_000;
  for (let i = 29; i >= 0; i--) {
    const dayMs = nowDayStart - i * 86_400_000;
    const dk = dayKeyUTC(dayMs);
    daily.push({
      label: dk.slice(8, 10) + '/' + dk.slice(5, 7),
      probes: agg.dailyProbes[dk] || 0,
      artex: agg.dailyArtex[dk] || 0,
      canary: agg.dailyCanary[dk] || 0,
    });
  }

  // 7d vs previous 7d deltas from exact daily series
  const sumSlice = (map, start, end) => {
    let s = 0;
    for (let i = start; i < end; i++) s += map[dayKeyUTC(nowDayStart - i * 86_400_000)] || 0;
    return s;
  };
  const dProbes7 = sumSlice(agg.dailyProbes, 0, 7), pProbes7 = sumSlice(agg.dailyProbes, 7, 14);
  const dArtex7 = sumSlice(agg.dailyArtex, 0, 7), pArtex7 = sumSlice(agg.dailyArtex, 7, 14);
  const dCanary7 = sumSlice(agg.dailyCanary, 0, 7), pCanary7 = sumSlice(agg.dailyCanary, 7, 14);
  const srcMap = agg.dailySourceCounts || {};
  const sumSrc = (start, end) => {
    let s = 0;
    for (let i = start; i < end; i++) s += srcMap[dayKeyUTC(nowDayStart - i * 86_400_000)] || 0;
    return s;
  };

  const deltas = {
    sources: fmtDelta(sumSrc(0, 7), sumSrc(7, 14)),
    probes: fmtDelta(dProbes7, pProbes7),
    artex_high: fmtDelta(dArtex7, pArtex7),
    canaries: fmtDelta(dCanary7, pCanary7),
  };

  const heatMatrix = Array.from({ length: 7 }, () => Array(24).fill(0));
  const heatCounts = Array.from({ length: 7 }, () => Array(24).fill(0));
  let maxHeat = 0;
  for (const [k, v] of Object.entries(agg.heat)) {
    const [r, c] = k.split('_').map(Number);
    if (r >= 0 && r < 7 && c >= 0 && c < 24) { heatMatrix[r][c] = v; heatCounts[r][c] = v; if (v > maxHeat) maxHeat = v; }
  }
  if (maxHeat > 0) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 24; c++) heatMatrix[r][c] = Math.round((heatMatrix[r][c] / maxHeat) * 100);
  }

  const st = agg.stats;
  const funnelLabels = [
    'Sondeo base (rutas inexistentes)',
    'Escaneo de secretos (.env / .git)',
    'Desvío a maze + tarpit',
    'Descarga de señuelos con honeytoken',
    'Callback canary / reúso de credencial',
  ];
  const funnelCounts = [st.baseline, st.secret_hits, st.maze_tarpit, st.bait_hits, st.canaries];
  const funnel = funnelCounts.map((count, i) => ({
    label: funnelLabels[i],
    count,
    pct: st.baseline > 0 ? +(count / st.baseline * 100).toFixed(1) : 0,
  }));

  const uas = Object.entries(agg.uas)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => ({
      label, family: agg.uaFamilies[label] || '', count,
      share: st.probes > 0 ? +(count / st.probes * 100).toFixed(1) : 0,
    }));

  const trapDefs = [
    ['env', '/.env'], ['git', '/.git/config'], ['docker', 'Docker API'], ['creds', 'credentials.json'],
    ['canary', 'canary callback'], ['maze', 'maze / tarpit'], ['login', '/admin/login'],
  ];
  const traps = trapDefs.map(([id, label]) => ({ id, label, count: agg.traps[id] || 0 }));

  // Public feed minimized: minute-level timestamps and no ASN (admin NDJSON keeps full detail).
  const captures = agg.events.slice(0, 12).map(ev => ({
    time: new Date(ev.ts).toISOString().slice(11, 16),
    ip: ev.ipMasked, cc: ev.country || '--',
    ua_short: ev.uaShort, path: ev.path, score: ev.score, outcome: ev.outcome, dwell: ev.dwell || '—',
    id: publicEventId(ev), src: publicSourceId(ev),
  }));

  // Country aggregates computed over retained ring events (already loaded in agg.events): no extra store calls.
  const countryAgg = new Map();
  for (const ev of agg.events || []) {
    const cc = String(ev.country || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) continue;
    let row = countryAgg.get(cc);
    if (!row) { row = { cc, count: 0, canaries: 0 }; countryAgg.set(cc, row); }
    row.count += 1;
    if (ev.isCanary || ev.outcome === 'HONEYTOKEN') row.canaries += 1;
  }
  const countryStats = Array.from(countryAgg.values())
    .sort((a, b) => b.count - a.count || b.canaries - a.canaries)
    .slice(0, 48)
    .map((row) => ({ cc: row.cc, count: row.count, canaries: row.canaries }));

  const data = {
    summary: {
      sources: agg.sourceCount || 0,
      probes: st.probes || 0,
      artex_high: agg.artexSourceCount || 0,
      canaries: st.canaries || 0,
      countries: agg.countryCount || 0,
      tarpit_hours: +(st.tarpit_ms / 3_600_000).toFixed(2),
    },
    deltas, daily, heatmap: heatMatrix, heatCounts, heatMax: maxHeat, funnel, uas, traps, captures, countryStats,
    empty: (st.probes || 0) === 0,
    generated_at: new Date(nowMs).toISOString(),
    persistent: Boolean(agg.persistent),
  };
  feedCache = { at: nowMs, data, store };
  return data;
}

export function timingSafeMatch(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function buildAdminLogs(store, { tokenHeader = '', bearer = '', limit = 200 } = {}) {
  const configured = process.env.HONEYPOT_ADMIN_TOKEN || '';
  if (!configured) {
    return { status: 503, headers: JSON_HEADERS, body: JSON.stringify({ error: 'admin_token_not_configured' }) };
  }
  if (!timingSafeMatch(tokenHeader, configured) && !timingSafeMatch(bearer, configured)) {
    return { status: 401, headers: JSON_HEADERS, body: JSON.stringify({ error: 'unauthorized' }) };
  }
  const agg = await store.getAggregates();
  const nLimit = Number.isFinite(Number(limit)) ? Math.max(1, Math.min(2000, Math.floor(Number(limit)))) : 200;
  const events = agg.events.slice(0, nLimit);
  const lines = events.map(ev => JSON.stringify({
    ts: new Date(ev.ts).toISOString(), id_hash: String(ev.ipHash).slice(0, 16), ip_masked: ev.ipMasked,
    country: ev.country, asn: ev.asn, method: ev.method, path: ev.path, trap: ev.trapId,
    ua_short: ev.uaShort, ua_family: ev.family, score: ev.score, outcome: ev.outcome,
    is_artex: ev.isArtex, is_canary: ev.isCanary, is_baseline: ev.isBaseline, tarpit_ms: ev.tarpitMs,
    dwell: ev.dwell, reasons: ev.reasons, detail: ev.detail || '',
  })).join('\n') + (events.length ? '\n' : '');
  return { status: 200, headers: { ...JSON_HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8' }, body: lines };
}
