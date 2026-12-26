#!/usr/bin/env node
// Generates AWS Canarytokens via canarytokens.org (free, no card) and stores the pool in
// Upstash via the admin endpoint /api/canary-pool — AWS keys are NEVER written into git.
//
// Modes:
//  - Generate new keys and upload:  npm run canary:aws-pool -- [--count 8] [--target https://www.pizca.me]
//  - Upload previously generated pool JSON from a local file:  ... --upload /path/to/pool.json
//
// Admin token is read from env HONEYPOT_ADMIN_TOKEN or ~/.config/pizca-honeypot.env.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const argVal = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

function getAdminToken() {
  if (process.env.HONEYPOT_ADMIN_TOKEN) return process.env.HONEYPOT_ADMIN_TOKEN.trim();
  try {
    const txt = fs.readFileSync(path.join(os.homedir(), '.config', 'pizca-honeypot.env'), 'utf8');
    const line = txt.split('\n').find(l => l.startsWith('HONEYPOT_ADMIN_TOKEN='));
    if (line) return line.slice('HONEYPOT_ADMIN_TOKEN='.length).trim();
  } catch { /* fall through */ }
  throw new Error('HONEYPOT_ADMIN_TOKEN not found in env or ~/.config/pizca-honeypot.env');
}

const target = argVal('--target', process.env.TARGET_URL || 'https://www.pizca.me').replace(/\/+$/, '');
const webhookUrl = argVal('--webhook', `${target}/api/canary-aws`);
const uploadFile = argVal('--upload', '');
const apiUrl = process.env.CANARY_GENERATE_URL || 'https://canarytokens.org/d3aece8093b71007b5ccfedad91ebb11/generate';

let pool = [];
const manageRecords = [];

if (uploadFile) {
  pool = JSON.parse(fs.readFileSync(uploadFile, 'utf8'));
  console.log(`Uploading ${pool.length} existing keys from ${uploadFile} to ${target}/api/canary-pool`);
} else {
  const count = Math.max(1, Math.min(20, Number(argVal('--count', '8')) || 8));
  console.log(`Generating ${count} AWS canary tokens with webhook ${webhookUrl}…`);
  for (let i = 0; i < count; i++) {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token_type: 'aws_keys',
        memo: `pizca.me honeypot AWS decoy pool #${i + 1}`,
        webhook_url: webhookUrl,
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { /* ignore */ }
    if (!res.ok || !data.token || !data.aws_access_key_id || !data.aws_secret_access_key) {
      console.error(`Generation failed at item ${i + 1} (HTTP ${res.status}): ${data.error_message || text.slice(0, 200)}`);
      break;
    }
    pool.push({
      poolId: `awspool-${i + 1}`,
      token: data.token,
      accessKeyId: data.aws_access_key_id,
      secretAccessKey: data.aws_secret_access_key,
    });
    manageRecords.push({ poolId: `awspool-${i + 1}`, token: data.token, auth_token: data.auth_token || '', manage_url: data.token_url || '' });
    console.log(`  [${i + 1}/${count}] issued ${data.aws_access_key_id}`);
    await new Promise(r => setTimeout(r, 600));
  }
}

if (!pool.length) {
  console.error('No pool keys available to upload.');
  process.exit(1);
}

const adminToken = getAdminToken();
const putRes = await fetch(`${target}/api/canary-pool`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
  body: JSON.stringify({ pool }),
  signal: AbortSignal.timeout(20_000),
});
const putBody = await putRes.json().catch(() => ({}));
if (!putRes.ok || !putBody.ok) {
  console.error(`Upload failed (HTTP ${putRes.status}): ${JSON.stringify(putBody)}`);
  process.exit(1);
}
console.log(`Stored pool of ${putBody.count} keys in Upstash via ${target}/api/canary-pool.`);

if (manageRecords.length) {
  const managePath = path.join(os.homedir(), '.config', 'pizca-canary-aws-manage.json');
  fs.mkdirSync(path.dirname(managePath), { recursive: true });
  fs.writeFileSync(managePath, JSON.stringify({ webhookUrl, updatedAt: new Date().toISOString(), records: manageRecords }, null, 2), { mode: 0o600 });
  fs.chmodSync(managePath, 0o600);
  console.log(`Management tokens saved locally only at ${managePath} (chmod 600).`);
}
