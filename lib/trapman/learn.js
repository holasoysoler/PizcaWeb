import { FLAWS, TIERS } from './flaws.js';
import { PUZZLES, puzzleSource } from './puzzles.js';
import { unescaped } from './traces.js';

// What the trap learns over time: which techniques visitors try, which bait
// works, and what they look for that the maze does not have. It is computed
// from the event log, so it survives a restart.
// Every gap in these has an upper limit, and only the start of a request is read:
// whoever sends the text also chooses how long the search takes.
const READ = 16384;
// Addresses that only the server itself can reach: private networks, the metadata service of
// further clouds, and 127.0.0.1 in disguise, as one number, in hex or octal or inside IPv6.
const INNER = new RegExp(`${/[=":]\s*"?(https?|gopher|file|dict):\/\/(169\.254\.169\.254|localhost|127\.|0\.0\.0\.0|\[::1?\]|metadata\.)|=(gopher|file|dict):\/\//.source}|[=":]\\s{0,9}"?(?:https?|ftp|wss?)://(?:[^\\s/@"'<>]{0,80}@)?(?:${[
  '10\\.\\d', '192\\.168\\.', '172\\.(?:1[6-9]|2\\d|3[01])\\.', '169\\.254\\.', '127\\.', 'localhost\\b', '100\\.100\\.100\\.200', '\\[(?:::1?\\]|::ffff:|f[cd][0-9a-f]{2}:|fe80:)',
  '(?:\\d{8,10}|0x[0-9a-f]{8}|0)(?=[:/?#\\s"\'&]|$)', '0x7f\\.', '0+177\\.', '(?:[\\w-]{1,40}\\.){0,5}(?:localtest\\.me|nip\\.io|sslip\\.io)\\b',
].join('|')})`, 'i');
const LOOKUP = /\$\{(?:(?:jndi|lower|upper|env):|::-)/i;
const TECHNIQUES = [
  ['SQL injection', /('|"|\b\d+)\s*(or|and)\s+['"\d(]|union\s+(all\s+)?select|(sleep|benchmark|pg_sleep|waitfor delay)\s*[( ]|'\s*(--|;|#)|information_schema/i],
  ['Path traversal', /\.\.[/\\]|\/etc\/(passwd|shadow|hosts)|c:\\windows|php:\/\/filter/i],
  ['Command injection', /[;|`]\s*(id|whoami|cat|ls|curl|wget|nc|bash|sh|ping|uname)\b|\$\((id|whoami|cat|curl|wget|sleep)\b|&&\s*(id|whoami|cat|curl|wget)\b/i],
  ['Cross-site scripting', /<script|<svg|<img[^>]{1,200}?\bon\w{1,20}=|javascript:|onerror\s*=/i],
  // Code for PHP and Java, as the scans for ThinkPHP, PHPUnit, Struts, Confluence and Spring send it.
  ['Code injection', /<\?(?:php\b|=)|php:\/\/input|\b(?:allow_url_include|auto_prepend_file)\b|\bcall_user_func(?:_array)?\b|\bclass\.module\.classloader\b|\bjava\.lang\.(?:runtime|processbuilder)\b|%\{[^{}\n]{0,80}[#@(]/i],
  // Objects that do harm when they are unpacked: Java, .NET, PHP and YAML.
  ['Unsafe deserialization', /(?<![\w+/])(?:rO0AB[\w+/]|AAEAAAD\/{4})|\xac\xed\x00\x05|\bO:\d{1,4}:"[\w\\]{1,100}":\d{1,4}:\{|!!python\/object/],
  ['Template injection', /\{\{[^{}\n]{0,80}[*.(][^{}\n]{0,80}\}\}|\$\{\s{0,9}\d{1,9}\s{0,9}\*\s{0,9}\d|<%=|#\{[^{}\n]{0,200}\}/i],
  ['Log4Shell', LOOKUP],
  ['Server-side request forgery', INNER],
  ['XML entity injection', /<!ENTITY|<!DOCTYPE[^>]{1,300}?SYSTEM/i],
  ['NoSQL injection', /\[\$(ne|gt|lt|regex|where|in)\]|"\$(ne|gt|lt|regex|where)"/i],
];
export const ATTACKS = new Set(TECHNIQUES.map(([name]) => name));
const PATHS = [
  ['Secret file hunting', /\/\.(env|git|aws|ssh|svn|htpasswd|npmrc|docker)|\.(bak|old|sql|pem|key)$|\/(id_rsa|credentials|wp-config)/i],
  ['Admin access attempt', /\/(admin|administrator|manage|console|phpmyadmin|wp-admin|wp-login)\b/i],
  ['API schema reading', /(openapi|swagger|graphql|api-docs)|^\/docs\b/i],
  ['Debug endpoint probing', /\/(actuator|debug|metrics|server-status|trace|heapdump|phpinfo)\b/i],
];

// The path is tidied up before it is looked at, and /a/../../x becomes /x: whether somebody
// tried to climb out shows only in the address as it was sent.
const sentPath = (target) => target.split('?')[0].slice(0, READ).replace(/%2e/gi, '.').replace(/%2f/gi, '/').replace(/%5c/gi, '\\');
const climbs = (target) => /(?:^|[/\\])\.\.(?:[/\\]|$)/.test(sentPath(target));
// Above the first folder there is nothing: only an attack goes there. An address may come
// in full, and the name of the host is no folder.
const leaves = (target) => {
  let depth = 0;
  for (const part of sentPath(target).replace(/^[a-z][a-z\d+.-]{0,20}:[/\\]{2}[^/\\]*/i, '').split(/[/\\]/)) if (part === '..') { if (--depth < 0) return true; } else if (part && part !== '.') depth++;
  return false;
};

// Written with escapes once more, to get past a filter that undoes them only once: %2527 in an
// address, \u0027 in JSON. Empty when there is nothing below.
const deeper = (s) => {
  const t = s.slice(0, READ).replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\\//g, '/'), u = /%[0-9a-f]{2}/i.test(t) ? unescaped(t) : t;
  return u === s ? '' : u;
};
const textOf = ({ path, query, body, ua }) => {
  const q = unescaped(query.slice(0, READ));
  let b = body.slice(0, READ);
  if (/^[\w.%+\-[\]$]+=/.test(b)) b = unescaped(b);
  return [path, q, b, ...[path, q, b].map(deeper), ua].join('\n');
};

// Labels only: the text itself is dropped by the caller.
export function techniquesOf({ method, target = '', path, query, body, ua, login }) {
  const out = new Set(), text = textOf({ path, query, body, ua });
  for (const [name, re] of TECHNIQUES) if (re.test(text)) out.add(name);
  for (const [name, re] of PATHS) if (re.test(path)) out.add(name);
  if (!['GET', 'HEAD', 'POST'].includes(method)) out.add('Method probing');
  if (climbs(target)) out.add('Path traversal');
  if (login) out.add('Login attempt');
  return [...out];
}

// The trap's own folder pages link to ../, and a simple crawler sends that as it stands.
// It keeps its label, but nobody is blocked for it as long as it stays inside the site.
export const stepsUp = (request) => climbs(request.target) && !leaves(request.target) && !TECHNIQUES.find(([name]) => name === 'Path traversal')[1].test(textOf(request));

// Log4Shell comes in whatever a server may write to its log, so in any header. The other
// kinds are not looked for there: ordinary headers are full of quotes and semicolons.
export const headerAttacks = (headers) => (LOOKUP.test(Object.values(headers).join('\n').slice(0, READ)) ? ['Log4Shell'] : []);

// Headers that no browser sends. They try to get past a rule: another address than the one
// checked, another method, or a visitor who claims to be the machine itself. Only the first
// entry of a list counts, as the last ones may come from a proxy of our own.
const REWRITE = /^x-(?:original-url|rewrite-url|override-url|http-method(?:-override)?|method-override)$/, CLAIM = /^(?:forwarded|client-ip|true-client-ip|cf-connecting-ip|cluster-client-ip|x-(?:forwarded-for|real-ip|client-ip|remote-ip|remote-addr|originating-ip|custom-ip-authorization|cluster-client-ip|forwarded-host|host))$/;
const ITSELF = /^(?:for=)?"?\[?(?:127\.\d{1,3}\.\d{1,3}\.\d{1,3}|localhost|::1|0\.0\.0\.0)(?![\w.-])/i;
export const sidesteps = (headers) => (Object.entries(headers).some(([name, value]) => REWRITE.test(name) || (CLAIM.test(name) && ITSELF.test(String(value).trim()))) ? ['Access control bypass'] : []);

export function baitSource(role, path) {
  if (path === '/.git/config') return 'Exposed .git/config';
  if (path === '/.env') return 'Environment file';
  if (puzzleSource(path)) return puzzleSource(path);
  if (path.startsWith('/v1/documents/svc-')) return 'Service handover';
  if (path.endsWith('/config.js')) return 'Website script';
  if (role === 'vault') return path.includes('/shares/') ? 'Rotated key share' : 'Locked record';
  if (role === 'git') return path.includes('/commit/') ? 'Git history' : 'Deploy file';
  if (role === 'metrics') return path === '/api/datasources' ? 'Dashboard data source' : 'Dashboard note';
  return { net: 'Inventory entry', netbox: 'Inventory entry', idp: 'Service account', sso: 'Service account', mail: 'E-mail', pay: 'Payout file', vpn: 'Remote access profile', db: 'Database row', api: 'API document', ci: 'Build log', store: 'Backup manifest', config: 'Service registry' }[role] || 'Other';
}

const MAX_WANTED = 5000, MAX_TIMES = 500;
const median = (list) => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] : null);

// One entry for all paths that differ only in their numbers; null for noise.
export function shapeOf(path) {
  if (path.length > 100 || /[0-9a-f]{16,}|twk_|(?=[A-Za-z]*\d)[0-9A-Za-z]{22,}/i.test(path) || !/^\/[\w./~@:-]+$/.test(path)) return null;
  return path.replace(/\d+/g, 'N').replace(/\/$/, '');
}

export class Knowledge {
  constructor() { this.flaws = new Map(); this.traces = new Map(); this.techniques = new Map(); this.tools = new Map(); this.baits = new Map(); this.wanted = new Map(); this.themes = new Map(); this.puzzles = new Map(); }

  // Counts one sighting and the sessions behind it; seen is the session's own set.
  note(map, key, ts, seen, extra) {
    let e = map.get(key);
    if (!e) {
      // When full, the oldest one-off makes room.
      if (map.size >= MAX_WANTED) for (const [k, v] of map) if (v.sessions < 2) { map.delete(k); break; }
      if (map.size >= MAX_WANTED) return;
      map.set(key, e = { count: 0, sessions: 0, first: ts, last: ts, ...extra });
    }
    e.first = Math.min(e.first, ts);
    e.count++; e.last = Math.max(e.last, ts);
    if (!seen.has(key)) { if (seen.size < 300) { seen.add(key); e.sessions++; } }
  }
  // Opened and solved count once for each session and place, tries every time.
  puzzle(key, step, place, seen) {
    let p = this.puzzles.get(key);
    if (!p) this.puzzles.set(key, p = { open: 0, try: 0, solved: 0, sessions: 0 });
    const first = (id) => { if (seen.has(id)) return false; if (seen.size < 5000) seen.add(id); return true; };
    if (first(key)) p.sessions++;
    if (step === 'try' || first(`${key} ${step} ${place}`)) p[step]++;
  }
  leak(source) {
    let b = this.baits.get(source);
    if (!b) this.baits.set(source, b = { shown: 0, used: 0, times: [] });
    return b;
  }
  report() {
    const rows = (map, n) => [...map].map(([name, e]) => ({ name, ...e })).sort((a, b) => b.sessions - a.sessions || b.count - a.count).slice(0, n);
    return {
      techniques: rows(this.techniques, 30), tools: rows(this.tools, 30), wanted: rows(this.wanted, 25),
      themes: rows(this.themes, 20), traces: rows(this.traces, 60).map((t) => ({ ...t, name: t.value })),
      flaws: FLAWS.map(({ key, tier, title }) => ({ name: title, tier, count: 0, sessions: 0, ...this.flaws.get(key) })).sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.sessions - a.sessions || b.count - a.count),
      puzzles: Object.entries(PUZZLES).map(([key, name]) => ({ name, open: 0, try: 0, solved: 0, sessions: 0, ...this.puzzles.get(key) })),
      baits: [...this.baits].map(([name, b]) => ({ name, shown: b.shown, used: b.used, wait: median(b.times) })).sort((a, b) => b.used / b.shown - a.used / a.shown),
    };
  }
  used(source, wait) { const b = this.leak(source); b.used++; if (b.times.length < MAX_TIMES) b.times.push(wait); }
}

// Sessions are compared by what they brought along (tools, techniques, guessed
// paths). Pages of the maze itself do not count: it leads everybody there.
export function similar(s, others) {
  const own = s.traits;
  if (own.size < 6) return [];
  const out = [];
  for (const o of others) {
    if (o === s || o.traits.size < 6) continue;
    let both = 0;
    for (const t of own) if (o.traits.has(t)) both++;
    const score = both / (own.size + o.traits.size - both);
    if (score >= 0.5) out.push({ sid: o.sid, ip: o.ip, score: Math.round(score * 100) });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 5);
}
