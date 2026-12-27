import http from 'node:http';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isRealSitePath } from '../lib/honeypot/detect.mjs';
import { handleHoneypot } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';
import publicFeedHandler from '../api/public-feed.js';
import hpLogsHandler from '../api/hp-logs.js';
import ctiReportHandler from '../api/cti-report.js';
import publicReportHandler from '../api/public-report.js';
import canaryAwsHandler from '../api/canary-aws.js';
import canaryPoolHandler from '../api/canary-pool.js';
import ctiConfigHandler from '../api/cti-config.js';
import publicCapturesHandler from '../api/public-captures.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function safeDecode(p) { try { return decodeURIComponent(p); } catch { return p; } }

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
      let pathname = u.pathname;
      try { pathname = decodeURIComponent(u.pathname); } catch { /* malformed % encoding */ }

      if (pathname === '/api/public-feed') {
        return publicFeedHandler(req, res);
      }
      if (pathname === '/api/hp-logs') {
        return hpLogsHandler(req, res);
      }
      if (pathname === '/api/cti-report') {
        return ctiReportHandler(req, res);
      }
      if (pathname === '/api/public-report') {
        return publicReportHandler(req, res);
      }
      if (pathname === '/api/canary-aws') {
        return canaryAwsHandler(req, res);
      }
      if (pathname === '/api/canary-pool') {
        return canaryPoolHandler(req, res);
      }
      if (pathname === '/api/cti-config') {
        return ctiConfigHandler(req, res);
      }
      if (pathname === '/api/public-captures') {
        return publicCapturesHandler(req, res);
      }

      // Static file serving for real public files only (never .env, .git, lib/, api/, tests/, package.json).
      if (isRealSitePath(req.method || 'GET', pathname)) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          return runTrap(req, res, u);
        }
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
          } catch { /* fall through */ }
        }
      }

      // Run honeypot directly (mirrors Vercel middleware without HTTP loopback overhead)
      return runTrap(req, res, u);
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain');
      res.end('Internal error');
    }
  });

  async function runTrap(req, res, u) {
    const headers = {};
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const k = req.rawHeaders[i].toLowerCase();
      const v = req.rawHeaders[i + 1];
      headers[k] = headers[k] ? `${headers[k]}, ${v}` : v;
    }
    const chunks = [];
    let size = 0;
    await new Promise(resolve => {
      req.on('data', c => { size += c.length; if (size < 64 * 1024) chunks.push(c); });
      req.on('end', resolve);
      req.on('error', resolve);
    });
    const bodyText = Buffer.concat(chunks).toString('utf8');
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = xff || String(req.socket.remoteAddress || '127.0.0.1');
    const origin = `http://${req.headers.host || `${u.hostname}:${u.port}`}`;
    const out = await handleHoneypot({
      method: req.method || 'GET', pathname: safeDecode(u.pathname), queryString: u.search.replace(/^\?/, ''),
      headers, bodyText, ip, country: headers['x-vercel-ip-country'] || '', asn: '', origin, store: getStore(),
    });
    res.statusCode = out.status;
    applyVercelHeaders(res, u.pathname);
    for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
    res.end(out.body);
  }

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  startServer({ port }).then(() => {
    console.log(`pizca.me local (Vercel-equivalent routing) → http://127.0.0.1:${port}`);
    console.log(`Demo con datos simulados: http://127.0.0.1:${port}/?demo=1`);
  }).catch(err => { console.error(err); process.exit(1); });
}
