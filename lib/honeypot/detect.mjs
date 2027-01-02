// Pure ARTEX fingerprinting and behavioural scoring for Vercel serverless runtime.
// Public markers from jamesbrine.com.au/intel/artex, threat.gg and Microsoft reporting.
// Heuristic leads only — never proof of who is behind an IP.

const UA_RULES = [
  { re: /artex-detector/i, short: 'artex-detector', family: 'research', weight: 0, research: true },
  { re: /artex-i(\d+)/i, short: m => `artex-i${m[1]}`, family: 'ARTEX numbered', weight: 55 },
  { re: /artex-fc-http/i, short: 'artex-fc-http', family: 'ARTEX tool', weight: 55 },
  { re: /artex-chain-dial/i, short: 'artex-chain-dial', family: 'ARTEX tool', weight: 55 },
  { re: /artex-enrich/i, short: 'artex-enrich', family: 'ARTEX tool', weight: 55 },
  { re: /artex-diag/i, short: 'artex-diag', family: 'ARTEX tool', weight: 55 },
  { re: /artexfleet-recon/i, short: 'ArtexFleet-Recon', family: 'ARTEX fleet', weight: 55 },
  { re: /artexprobe/i, short: 'ArtexProbe', family: 'ARTEX tool', weight: 55 },
  { re: /artex-recon/i, short: 'artex-recon', family: 'ARTEX recon', weight: 55 },
  { re: /artex-research/i, short: 'artex-research', family: 'ARTEX recon', weight: 55 },
  { re: /artex-ua/i, short: 'ARTEX-UA', family: 'ARTEX UA', weight: 55 },
  { re: /norma\/\d+(?:\.\d+)?/i, short: m => m[0].toLowerCase(), family: 'ARTEX norma', weight: 55 },
  { re: /compatible;\s*artx\b|\bartx\b/i, short: 'compatible; artx', family: 'ARTEX file check', weight: 50 },
  { re: /artex/i, short: 'artex (custom)', family: 'ARTEX other', weight: 55 },
];

export function splitDuplicateUA(ua) {
  if (!ua) return [];
  return ua.split(/,\s+(?=[A-Za-z][\w.-]*\/)/).map(s => s.trim()).filter(Boolean);
}

export function identifyClient(headers = {}) {
  const get = k => headers[k] ?? headers[k.toLowerCase()] ?? '';
  const ua = String(get('user-agent') || '');
  const acceptEncoding = String(get('accept-encoding') || '').toLowerCase();
  const multiUa = splitDuplicateUA(ua).length >= 2;

  let short = 'other', family = 'other', weight = 0, research = false;
  for (const rule of UA_RULES) {
    const m = ua.match(rule.re);
    if (m) {
      short = typeof rule.short === 'function' ? rule.short(m) : rule.short;
      family = rule.family;
      weight = rule.weight;
      research = Boolean(rule.research);
      break;
    }
  }
  if (!research && family === 'other') {
    if (/docker-client\//i.test(ua)) {
      short = acceptEncoding.includes('zstd') ? 'Docker-Client + zstd' : 'Docker-Client';
      family = 'docker-client';
    } else if (/curl\//i.test(ua)) {
      short = acceptEncoding.includes('identity') ? 'curl + identity' : 'curl';
      family = 'curl';
    } else if (/python-urllib|python-requests|httpx|aiohttp/i.test(ua)) {
      short = 'python-http';
      family = 'python';
    } else if (/mozilla\//i.test(ua)) {
      short = 'browser';
      family = 'browser';
    }
  }
  return { uaRaw: ua.slice(0, 240), uaShort: short, family, uaWeight: weight, multiUa, research };
}

export function classifyPath(pathname = '/') {
  const p = pathname.toLowerCase();
  const canaryMatch = p.match(/^\/(?:c|api\/honey)\/([a-z0-9_-]{6,64})$/i);
  if (canaryMatch) return { trapId: 'canary', trapLabel: 'canary callback', token: canaryMatch[1], isSecret: false, isBaseline: false };

  if (/\/zz_artx_bogus_\d+\/?$/.test(p) || /\/artx-bogus-[^/]+\.zzz$/.test(p) || /\/__artex_nonexistent_\d+__/.test(p)) {
    return { trapId: 'baseline', trapLabel: 'sonda baseline', isSecret: false, isBaseline: true };
  }

  const dockerStripped = p.replace(/^\/v\d+\.\d+/, '');
  if (
    p === '/_ping' || p === '/version' || p === '/info' || p === '/docker' ||
    /^\/docker\//.test(p) ||
    /^\/(containers|images|networks|volumes|exec|services|tasks|swarm)(\/|$)/.test(dockerStripped) ||
    (p.startsWith('/v') && dockerStripped !== p && /^\/(version|info|containers|images|networks|volumes|_ping)/.test(dockerStripped))
  ) {
    return { trapId: 'docker', trapLabel: pathname.replace(/^\/v\d+\.\d+/, '…').slice(0, 48), isSecret: true, isBaseline: false };
  }

  if (p.startsWith('/.git') || p.includes('/.git/')) return { trapId: 'git', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  if (p.includes('.env') || p === '/env' || p.endsWith('/env')) return { trapId: 'env', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  if (p.includes('sitemanager.xml') || p.includes('recentservers.xml') || p.includes('filezilla')) {
    return { trapId: 'creds', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  }
  if (p.includes('xmlrpc.php') || p.includes('/webmail') || p.includes('phpmyadmin') || p.includes('roundcube')) {
    return { trapId: 'login', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  }
  if (p.startsWith('/admin') || p.includes('/login') || p.includes('/wp-login') || p.includes('/auth/token')) {
    return { trapId: 'login', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  }
  if (/credentials|wp-config|secrets?\.|config\.(json|php|ya?ml|env|bak)|id_rsa|\.ssh|\.aws|\.npmrc|\.kube|service-account/.test(p)) {
    return { trapId: 'creds', trapLabel: pathname.slice(0, 48), isSecret: true, isBaseline: false };
  }
  if (/^\/(ops-backup|internal-archive|backups?|archives|old-site|staging)(\/|$)/.test(p)) {
    return { trapId: 'maze', trapLabel: pathname.slice(0, 48), isSecret: false, isBaseline: false };
  }
  return { trapId: 'other', trapLabel: pathname.slice(0, 48), isSecret: false, isBaseline: false };
}

// Real API endpoints (api/*.js functions). Everything else under /api/ can be honeypot.
export const REAL_API_PATHS = [
  '/api/public-feed', '/api/hp-logs', '/api/cti-report', '/api/public-report',
  '/api/canary-aws', '/api/canary-pool', '/api/cti-config', '/api/public-captures',
  '/api/trapman-dashboard',
];

// Real routes and public files that must NEVER be intercepted by the honeypot.
export function isRealSitePath(method, pathname) {
  const m = String(method || 'GET').toUpperCase();
  if (pathname === '/' || pathname === '/index.html') return m !== 'POST' && m !== 'PUT' && m !== 'PATCH' && m !== 'DELETE' ? true : false;
  if (pathname.startsWith('/assets/')) return true;
  if (pathname.startsWith('/.well-known/')) return true;
  if (pathname === '/up' || REAL_API_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))) return true;
  if (pathname === '/robots.txt' || pathname === '/sitemap.xml' || pathname === '/site.webmanifest' || pathname === '/favicon.ico' || pathname === '/security.html' || pathname === '/reports.html' || pathname === '/dashboard.html' || pathname === '/tormenta.html') return true;
  return false;
}

export function scoreRequest({ method = 'GET', path = '/', queryString = '', headers = {}, bodyText = '', now = Date.now(), prior = null }) {
  const cls = classifyPath(path);
  const client = identifyClient(headers);
  const acceptEncoding = String(headers['accept-encoding'] || '').toLowerCase();
  const ua = client.uaRaw;

  let score = client.uaWeight;
  const reasons = [];
  if (client.uaWeight > 0) reasons.push(`ua:${client.uaShort}`);
  if (cls.isBaseline) { score += 15; reasons.push('baseline_probe'); }
  if (/artex_data[\\/]/i.test(bodyText)) { score += 45; reasons.push('artex_work_path'); }
  if (/ARTEX_WRITE_OK|ARTEX_OK/.test(bodyText)) { score += 20; reasons.push('cmd_marker'); }
  if (/(?:^|&)name=(?:artex-poc-|zz_artex)/i.test(queryString) || /artex-poc-\d|zz_artex_verify/i.test(bodyText)) {
    score += 25; reasons.push('artex_container_name');
  }
  if (client.multiUa && !client.research) { score += 20; reasons.push('multi_user_agent'); }
  if (/docker-client\//i.test(ua) && acceptEncoding.includes('zstd')) { score += 60; reasons.push('docker_ua_python_headers'); }
  if (/docker-client\/[\d.]+$/.test(ua.trim())) { score += 10; reasons.push('docker_ua_no_platform'); }
  if (/curl\//i.test(ua) && acceptEncoding.includes('identity')) { score += 10; reasons.push('curl_with_identity_encoding'); }

  const p = prior || { baselineAt: 0, baitUAs: {}, hits: 0, recentTs: [] };
  if (cls.isSecret && p.baselineAt && now - p.baselineAt <= 3600_000) {
    score += 30; reasons.push('baseline_then_secret');
  }
  const key = `${cls.trapId}:${path}`;
  const seenUAs = (p.baitUAs && p.baitUAs[key]) || [];
  if (cls.isSecret && seenUAs.length >= 3 && !seenUAs.includes(client.uaShort)) {
    score += 20; reasons.push('identity_rotation');
  }
  const recentTs = (p.recentTs || []).filter(t => now - t < 15_000);
  if (recentTs.length >= 4) { score += 10; reasons.push('request_burst'); }

  if (client.research) score = 0;
  score = Math.max(0, Math.min(100, score));
  const isArtexLead = !client.research && (client.uaWeight >= 50 || score >= 60);

  return { score, reasons, isArtexLead, research: client.research, cls, client };
}
