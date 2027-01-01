// Host-aware routing shared by Vercel middleware and the local dev server.
// - Real site host (apex/www/localhost/preview): real files and API pass through;
//   classic PizcaWeb decoys keep ownership of their trap paths; every other path
//   (plus the two Trapman portal assets) is answered by the Trapman maze portal.
// - Wildcard maze hosts (*.pizca.me): everything is answered by Trapman.
// Every routed request is recorded in the same telemetry store as the classic decoys.

import { classifyPath, isRealSitePath } from './detect.mjs';
import { handleHoneypot, recordMazeProbe } from './handler.mjs';
import { handleTrapmanRequest, isTrapmanHost, normalizeHost, getTrapmanDomain } from './trapman.mjs';

const CLASSIC_TRAPS = new Set(['canary', 'baseline', 'docker', 'git', 'env', 'creds', 'login', 'maze']);
const MAZE_PORTAL_ASSETS = new Set(['/assets/site.css', '/assets/app.js']);
// Trapman portal routes that would otherwise be shadowed by the classic Docker-API decoy.
const MAZE_PORTAL_PATHS = new Set(['/services']);
const CLASSIC_BODY_LIMIT = 8 * 1024;

function classifyHost(host) {
  const h = normalizeHost(host);
  return { host: h, realSite: !isTrapmanHost(h) };
}

export function isRealSiteHost(host) {
  return classifyHost(host).realSite;
}

export async function routeRequest({
  method = 'GET', pathname = '/', rawPath = pathname, queryString = '', headers = {},
  bodyText = '', ip = '127.0.0.1', country = '', asn = '', origin = 'https://www.pizca.me',
  host = '', store = null, nowMs, noDelay = false,
} = {}) {
  const m = String(method || 'GET').toUpperCase();
  const { host: normalizedHost, realSite } = classifyHost(host || headers.host || `www.${getTrapmanDomain()}`);
  const common = { method: m, pathname, queryString, headers, bodyText, ip, country, asn, origin, store, nowMs, noDelay };

  if (realSite) {
    if (MAZE_PORTAL_ASSETS.has(pathname) || MAZE_PORTAL_PATHS.has(pathname)) {
      return runMaze({ ...common, rawPath, mazeHost: `www.${getTrapmanDomain()}` });
    }
    if (isRealSitePath(m, pathname)) return { next: true };

    const cls = classifyPath(pathname);
    const trapId = (m !== 'GET' && m !== 'HEAD' && (pathname === '/' || pathname === '/index.html')) ? 'login' : cls.trapId;
    if (CLASSIC_TRAPS.has(trapId)) {
      return handleHoneypot({ ...common, bodyText: String(bodyText || '').slice(0, CLASSIC_BODY_LIMIT) });
    }
    return runMaze({ ...common, rawPath, mazeHost: `www.${getTrapmanDomain()}` });
  }

  return runMaze({ ...common, rawPath, mazeHost: normalizedHost });
}

async function runMaze({ method, pathname, rawPath, queryString, headers, bodyText, ip, country, asn, mazeHost, store, nowMs }) {
  const out = await handleTrapmanRequest({
    method, urlPath: rawPath, queryString, headers, bodyText, ip, host: mazeHost,
  });
  const ev = await recordMazeProbe(store, {
    method, pathname, queryString, headers, ip, country, asn, hostRole: out.mazeRole,
    mazeEvents: out.mazeEvents, nowMs,
  });
  return { next: false, status: out.status, headers: out.headers, body: out.body, mazeRole: out.mazeRole, event: ev };
}
