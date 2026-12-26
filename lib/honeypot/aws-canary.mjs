// Pure-ish webhook processing for Canarytokens AWS alerts (POST /api/canary-aws).
// Security model:
//  - Only acts on `token` values belonging to our committed AWS_CANARY_POOL that have ALSO been
//    assigned to a visitor via store.putToken (kind === 'aws_pool').
//  - Validation probes sent by Canarytokens when registering a webhook carry a dummy token and
//    return HTTP 200 quickly without recording any event (required by validate_webhook).
//  - Never logs manage_url, auth tokens or raw webhook bodies.

import { createHash } from 'node:crypto';
import { getAwsPool } from './aws-canary-pool.mjs';

const recentDedup = new Map();

export function resetAwsCanaryDedup() { recentDedup.clear(); }

function hmacOrHashSecret(ip) {
  const secret = process.env.HONEYPOT_SECRET || 'pizca-me-local-honeypot-salt';
  return createHash('sha256').update(`${secret}:${ip}`).digest('hex');
}

function extractServiceSummary(body) {
  const bits = [];
  const ad = body && typeof body.additional_data === 'object' && body.additional_data !== null ? body.additional_data : null;
  const logData = ad && typeof ad.aws_key_log_data === 'object' && ad.aws_key_log_data !== null ? ad.aws_key_log_data : null;
  if (logData) {
    for (const key of ['service_used', 'event_name', 'eventSource', 'eventName']) {
      const v = logData[key];
      const val = Array.isArray(v) ? v[0] : v;
      if (val && /^[A-Za-z0-9:._-]{2,40}$/.test(String(val))) {
        bits.push(String(val).slice(0, 40));
        if (bits.length >= 2) break;
      }
    }
  }
  if (!bits.length && body && typeof body.service_used === 'string' && /^[A-Za-z0-9:._-]{2,40}$/.test(body.service_used)) {
    bits.push(body.service_used.slice(0, 40));
  }
  return bits.length ? bits.join(' ') : 'aws key validation/use';
}

export async function handleAwsCanaryWebhook(store, rawBody, opts = {}) {
  const pool = Array.isArray(opts.pool) ? opts.pool : await getAwsPool(store);
  const dedup = opts.dedup || recentDedup;
  const knownPoolTokens = new Set(pool.map(p => String(p.token || '')));
  const ipHashSaltFn = opts.ipHashFn || hmacOrHashSecret;

  let body = rawBody;
  if (typeof rawBody === 'string') {
    try { body = JSON.parse(rawBody); } catch { return { recorded: false, reason: 'invalid_json' }; }
  }
  if (!body || typeof body !== 'object') return { recorded: false, reason: 'invalid_body' };

  const token = typeof body.token === 'string' ? body.token : '';
  // Fast 200 OK for Canarytokens' webhook validation test or unrelated tokens.
  if (!token || token.length > 80 || !/^[a-zA-Z0-9_-]+$/.test(token) || !knownPoolTokens.has(token)) {
    return { recorded: false, reason: 'unknown_or_probe_token' };
  }

  const meta = await store.getToken(token);
  if (!meta || meta.kind !== 'aws_pool') {
    return { recorded: false, reason: 'token_not_assigned' };
  }

  const timeRaw = String(body.time || body.exposed_time || '').slice(0, 40);
  const dedupKey = `${token}:${timeRaw}`;
  if (dedup.has(dedupKey)) return { recorded: false, reason: 'duplicate' };
  if (dedup.size >= 4000) dedup.delete(dedup.keys().next().value);
  dedup.set(dedupKey, true);

  let now = Date.now();
  if (timeRaw) {
    const parsed = Date.parse(timeRaw.includes('(UTC)') ? timeRaw.replace(/\s*\(UTC\)\s*$/, ' UTC').replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T').replace(' UTC', 'Z') : timeRaw);
    if (Number.isFinite(parsed)) now = parsed;
  }

  const srcIp = typeof body.src_ip === 'string' && /^[0-9a-fA-F:.]{3,45}$/.test(body.src_ip.trim()) ? body.src_ip.trim() : '0.0.0.0';
  const isExposureOnly = !body.src_ip || typeof body.exposed_time === 'string';
  const detail = (isExposureOnly ? 'AWS canary exposure alert; ' : 'AWS canary alert; ') + extractServiceSummary(body) +
    (meta.sourcePath ? ` leak_source=${String(meta.sourcePath).slice(0, 40)}` : '');

  if (opts.record) {
    await opts.record({ now, ip: srcIp, ipHash: ipHashSaltFn(srcIp), meta, detail });
  }
  return { recorded: true, now, srcIp, detail, meta };
}
