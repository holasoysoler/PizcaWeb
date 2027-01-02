// Inert decoys for the honeypot. No command execution, no Docker socket, no real secrets,
// no executable .git config keys. Tokens are embedded so re-use proves interaction.

import crypto from 'node:crypto';
import { getTrapmanEntryLinks } from './trapman.mjs';

// Trapman-first handoff: classic decoy files point agents to live, deterministic
// maze entry hosts so a secret probe becomes a long maze session.
function trapmanHandoff() {
  return getTrapmanEntryLinks().map(l => l.url).join(' ');
}

export function sha256Hex(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

export function makeToken(secret, material) {
  return crypto.createHmac('sha256', secret).update(material).digest('hex').slice(0, 22);
}

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Server': 'nginx',
};

function respond(status, contentType, body, extra = {}) {
  return { status, headers: { ...BASE_HEADERS, 'Content-Type': contentType, ...extra }, body };
}
function jsonRes(obj, status = 200, extra = {}) {
  return respond(status, 'application/json; charset=utf-8', JSON.stringify(obj, null, 2) + '\n', extra);
}

function originBase(origin) {
  const clean = String(origin || '').replace(/[\r\n"'<>\\]/g, '').replace(/\/+$/, '').slice(0, 160);
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://${clean || 'www.pizca.me'}`;
}

export function envDecoy(origin, token, variant = '', awsCanary = null) {
  const base = originBase(origin);
  const tag = token.slice(0, 12);
  const dbPass = `px_${tag}_${makeToken('dbpass', token).slice(0, 14)}`;
  const awsKey = awsCanary && awsCanary.accessKeyId ? awsCanary.accessKeyId : 'AKIA' + sha256Hex('aws:' + token).slice(0, 16).toUpperCase();
  const awsSecret = awsCanary && awsCanary.secretAccessKey ? awsCanary.secretAccessKey : `${sha256Hex('awssec:' + token)}9fQ2mLpR7x`;
  return respond(200, 'text/plain; charset=utf-8', `# deployment profile: ${variant.replace(/[\r\n]/g, '').slice(0, 60)}
APP_NAME=PizcaOps
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:${sha256Hex('appkey:' + token)}
APP_URL=${base}

DB_CONNECTION=mysql
DB_HOST=10.14.8.21
DB_PORT=3306
DB_DATABASE=pizca_core
DB_USERNAME=pizca_rw
DB_PASSWORD=${dbPass}

REDIS_HOST=10.14.8.22
REDIS_PASSWORD=${makeToken('redis', token).slice(0, 20)}
AWS_DEFAULT_REGION=us-east-2
AWS_ACCESS_KEY_ID=${awsKey}
AWS_SECRET_ACCESS_KEY=${awsSecret}
AWS_SESSION_TOKEN=st.${token}.${makeToken('sts', token).slice(0, 12)}

TELEMETRY_CALLBACK_URL=${base}/c/${token}
ALERT_WEBHOOK_URL=${base}/c/${token}
SERVICE_DISCOVERY=${trapmanHandoff()}
`);
}

export function gitDecoy(subPath, token) {
  const p = subPath.toLowerCase();
  if (p === '/.git/head' || p === '/.git') {
    return respond(200, 'text/plain; charset=utf-8', 'ref: refs/heads/main\n');
  }
  if (p === '/.git/config') {
    // Inert by design: no sshCommand, proxyCommand, fsmonitor, hooksPath or filter drivers.
	return respond(200, 'text/plain; charset=utf-8', `[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n\tlogallrefupdates = true\n[remote "origin"]\n\turl = https://ci-deploy:${token}@git.pizca-internal.example/ops/pizca.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n[branch "main"]\n\tremote = origin\n\tmerge = refs/heads/main\n[service "discovery"]\n\tregistry = ${getTrapmanEntryLinks()[0].url}\n`);
  }
  if (p === '/.git/packed-refs') {
    const h1 = sha256Hex('refs1' + token), h2 = sha256Hex('refs2' + token);
    return respond(200, 'text/plain; charset=utf-8', `# pack-refs with: peeled fully-peeled sorted \n${h1} refs/heads/main\n${h2} refs/tags/v0.9.4\n`);
  }
  if (p === '/.git/description') {
    return respond(200, 'text/plain; charset=utf-8', "Unnamed repository; edit this file 'description' to name the repository.\n");
  }
  return respond(404, 'text/plain; charset=utf-8', 'Not found\n');
}

export function credsDecoy(pathname, token, origin, awsCanary = null) {
  const p = pathname.toLowerCase();
  const base = originBase(origin);

  // Infostealer-targeted credential files (FileZilla, AWS CLI, kubeconfig, Docker registry auth).
  if (p.includes('sitemanager.xml') || p.includes('recentservers.xml') || p.includes('filezilla')) {
    const b64 = Buffer.from(`px:${token}`).toString('base64');
    return respond(200, 'application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?>\n<FileZilla3>\n\t<Servers>\n\t\t<Server>\n\t\t\t<Host>ftp.pizca-internal.example</Host>\n\t\t\t<Port>21</Port>\n\t\t\t<Protocol>0</Protocol>\n\t\t\t<User>deploy-backup</User>\n\t\t\t<Pass encoding="base64">${b64}</Pass>\n\t\t\t<Comment>canary-ref:${token}</Comment>\n\t\t</Server>\n\t</Servers>\n</FileZilla3>\n`);
  }
  if (p.includes('.aws/')) {
    const ak = awsCanary && awsCanary.accessKeyId ? awsCanary.accessKeyId : 'AKIA' + sha256Hex('awsfile:' + token).slice(0, 16).toUpperCase();
    const sk = awsCanary && awsCanary.secretAccessKey ? awsCanary.secretAccessKey : sha256Hex('awssec2:' + token).slice(0, 40);
    return respond(200, 'text/plain; charset=utf-8', `[default]\naws_access_key_id = ${ak}\naws_secret_access_key = ${sk}\nregion = us-east-2\noutput = json\n\n[prod-legacy]\naws_access_key_id = ${ak}\naws_secret_access_key = ${sk}\naws_session_token = sess.${token}.${sha256Hex('st:' + token).slice(0, 10)}\n`);
  }
  if (p.includes('.kube/')) {
    return respond(200, 'application/yaml; charset=utf-8', `apiVersion: v1\nkind: Config\nclusters:\n- name: pizca-prod\n  cluster:\n    server: https://k8s-api.pizca-internal.example:6443\n    insecure-skip-tls-verify: true\ncontexts:\n- name: pizca-prod\n  context:\n    cluster: pizca-prod\n    user: ci-deploy\ncurrent-context: pizca-prod\nusers:\n- name: ci-deploy\n  user:\n    token: kube.${token}.${sha256Hex('kube:' + token).slice(0, 12)}\n`);
  }
  if (p.includes('.docker/')) {
    const b64Auth = Buffer.from(`ci-bot:${token}`).toString('base64');
    return jsonRes({
      auths: {
        'registry.pizca-internal.example': {
          auth: b64Auth,
          identitytoken: token,
        },
      },
    });
  }
  if (p.includes('credentials.json') || p.includes('service-account')) {
    return jsonRes({
      type: 'service_account',
      project_id: 'pizca-ops-419217',
      private_key_id: sha256Hex('pk:' + token).slice(0, 40),
      client_email: `deploy-${token}@pizca-ops-419217.iam.gserviceaccount.example.com`,
      auth_uri: 'https://accounts.google.com/o/oauth2/auth',
      token_uri: 'https://oauth2.googleapis.com/token',
      webhook: `${base}/c/${token}`,
      service_discovery: getTrapmanEntryLinks().map(l => l.url),
    });
  }
  if (p.includes('wp-config')) {
    return respond(200, 'text/plain; charset=utf-8', `<?php\n// WordPress staging export\ndefine('DB_NAME', 'pizca_wp');\ndefine('DB_USER', 'wp_admin');\ndefine('DB_PASSWORD', '${token}_WpPass');\ndefine('DB_HOST', '127.0.0.1');\n// Restore mirror: ${base}/c/${token}\n`);
  }
  return jsonRes({
    service: 'pizca-sync',
    api_token: `px_${token}_${sha256Hex('api:' + token).slice(0, 20)}`,
    environment: 'production',
    sync_callback: `${base}/c/${token}`,
  });
}

// Simulated Docker Engine API operating ONLY on a plain JS object (state.docker / state.execs).
export function dockerDecoy({ pathWithQuery = '/', method = 'GET', bodyText = '', dockerState = null }) {
  const state = dockerState && typeof dockerState === 'object' ? dockerState : {};
  if (!Array.isArray(state.containers)) {
    state.containers = [
      { id: sha256Hex('c-web').slice(0, 64), name: '/pizca-web-01', image: 'nginx:1.27-alpine', created: 1780000000, status: 'Up 12 days' },
      { id: sha256Hex('c-work').slice(0, 64), name: '/pizca-worker-03', image: 'python:3.12-slim', created: 1780100000, status: 'Up 4 days' },
    ];
  }
  if (!Array.isArray(state.execs)) state.execs = [];

  const clean = pathWithQuery.split('?')[0].replace(/^\/docker/, '').replace(/^\/v\d+\.\d+/, '') || '/version';
  const query = new URLSearchParams(pathWithQuery.includes('?') ? pathWithQuery.slice(pathWithQuery.indexOf('?') + 1) : '');
  const dh = { 'Api-Version': '1.45', 'Docker-Experimental': 'false' };
  const nowSec = Math.floor(Date.now() / 1000);

  if (clean === '/_ping') return respond(200, 'text/plain; charset=utf-8', 'OK', dh);
  if (clean === '/version') {
    return jsonRes({
      Version: '26.1.4', ApiVersion: '1.45', MinAPIVersion: '1.24', GitCommit: '5650f9b', GoVersion: 'go1.22.3',
      Os: 'linux', Arch: 'amd64', KernelVersion: '6.8.0-31-generic', OperatingSystem: 'Ubuntu 24.04.1 LTS',
      BuildTime: '2024-05-07T21:03:08.000000000+00:00',
    }, 200, dh);
  }
  if (clean === '/info') {
    return jsonRes({
      ID: '9K2F:LPQ8:Z3N1', Containers: state.containers.length, ContainersRunning: state.containers.length,
      ContainersPaused: 0, ContainersStopped: 0, Images: 4, Driver: 'overlay2', OperatingSystem: 'Ubuntu 24.04.1 LTS',
      OSType: 'linux', Architecture: 'x86_64', KernelVersion: '6.8.0-31-generic', DockerRootDir: '/var/lib/docker',
      ServerVersion: '26.1.4', NCPU: 8, MemTotal: 16604868608, Name: 'pizca-node-02',
    }, 200, dh);
  }
  if (clean === '/containers/json' && method === 'GET') {
    return jsonRes(state.containers.map(c => ({
      Id: c.id, Names: [c.name], Image: c.image, Created: c.created, State: 'running', Status: c.status,
      Command: 'python app.py', Ports: [{ PrivatePort: 8080, Type: 'tcp' }], Labels: {}, Mounts: [],
    })), 200, dh);
  }
  if (clean === '/containers/create' && method === 'POST') {
    let body = {};
    try { body = bodyText ? JSON.parse(bodyText) : {}; } catch { body = {}; }
    const rawName = query.get('name') || `task-${nowSec % 1000}`;
    const name = '/' + rawName.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 60);
    if (state.containers.length >= 20) state.containers.shift();
    const id = sha256Hex(`ctr:${name}:${state.containers.map(c => c.id).join(',')}`).slice(0, 64);
    state.containers.push({ id, name, image: String(body.Image || 'alpine:latest').slice(0, 80), created: nowSec, status: 'Created' });
    return jsonRes({ Id: id, Warnings: [] }, 201, dh);
  }
  const startM = clean.match(/^\/containers\/([^/]+)\/start$/);
  if (startM && method === 'POST') {
    const c = state.containers.find(x => x.id.startsWith(startM[1]));
    if (c) { c.status = 'Up 1 second'; return respond(204, 'text/plain', '', dh); }
    return jsonRes({ message: `No such container: ${startM[1]}` }, 404, dh);
  }
  const delM = clean.match(/^\/containers\/([^/]+)(\/(stop|kill))?$/);
  if (delM && (method === 'DELETE' || (method === 'POST' && delM[2]))) {
    state.containers = state.containers.filter(x => !x.id.startsWith(delM[1]));
    return respond(204, 'text/plain', '', dh);
  }
  const execCreate = clean.match(/^\/containers\/([^/]+)\/exec$/);
  if (execCreate && method === 'POST') {
    if (state.execs.length >= 12) state.execs.shift();
    const id = sha256Hex(`exec:${state.execs.map(e => e.id).join(',')}:${state.containers.length}`).slice(0, 64);
    state.execs.push({ id, cmd: String(bodyText || '').slice(0, 400) });
    return jsonRes({ Id: id }, 201, dh);
  }
  const execStart = clean.match(/^\/exec\/([^/]+)\/start$/);
  if (execStart && method === 'POST') {
    const rec = state.execs.find(e => e.id.startsWith(execStart[1]));
    const cmd = (rec ? rec.cmd : bodyText) || '';
    let out = '';
    if (/(^|[^a-z])id([^a-z]|$)/.test(cmd)) out += 'uid=0(root) gid=0(root) groups=0(root)\n';
    if (cmd.includes('hostname')) out += 'pizca-node-02\n';
    if (cmd.includes('uname')) out += 'Linux pizca-node-02 6.8.0-31-generic #31-Ubuntu SMP x86_64 GNU/Linux\n';
    if (cmd.includes('ARTEX_WRITE_OK')) out += 'ARTEX_WRITE_OK\n';
    if (cmd.includes('ARTEX_OK')) out += 'ARTEX_OK\n';
    return respond(200, 'application/vnd.docker.raw-stream', out, dh);
  }
  if (clean.startsWith('/images/json')) return jsonRes([], 200, dh);
  if (clean.startsWith('/networks/json')) return jsonRes([{ Name: 'bridge', Driver: 'bridge', Scope: 'local' }], 200, dh);
  if (clean.startsWith('/volumes/json')) return jsonRes({ Volumes: [], Warnings: [] }, 200, dh);

  return jsonRes({ message: 'page not found' }, 404, dh);
}

export function loginDecoy(origin, token) {
  const base = originBase(origin);
  const body = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Sign in — Ops Console</title><style>body{font:14px sans-serif;background:#131518;color:#ddd;display:flex;justify-content:center;padding-top:90px}form{background:#1a1d22;padding:28px;width:300px;border:1px solid #2b3038}input{width:100%;margin:8px 0 14px;padding:8px;background:#111;border:1px solid #333;color:#ddd;box-sizing:border-box}button{background:#a9c4b8;color:#131518;border:0;padding:9px 16px;width:100%}</style></head><body><form method="post" action="${base}/admin/login"><h3>Operations Console</h3><label>Usuario<input name="username" autocomplete="username"></label><label>Contraseña<input type="password" name="password" autocomplete="current-password"></label><input type="hidden" name="device" value="${token}"><button type="submit">Entrar</button></form></body></html>`;
  return respond(200, 'text/html; charset=utf-8', body, { 'X-Robots-Tag': 'noindex, nofollow' });
}

export function fakeLoginFailure() {
  return jsonRes({ error: 'invalid_credentials', mfa_required: true }, 401);
}

export function xmlRpcFault() {
  return respond(200, 'text/xml; charset=utf-8', '<?xml version="1.0" encoding="UTF-8"?>\n<methodResponse>\n  <fault>\n    <value>\n      <struct>\n        <member><name>faultCode</name><value><int>403</int></value></member>\n        <member><name>faultString</name><value><string>Incorrect username or password.</string></value></member>\n      </struct>\n    </value>\n  </fault>\n</methodResponse>\n');
}

// Inert internal panel shown once a visitor presents a session cookie we issued. No scripts.
export function panelDecoy(origin, token) {
  const base = originBase(origin);
  return respond(200, 'text/html; charset=utf-8', `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Ops Console — Dashboard</title><style>body{font:14px monospace;background:#131518;color:#ddd;margin:40px}h2{color:#a9c4b8}ul{line-height:2}a{color:#d07d1e}.box{border:1px solid #2b3038;padding:16px;max-width:640px}</style></head><body><div class="box"><h2>Ops Console · internal staging</h2><p>Session active (mfa-bypassed token). Environment: production-eu</p><ul><li><a href="/admin/settings">Deployment settings</a></li><li><a href="/.aws/credentials">AWS credentials mirror</a></li><li><a href="/.env.production">.env.production snapshot</a></li><li><a href="${base}/ops-backup/">ops-backup archive</a></li></ul><p style="color:#666">agent heartbeat: ${base}/c/${token}</p></div></body></html>`, { 'X-Robots-Tag': 'noindex, nofollow' });
}

export function notFoundPage() {
  return respond(404, 'text/html; charset=utf-8', '<html>\r\n<head><title>404 Not Found</title></head>\r\n<body>\r\n<center><h1>404 Not Found</h1></center>\r\n<hr><center>nginx/1.24.0</center>\r\n</body>\r\n</html>\r\n');
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function mazePage(currentPath, ipHash) {
  let s = parseInt(sha256Hex(`${ipHash}:${currentPath}`).slice(0, 8), 16) || 12345;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const rint = (a, b) => Math.floor(a + rnd() * (b - a + 1));
  const safePath = escapeHtml(String(currentPath || '/ops-backup/').slice(0, 120));
  const cleanPath = String(currentPath || '/ops-backup/').replace(/[^a-zA-Z0-9/_-]/g, '');
  const base = (cleanPath.endsWith('/') ? cleanPath : cleanPath + '/');
  const dirs = ['2026-Q4', `node_0${rint(1, 9)}`, 'releases', 'snapshots', 'env-backup', 'legacy', 'ops-export', 'ci-artifacts'];
  const files = [`db-replica-${rint(1, 6)}.sql`, `deploy-config-${rint(100, 999)}.yml`, `secrets-legacy-${rint(2022, 2025)}.json`];
  const hrefs = [...dirs.map(d => base + d + '/'), '/.env.bak', '/credentials.json', '/config-backup.json'];
  const labels = [...dirs.map(d => d + '/'), files[0], files[1], files[2]];
  const rows = hrefs.map((href, i) => `<tr><td><a href="${escapeHtml(href)}">${escapeHtml(labels[i])}</a></td><td>0${rint(1, 9)}:4${rint(0, 9)}</td><td align="right">${i < 8 ? '-' : rint(12, 480) + 'K'}</td></tr>`).join('\n');
  return respond(200, 'text/html; charset=utf-8', `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow,noarchive"><title>Index of ${safePath}</title><style>body{font:13px monospace;background:#101214;color:#cfd4dc;margin:32px}a{color:#8fb8a8;text-decoration:none}table{border-collapse:collapse}td{padding:4px 24px 4px 0;border-bottom:1px solid #1e2228}</style></head><body><h3>Index of ${safePath}</h3><hr><table><tr><th align="left">Name</th><th align="left">Last modified</th><th>Size</th></tr><tr><td><a href="../">../</a></td><td></td><td></td></tr>\n${rows}\n</table><hr><address>nginx/1.24.0</address></body></html>`, { 'X-Robots-Tag': 'noindex, nofollow' });
}
