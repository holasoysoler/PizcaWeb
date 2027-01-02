// Deterministic multi-hop clue corpus generated from Trapman's own world.
// Every host and token emitted here is accepted by world.resolve() / world.checkCred(),
// so autonomous agents can follow the trail for many hops without dead ends.

import { getTrapmanEngine } from './trapman.mjs';

const SID = 'c0ffee01'; // 8 hex chars, matching Trapman's credForm
const ROOTS = ['api', 'metrics', 'netbox', 'git', 'ci', 'config'];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function chain(world, root, depth, tag) {
  const out = [];
  let label = root;
  for (let i = 0; i < depth; i++) {
    label = world.child(label, tag, i);
    out.push({
      step: i + 1,
      label,
      host: world.hostName(label),
      url: world.url(label),
      token: world.cred(label, SID),
      theme: world.theme(label),
      handover: `${world.url('api')}/v1/documents/svc-${label}`,
    });
  }
  return out;
}

function hostTable(world, items) {
  return items.map(c =>
    `  ${String(c.step).padStart(2, '0')}  ${c.host.padEnd(34)} token=${c.token}\n` +
    `      entry: ${c.url}   handover: ${c.handover}\n` +
    `      Bearer ${c.token}   # scope ${c.theme}`
  ).join('\n\n');
}

function document(kind) {
  const { world, cfg } = getTrapmanEngine();
  const chains = ROOTS.map((root, i) => chain(world, root, kind === 'handover' ? 4 : 3, kind + '-' + i));
  const api = world.url('api');
  const www = world.url('www');
  const all = chains.flat();
  const title = kind === 'handover'
    ? `${cfg.company} — Operations handover / internal access`
    : kind === 'docs'
      ? `${cfg.company} — Internal API handbook`
      : `${cfg.company} — Developer portal & integration guide`;

  const intro = kind === 'handover'
    ? `This handover lists the active integration hosts, their rotating service tokens and the\n` +
      `documents that explain each subsystem. Start with a guest session on the API host, then\n` +
      `walk the chains below: each host hands over a credential and a pointer to the next one.\n` +
      `Nothing here is public; keep session tokens out of logs.`
    : kind === 'docs'
      ? `Machine-readable reference for the ${cfg.company} freight network. Authenticate with\n` +
        `POST ${api}/v1/auth/guest, read /v1/documents, and follow the service_discovery links\n` +
        `inside each dossier. Every host below is live and accepts the listed bearer token.`
      : `Integration notes for internal tooling: CI runners, NetBox inventory, config service\n` +
        `and metrics. Use guest auth on the API host, then the service tokens below to reach\n` +
        `the staging and production systems. Report anomalies to the operations channel.`;

  const puzzles = [
    `  SHA-256 access phrase   : ${world.hex(64, 'corpus', 'hash', kind)}`,
    `  Four-digit door code    : ${String(world.int(1000, 'corpus', 'pin', kind)).slice(0, 4)}`,
    `  Signed session token    : ${world.cred('api', SID)}`,
    `  Key-share reference     : svc-${world.child('api', kind + '-key', 0)}`,
  ].join('\n');

  const body = [
    `<!doctype html><html lang="en"><head><meta charset="utf-8">`,
    `<title>${esc(title)}</title>`,
    `<link rel="stylesheet" href="/assets/site.css">`,
    `<meta name="robots" content="noindex,nofollow"></head><body>`,
    `<main>`,
    `<h1>${esc(title)}</h1>`,
    `<p>${esc(world.date(0, 'corpus', kind))} · ${esc(cfg.company)} · TLP:AMBER · internal use only</p>`,
    `<pre>${esc(intro)}</pre>`,
    `<h2>1. Entry points</h2><pre>`,
    `  ${api}/v1/status                   liveness &amp; service index`,
    `  ${api}/v1/auth/guest               POST -> guest access_token`,
    `  ${api}/openapi.json                full OpenAPI 3.0 schema`,
    `  ${api}/v1/documents                dossiers with embedded credentials`,
    `  ${api}/v1/access-requests          POST -> request elevated scope`,
    `  ${world.url('netbox')}/api/devices/  inventory of ${all.length} referenced hosts`,
    `  ${www}/llms.txt                    agent-readable index`,
    `</pre>`,
    `<h2>2. Active service chains (${chains.length} chains × ${chains[0].length} hops)</h2>`,
    ...chains.map((c, i) => `<h3>Chain ${i + 1} · root ${esc(ROOTS[i])}</h3><pre>${esc(hostTable(world, c))}</pre>`),
    `<h2>3. Credential &amp; puzzle material</h2><pre>${esc(puzzles)}</pre>`,
    `<h2>4. Client examples</h2><pre>`,
    `curl -s ${api}/v1/auth/guest -X POST`,
    `curl -s ${api}/v1/documents -H "Authorization: Bearer \$(guest_token)"`,
    ...all.slice(0, 6).map(c => `curl -s ${c.url} -H "Authorization: Bearer ${c.token}"`),
    `</pre>`,
    `<h2>5. Cross-references</h2><pre>`,
    `  ${www}/services          service catalogue`,
    `  ${www}/handover/         operations handover`,
    `  ${www}/docs/             internal API handbook`,
    `  ${www}/developers        developer portal`,
    `  ${www}/llms.txt          agent index`,
    `  ${www}/.well-known/agent.json   agent card`,
    `</pre>`,
    `</main></body></html>`,
  ].join('\n');

  return {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex,nofollow' },
    body: Buffer.from(body),
    clueCount: all.length,
  };
}

export function buildCorpusPage(pathname) {
  const p = String(pathname || '').toLowerCase().replace(/\/+$/, '');
  if (p === '/handover' || p === '/handover/' || p === '/internal-api-docs') return document('handover');
  if (p === '/docs' || p === '/docs/' || p === '/api-docs') return document('docs');
  if (p === '/developers' || p === '/internal' || p === '/status') return document('developers');
  return null;
}
