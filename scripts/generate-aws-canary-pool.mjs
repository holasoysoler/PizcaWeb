#!/usr/bin/env node
// Generates a pool of AWS Canarytokens via canarytokens.org (free service, no card).
// Prerequisite: /api/canary-aws must already be reachable in production because
// canarytokens.org sends a POST validation probe to webhook_url before issuing keys.
//
// Usage: npm run canary:aws-pool -- [--count 8] [--webhook https://www.pizca.me/api/canary-aws]
// Writes public decoy keys to lib/honeypot/aws-canary-pool.mjs and keeps manage auth_tokens
// ONLY in a local chmod-600 file outside the repo (~/.config/pizca-canary-aws-manage.json).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const argVal = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const count = Math.max(1, Math.min(20, Number(argVal('--count', '8')) || 8));
const webhookUrl = argVal('--webhook', process.env.CANARY_WEBHOOK_URL || 'https://www.pizca.me/api/canary-aws');
const apiUrl = process.env.CANARY_GENERATE_URL || 'https://canarytokens.org/d3aece8093b71007b5ccfedad91ebb11/generate';

const pool = [];
const manageRecords = [];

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
  try { data = JSON.parse(text); } catch { /* non-json */ }

  if (!res.ok || !data.token || !data.aws_access_key_id || !data.aws_secret_access_key) {
    console.error(`Failed at item ${i + 1} (HTTP ${res.status}): ${data.error_message || text.slice(0, 200)}`);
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

if (!pool.length) {
  console.error('No tokens generated; existing pool file left untouched.');
  process.exit(1);
}

const outFile = path.resolve('lib/honeypot/aws-canary-pool.mjs');
const body = `// Pool of AWS Canarytokens (decoy IAM access keys owned by canarytokens.org, NOT real user keys).
// Regenerated with npm run canary:aws-pool. Public by design: their only purpose is to
// trigger alerts when someone validates them. Never commit auth_token values here.
export const AWS_CANARY_POOL = ${JSON.stringify(pool, null, 2)};
`;
fs.writeFileSync(outFile, body, 'utf8');

const managePath = path.join(os.homedir(), '.config', 'pizca-canary-aws-manage.json');
fs.mkdirSync(path.dirname(managePath), { recursive: true });
fs.writeFileSync(managePath, JSON.stringify({ webhookUrl, createdAt: new Date().toISOString(), records: manageRecords }, null, 2), { mode: 0o600 });
fs.chmodSync(managePath, 0o600);

console.log(`Saved ${pool.length} tokens to ${outFile} (manage tokens saved locally at ${managePath}, chmod 600).`);
if (pool.length < count) process.exitCode = 2;
