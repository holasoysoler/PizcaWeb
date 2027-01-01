import http from 'node:http';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getStore } from '../lib/honeypot/store.mjs';
import { routeRequest, isRealSiteHost } from '../lib/honeypot/router.mjs';
import { normalizeHost } from '../lib/honeypot/trapman.mjs';
import { notFoundPage } from '../lib/honeypot/decoys.mjs';
import publicFeedHandler from '../api/public-feed.js';
import hpLogsHandler from '../api/hp-logs.js';
import ctiReportHandler from '../api/cti-report.js';
import publicReportHandler from '../api/public-report.js';
import canaryAwsHandler from '../api/canary-aws.js';
import canaryPoolHandler from '../api/canary-pool.js';
import ctiConfigHandler from '../api/cti-config.js';
import publicCapturesHandler from '../api/public-captures.js';
import trapmanDashboardHandler from '../api/trapman-dashboard.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function safeDecode(p) { try { return decodeURIComponent(p); } catch { return p; } }

const API_HANDLERS = {
  '/api/public-feed': publicFeedHandler,
  '/api/hp-logs': hpLogsHandler,
  '/api/cti-report': ctiReportHandler,
  '/api/public-report': publicReportHandler,
  '/api/canary-aws': canaryAwsHandler,
  '/api/canary-pool': canaryPoolHandler,
  '/api/cti-config': ctiConfigHandler,
  '/api/public-captures': publicCapturesHandler,
  '/api/trapman-dashboard': trapmanDashboardHandler,
};

// Mirror vercel.json response headers locally so CSP and security headers match production.
const VERCEL_HEADER_RULES = (() => {
  try { return JSON.parse(fsSync.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers || []; }
  catch { return []; }
})();
function applyVercelHeaders(res, pathname) {
  for (const rule of VERCEL_HEADER_RULES) {
    if (rule.source === '/(.*)' || (rule.source === '/assets/(.*)' && pathname.startsWith('/assets/'))) {
      for (const h of rule.headers || []) res.setHeader(h.key, h.value);
    }
  }
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

export async function startServer({ port = Number(process.env.PORT || 4173), host = '127.0.0.1' } = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const rawPath = u.pathname;
      const pathname = safeDecode(rawPath);
      const requestHost = normalizeHost(req.headers.host || 'localhost');

      // Real API functions only on the real site host.
      if (isRealSiteHost(requestHost) && Object.hasOwn(API_HANDLERS, pathname)) {
        return API_HANDLERS[pathname](req, res);
      }

      const headers = {};
      for (let i = 0; i < req.rawHeaders.length; i += 2) {
        const k = req.rawHeaders[i].toLowerCase();
        const v = req.rawHeaders[i + 1];
        headers[k] = headers[k] ? `${headers[k]}, ${v}` : v;
      }
      const chunks = [];
      let size = 0;
      await new Promise(resolve => {
        req.on('data', c => { size += c.length; if (size <= 64 * 1024) chunks.push(c); });
        req.on('end', resolve);
        req.on('error', resolve);
      });
      const bodyText = size > 64 * 1024 ? 'x'.repeat(64 * 1024 + 1) : Buffer.concat(chunks).toString('utf8');
      const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const ip = xff || String(req.socket.remoteAddress || '127.0.0.1');
      const origin = `http://${req.headers.host || `${u.hostname}:${u.port}`}`;

      const out = await routeRequest({
        method: req.method || 'GET', pathname, rawPath, queryString: u.search.replace(/^\?/, ''),
        headers, bodyText, ip, country: headers['x-vercel-ip-country'] || '', asn: '', origin,
        host: requestHost, store: getStore(),
      });

      if (out.next) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.statusCode = 405;
          res.setHeader('Allow', 'GET, HEAD');
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Method Not Allowed\n');
          return;
        }
        // Static file serving for real public files only (never .env, .git, lib/, api/, tests/, package.json).
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const full = path.resolve(ROOT, rel);
        if (full.startsWith(ROOT + path.sep) && !rel.startsWith('.git')) {
          try {
            const data = await fs.readFile(full);
            res.statusCode = 200;
            res.setHeader('Content-Type', MIME[path.extname(full)] || 'application/octet-stream');
            applyVercelHeaders(res, pathname);
            res.end(req.method === 'HEAD' ? undefined : data);
            return;
          } catch { /* fall through to 404 */ }
        }
        const nf = notFoundPage();
        res.statusCode = nf.status;
        applyVercelHeaders(res, pathname);
        for (const [k, v] of Object.entries(nf.headers)) res.setHeader(k, v);
        res.end(req.method === 'HEAD' ? undefined : nf.body);
        return;
      }

      res.statusCode = out.status;
      applyVercelHeaders(res, pathname);
      for (const [k, v] of Object.entries(out.headers || {})) {
        if (k.toLowerCase() === 'content-length') continue;
        res.setHeader(k, v);
      }
      res.end(req.method === 'HEAD' || out.status === 204 ? undefined : out.body);
    } catch (err) {
      console.error(JSON.stringify({ msg: 'dev_server_error', error: String(err && err.message || err).slice(0, 200) }));
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Internal error');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  // Local dev URLs for the maze point back to this HTTP server.
  const actualPort = server.address().port;
  if (!process.env.TRAP_SCHEME) process.env.TRAP_SCHEME = 'http';
  process.env.TRAP_PORT = String(actualPort);
  process.env.TRAP_PUBLIC_PORT = String(actualPort);
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  startServer({ port }).then(() => {
    console.log(`pizca.me local (Vercel-equivalent routing + Trapman maze) → http://127.0.0.1:${port}`);
    console.log(`Demo con datos simulados: http://127.0.0.1:${port}/?demo=1`);
    console.log(`Maze hosts: curl -H 'Host: api.pizca.me' http://127.0.0.1:${port}/openapi.json`);
  }).catch(err => { console.error(err); process.exit(1); });
}
