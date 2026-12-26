import { handleAwsCanaryWebhook } from '../lib/honeypot/aws-canary.mjs';
import { recordCanaryEvent } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') return JSON.stringify(req.body);
    if (typeof req.body === 'string') return req.body;
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 65_536) break;
  }
  return raw;
}

export default async function handler(req, res) {
  if ((req.method || 'GET') !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }

  try {
    const store = getStore();
    const raw = await readJsonBody(req);
    const result = await handleAwsCanaryWebhook(store, raw, {
      record: async ({ now, ip, ipHash, meta, detail }) => {
        await recordCanaryEvent(store, meta, {
          now, ip, ipHash, country: '', asn: '', method: 'AWS', pathname: '/api/canary-aws',
          headers: { 'user-agent': 'canarytokens-aws-canary' },
          extraReason: 'aws_canary_key_used', detail: String(detail || '').slice(0, 140),
        });
      },
    });
    sendJson(res, 200, { ok: true, recorded: Boolean(result && result.recorded) });
  } catch {
    sendJson(res, 200, { ok: true, recorded: false });
  }
}
