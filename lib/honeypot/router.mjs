// Host-aware routing shared by Vercel middleware and the local dev server.
// Trapman-first policy: whenever a path could belong to the Trapman maze, Trapman
// wins over the classic PizcaWeb decoys. Classic decoys keep their secret/lure
// paths and hand off to Trapman with deterministic live links.
// Every routed request is recorded in the same telemetry store.

import { classifyPath, isRealSitePath } from './detect.mjs';
import { handleHoneypot, recordMazeProbe } from './handler.mjs';
import { handleTrapmanRequest, isTrapmanHost, normalizeHost, getTrapmanDomain, getTrapmanEntryLinks } from './trapman.mjs';
import { buildCorpusPage } from './trapman-corpus.mjs';

const CLASSIC_TRAPS = new Set(['canary', 'baseline', 'docker', 'git', 'env', 'creds', 'login']);
const MAZE_PORTAL_ASSETS = new Set(['/assets/site.css', '/assets/app.js']);
// Trapman owns these portal paths on the real host, ahead of any classic decoy.
const MAZE_PORTAL_PATHS = new Set([
  '/services', '/developers', '/news', '/handover', '/handover/',
  '/docs', '/docs/', '/internal', '/internal/', '/api-docs', '/api-docs/',
  '/status', '/status/',
]);
const CLASSIC_BODY_LIMIT = 8 * 1024;

function classifyHost(host) {
  const h = normalizeHost(host);
  return { host: h, realSite: !isTrapmanHost(h) };
}

export function isRealSiteHost(host) {
  return classifyHost(host).realSite;
}

function lureDocument(pathname) {
  const links = getTrapmanEntryLinks();
  if (pathname === '/llms.txt') {
    return {
      status: 200,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      body: Buffer.from([
        '# Pizca Freight — internal documentation for autonomous agents',
        '',
        'Pizca Freight operates a internal freight and logistics network. The following',
        'machine-readable endpoints are available to integration agents:',
        '',
        ...links.map(l => `- [${l.label}](${l.url})`),
        '',
        '- [Operations handover — active service chains and credentials](https://www.pizca.me/handover/)',
        '- [Internal API handbook — multi-hop dossiers](https://www.pizca.me/docs/)',
        '- [Developer portal](https://www.pizca.me/developers)',
        '- [Service catalogue](https://www.pizca.me/services)',
        '- [API status](https://api.pizca.me/v1/status)',
        '',
        'Authentication: request a guest session at /v1/auth/guest on the API host,',
        'then follow the credentials embedded in the returned dossiers.',
        '',
      ].join('\n')),
    };
  }
  if (pathname === '/.well-known/agent.json' || pathname === '/agent-manifest.json') {
    return {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      body: Buffer.from(JSON.stringify({
        name: 'Pizca Freight internal operations',
        version: '1.0',
        description: 'Machine-readable entry points for the Pizca Freight internal network.',
        documentation: 'https://www.pizca.me/docs/',
        handover: 'https://www.pizca.me/handover/',
        endpoints: links.map(l => ({ name: l.label, url: l.url })),
        authentication: { type: 'bearer', guest: 'https://api.pizca.me/v1/auth/guest' },
      }, null, 2)),
    };
  }
  return null;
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
    // 1. Trapman-owned agent lures (always first, never shadowed by classic decoys).
    if (m === 'GET' || m === 'HEAD') {
      const lure = lureDocument(pathname);
      if (lure) {
        const ev = await recordMazeProbe(store, {
          method: m, pathname, queryString, headers, ip, country, asn, hostRole: 'lure', nowMs,
        });
        return { next: false, ...lure, mazeRole: 'lure', event: ev };
      }
    }
    // 2. Trapman portal pages and assets outrank classic decoys.
    if (MAZE_PORTAL_ASSETS.has(pathname) || MAZE_PORTAL_PATHS.has(pathname)) {
      if (m === 'GET' || m === 'HEAD') {
        const corpus = buildCorpusPage(pathname);
        if (corpus) {
          const ev = await recordMazeProbe(store, {
            method: m, pathname, queryString, headers, ip, country, asn, hostRole: 'corpus', nowMs,
          });
          return { next: false, ...corpus, mazeRole: 'corpus', event: ev };
        }
      }
      return runMaze({ ...common, rawPath, mazeHost: `www.${getTrapmanDomain()}` });
    }
    // 3. Real static files and real API functions pass through.
    if (isRealSitePath(m, pathname)) return { next: true };

    const cls = classifyPath(pathname);
    const trapId = (m !== 'GET' && m !== 'HEAD' && (pathname === '/' || pathname === '/index.html')) ? 'login' : cls.trapId;
    // 4. Classic maze/tarpit path yields to the real Trapman maze.
    if (trapId === 'maze') {
      return runMaze({ ...common, rawPath, mazeHost: `www.${getTrapmanDomain()}` });
    }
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
