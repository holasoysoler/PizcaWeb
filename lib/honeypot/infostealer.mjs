// Pure helpers for infostealer-ecosystem telemetry: credential stuffing patterns,
// honeytoken reuse extraction (bodies, headers, Basic auth and base64 password fields)
// and HMAC-daily password/account fingerprints (never store plaintext passwords or emails).
// Salt rotates every UTC day so HMAC links are only correlatable within the same day.

import crypto from 'node:crypto';

const MAX_ATTEMPTS_STORED = 12;

export function dayKeyUTC(ts) {
  return new Date(ts).toISOString().slice(0, 10);
}

export function dailyHmacHex(secret, kind, value, nowMs) {
  return crypto
    .createHmac('sha256', `${String(secret || 'local')} | ${kind} | ${dayKeyUTC(nowMs)}`)
    .update(String(value || ''))
    .digest('hex')
    .slice(0, 14);
}

function cleanStr(v, max = 120) {
  return String(v ?? '').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function isFieldKey(k, candidates) {
  return candidates.has(String(k || '').toLowerCase());
}

function pushAttempt(list, user, pass, capTotal) {
  if (!user && !pass) return false;
  const u = cleanStr(user, 140);
  const p = cleanStr(pass, 160);
  if (!u && !p) return false;
  if (list.length < capTotal) list.push({ user: u, pass: p });
  return true;
}

function parseXmlCredentials(text) {
  // WordPress / generic XML-RPC <member><name>username</name><value><string>…</string>
  const methodCalls = [...text.matchAll(/<methodCall\b[^>]*>([\s\S]*?)<\/methodCall>/gi)].map(m => m[1]);
  const isMulticall = /system\.multicall/i.test(text) || methodCalls.length > 1;
  const blocks = methodCalls.length ? methodCalls : [text];
  const attempts = [];
  let foundTotal = 0;

  for (const block of blocks) {
    const members = [...block.matchAll(/<member\b[^>]*>([\s\S]*?)<\/member>/gi)].map(m => m[1]);
    if (members.length) {
      let u = '', p = '';
      for (const mem of members) {
        const nameM = mem.match(/<name\b[^>]*>([^<]*)<\/name>/i);
        const valM = mem.match(/<value\b[^>]*>(?:<string\b[^>]*>|<name\b[^>]*>)?\s*([^<]*)/i) || mem.match(/<string\b[^>]*>([\s\S]*?)<\/string>/i);
        const k = (nameM ? nameM[1] : '').trim().toLowerCase();
        const v = valM ? cleanStr(valM[1], 160) : '';
        if (['username', 'user', 'email', 'log', 'login'].includes(k)) u = v;
        else if (['password', 'pass', 'pwd', 'passwd'].includes(k)) p = v;
      }
      if (u || p) {
        foundTotal++;
        if (attempts.length < MAX_ATTEMPTS_STORED) attempts.push({ user: u, pass: p });
      }
      continue;
    }
    // Positional string params inside methodCall (e.g. wp.getUsersBlogs(username, password))
    const strings = [...block.matchAll(/<string\b[^>]*>([\s\S]*?)<\/string>/gi)].map(m => cleanStr(m[1], 160));
    if (strings.length >= 2) {
      foundTotal++;
      if (attempts.length < MAX_ATTEMPTS_STORED) attempts.push({ user: strings[0], pass: strings[1] });
    }
  }
  return { attempts, totalAttempts: foundTotal, multicall: isMulticall ? foundTotal : 0 };
}

// Parses login bodies (JSON, form-urlencoded, multipart, XML-RPC) without executing anything.
// Returns { attempts: up to 12 {user, pass} transient strings, totalAttempts, multicall }.
export function parseCredentialAttempts(pathname = '/', headers = {}, bodyText = '') {
  const body = String(bodyText || '').slice(0, 16384);
  if (!body.trim()) return { attempts: [], totalAttempts: 0, multicall: 0 };
  const ctype = String(headers['content-type'] || headers['content-type'.toLowerCase()] || '').toLowerCase();

  if (ctype.includes('xml') || pathname.toLowerCase().includes('xmlrpc') || body.trim().startsWith('<')) {
    return parseXmlCredentials(body);
  }

  const attempts = [];
  let foundTotal = 0;
  const U_KEYS = new Set(['username', 'user', 'email', 'log', 'login', 'account']);
  const P_KEYS = new Set(['password', 'pass', 'pwd', 'passwd']);

  if (ctype.includes('json') || body.trim().startsWith('{')) {
    try {
      const obj = JSON.parse(body);
      const rec = (o) => {
        if (!o || typeof o !== 'object' || Array.isArray(o)) return;
        let u = '', p = '';
        for (const [k, v] of Object.entries(o)) {
          if (typeof v === 'string') {
            if (isFieldKey(k, U_KEYS)) u = v;
            else if (isFieldKey(k, P_KEYS)) p = v;
          } else if (typeof v === 'object' && v !== null && ['auth', 'credentials', 'user', 'login'].includes(k.toLowerCase())) {
            rec(v);
          }
        }
        if (pushAttempt(attempts, u, p, MAX_ATTEMPTS_STORED)) foundTotal++;
      };
      rec(obj);
    } catch { /* fall through to form parse */ }
    if (foundTotal > 0) return { attempts, totalAttempts: foundTotal, multicall: 0 };
  }

  if (ctype.includes('multipart/form-data')) {
    const fields = new Map();
    for (const m of body.matchAll(/name="([^"]+)"\s*\r?\n\r?\n([\s\S]*?)(?:\r?\n--|\s*$)/g)) {
      fields.set(m[1].toLowerCase(), cleanStr(m[2], 160));
    }
    const u = [...U_KEYS].map(k => fields.get(k)).find(Boolean) || '';
    const p = [...P_KEYS].map(k => fields.get(k)).find(Boolean) || '';
    if (pushAttempt(attempts, u, p, MAX_ATTEMPTS_STORED)) foundTotal++;
    return { attempts, totalAttempts: foundTotal, multicall: 0 };
  }

  try {
    const params = new URLSearchParams(body);
    const map = new Map();
    for (const [k, v] of params.entries()) {
      const lk = k.toLowerCase();
      if (!map.has(lk)) map.set(lk, v);
    }
    // Group numbered array params like users[0][login] if present, else top-level fields.
    const u = [...U_KEYS].map(k => map.get(k)).find(v => v !== undefined) || '';
    const p = [...P_KEYS].map(k => map.get(k)).find(v => v !== undefined) || '';
    if (pushAttempt(attempts, u, p, MAX_ATTEMPTS_STORED)) foundTotal++;

    // Also support arrays like user[]=a&user[]=b&pass[]=x&pass[]=y (credential stuffing batch forms).
    const users = [], passes = [];
    for (const [k, v] of params.entries()) {
      const bare = k.replace(/\[\]$/, '').toLowerCase();
      if (U_KEYS.has(bare) && k.endsWith('[]')) users.push(v);
      if (P_KEYS.has(bare) && k.endsWith('[]')) passes.push(v);
    }
    if (users.length > 1) {
      foundTotal = Math.min(500, users.length);
      attempts.length = 0;
      for (let i = 0; i < users.length && attempts.length < MAX_ATTEMPTS_STORED; i++) {
        attempts.push({ user: cleanStr(users[i], 140), pass: cleanStr(passes[i] || '', 160) });
      }
    }
  } catch { /* ignore malformed */ }

  return { attempts, totalAttempts: foundTotal, multicall: 0 };
}

// Converts transient plaintext attempts into salted daily HMAC fingerprints only.
export function buildCredentialMeta(parsed, secret, nowMs) {
  if (!parsed || !parsed.totalAttempts) return null;
  const userFps = new Set(), passFps = new Set(), domains = new Set();
  for (const a of parsed.attempts || []) {
    if (a.user) userFps.add(dailyHmacHex(secret, 'u', a.user.toLowerCase(), nowMs));
    if (a.pass) passFps.add(dailyHmacHex(secret, 'p', a.pass, nowMs));
    const at = a.user.lastIndexOf('@');
    if (at > 0 && at < a.user.length - 1) {
      const d = a.user.slice(at + 1).toLowerCase().replace(/[^a-z0-9.-]/g, '');
      if (d.includes('.') && d.length <= 60) domains.add(d);
    }
  }
  return {
    attempts: Math.min(500, parsed.totalAttempts),
    multicall: Math.min(500, parsed.multicall || 0),
    userFps: [...userFps].slice(0, 8),
    passFps: [...passFps].slice(0, 8),
    domains: [...domains].slice(0, 6),
  };
}

// Expands text + Authorization header (Basic decoded) + base64 password/auth blobs so
// honeytoken reuse is also detected when credentials are transported base64-encoded.
export function extractSearchableText(headers = {}, bodyText = '') {
  const parts = [];
  const auth = String(headers['authorization'] || headers['Authorization'] || '');
  if (auth) {
    parts.push(auth);
    const m = auth.match(/^Basic\s+([A-Za-z0-9+/=]{8,512})/i);
    if (m) {
      try { parts.push(Buffer.from(m[1], 'base64').toString('utf8')); } catch { /* ignore */ }
    }
  }
  const body = String(bodyText || '').slice(0, 16384);
  if (body) {
    parts.push(body);
    for (const re of [/<Pass\b[^>]*>([A-Za-z0-9+/=]{8,512})<\/Pass>/gi, /"auth"\s*:\s*"([A-Za-z0-9+/=]{8,512})"/g]) {
      for (const m of body.matchAll(re)) {
        try { parts.push(Buffer.from(m[1], 'base64').toString('utf8')); } catch { /* ignore */ }
      }
    }
  }
  return parts.join('\n');
}

export function safeCredentialDetail(cred) {
  if (!cred) return '';
  const doms = (cred.domains || []).slice(0, 3).join(',') || '-';
  return `login_attempts=${cred.attempts} users_hashed=${(cred.userFps || []).length} domains=${doms} xmlrpc_multicall=${cred.multicall} (no raw creds stored)`;
}

// Pure CTI summary over filtered window events (no plaintext credentials exist on events).
export function buildInfostealerSummary(events = [], lang = 'es') {
  const list = Array.isArray(events) ? events : [];
  const domainCounts = new Map();
  const userFpsAll = new Set();
  const userByIp = new Map();
  const usersByPass = new Map();
  const pairSources = new Map(); // `${userFp}:${passFp}` -> { users Set of ipHash, domain, passFp, userFp }
  let loginAttempts = 0, loginEvents = 0, xmlrpcMulticallRequests = 0, xmlrpcPackedCredentials = 0;
  let cookieIssued = 0, cookieReplays = 0, awsAssigned = 0, awsHits = 0, tokenReuseHits = 0, headerBodyReuseHits = 0;

  const REASON_LABEL = {
    credential_reuse_login: 'credential_reuse',
    token_reuse_header_or_body: 'token_reuse_transport',
    session_cookie_replay: 'cookie_replay',
    aws_canary_key_used: 'aws_canary',
  };

  const signals = [];

  for (const ev of list) {
    const reasons = Array.isArray(ev.reasons) ? ev.reasons : [];
    const src = String(ev.ipHash || '');

    if (reasons.includes('session_cookie_issued')) cookieIssued++;
    if (reasons.includes('session_cookie_replay')) cookieReplays++;
    if (reasons.includes('aws_canary_assigned')) awsAssigned++;
    if (reasons.includes('aws_canary_key_used')) awsHits++;
    if (reasons.includes('credential_reuse_login')) tokenReuseHits++;
    if (reasons.includes('token_reuse_header_or_body')) headerBodyReuseHits++;

    const cred = ev.cred && typeof ev.cred === 'object' ? ev.cred : null;
    if (cred) {
      loginEvents++;
      loginAttempts += Number(cred.attempts || 0);
      if (Number(cred.multicall) > 0) {
        xmlrpcMulticallRequests++;
        xmlrpcPackedCredentials += Number(cred.multicall || 0);
      }
      const uFps = Array.isArray(cred.userFps) ? cred.userFps : [];
      const pFps = Array.isArray(cred.passFps) ? cred.passFps : [];
      for (const u of uFps) {
        userFpsAll.add(u);
        if (!userByIp.has(src)) userByIp.set(src, new Set());
        userByIp.get(src).add(u);
      }
      for (const d of cred.domains || []) domainCounts.set(d, (domainCounts.get(d) || 0) + 1);
      for (const p of pFps) {
        if (!usersByPass.has(p)) usersByPass.set(p, new Set());
        for (const u of uFps) usersByPass.get(p).add(u);
      }
      for (const u of uFps) {
        for (const p of pFps) {
          const key = `${u}:${p}`;
          if (!pairSources.has(key)) pairSources.set(key, { userFp: u, passFp: p, sources: new Set(), domain: (cred.domains || [])[0] || '' });
          if (src) pairSources.get(key).sources.add(src);
        }
      }
    }

    const matchedReason = Object.keys(REASON_LABEL).find(r => reasons.includes(r));
    if (matchedReason) {
      signals.push({
        ts: Number(ev.ts),
        time: new Date(Number(ev.ts)).toISOString(),
        ipMasked: String(ev.ipMasked || ''),
        country: String(ev.country || ''),
        kind: REASON_LABEL[matchedReason],
        domain: cred && cred.domains && cred.domains[0] ? String(cred.domains[0]) : '',
      });
    } else if (cred && Number(cred.attempts) >= 6) {
      signals.push({
        ts: Number(ev.ts),
        time: new Date(Number(ev.ts)).toISOString(),
        ipMasked: String(ev.ipMasked || ''),
        country: String(ev.country || ''),
        kind: 'credential_stuffing',
        domain: cred.domains && cred.domains[0] ? String(cred.domains[0]) : '',
      });
    }
  }

  let stuffingSourceCount = 0;
  for (const s of userByIp.values()) if (s.size >= 4) stuffingSourceCount++;

  let sprayingPasswordCount = 0;
  for (const uSet of usersByPass.values()) if (uSet.size >= 3) sprayingPasswordCount++;

  const topReplayPairs = [...pairSources.values()]
    .filter(p => p.sources.size >= 2)
    .sort((a, b) => b.sources.size - a.sources.size)
    .slice(0, 8)
    .map(p => ({
      userHint: `u:${p.userFp.slice(0, 6)}`,
      domain: p.domain || '',
      passFp: p.passFp.slice(0, 10),
      sources: p.sources.size,
    }));
  const crossIpCredentialReplayCount = [...pairSources.values()].filter(p => p.sources.size >= 2).length;

  const topDomains = [...domainCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([domain, count]) => ({ domain, count }));

  signals.sort((a, b) => b.ts - a.ts);
  const recentSignals = signals.slice(0, 12).map(({ ts, ...rest }) => rest);

  return {
    loginAttempts,
    loginEvents,
    uniqueAccountFps: userFpsAll.size,
    stuffingSourceCount,
    sprayingPasswordCount,
    crossIpCredentialReplayCount,
    xmlrpcMulticallRequests,
    xmlrpcPackedCredentials,
    cookieIssued,
    cookieReplays,
    awsAssigned,
    awsHits,
    tokenReuseHits,
    headerBodyReuseHits,
    topDomains,
    topReplayPairs,
    recentSignals,
  };
}
