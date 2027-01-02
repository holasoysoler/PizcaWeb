import { next } from '@vercel/functions';
import { routeRequest, isRealSiteHost } from './lib/honeypot/router.mjs';
import { getStore } from './lib/honeypot/store.mjs';
import { notFoundPage } from './lib/honeypot/decoys.mjs';
import { REAL_API_PATHS } from './lib/honeypot/detect.mjs';

export const config = {
  runtime: 'nodejs',
  // Real static assets keep bypassing middleware; /assets/site.css, /assets/app.js (Trapman
  // portal), /.well-known/agent.json (Trapman agent card) and /api/* (real endpoints pass
  // through in the router, everything else is maze) now reach the router.
  matcher: ['/((?!assets/(?:css|js|fonts|img)/).*)'],
};

const HOP_BY_HOP = new Set(['content-length', 'connection', 'transfer-encoding', 'keep-alive', 'upgrade']);

export default async function middleware(request) {
  const url = new URL(request.url);
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { /* keep raw on malformed encoding */ }

  const rawHeaders = {};
  request.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    rawHeaders[k] = rawHeaders[k] ? `${rawHeaders[k]}, ${value}` : value;
  });

  const host = rawHeaders['host'] || url.host;
  // Real serverless functions must receive the untouched request (including its body).
  if (isRealSiteHost(host) && REAL_API_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))) {
    return next();
  }
  const xff = rawHeaders['x-forwarded-for'] || '';
  const ip = (xff ? xff.split(',')[0].trim() : rawHeaders['x-real-ip']) || '127.0.0.1';
  const country = rawHeaders['x-vercel-ip-country'] || rawHeaders['cf-ipcountry'] || '';
  const asn = rawHeaders['x-vercel-ip-asn'] || rawHeaders['cf-asn'] || '';

  let bodyText = '';
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // 64 KiB + 1 byte is enough for Trapman's 413; classic decoys slice to 8 KiB themselves.
    bodyText = await request.text().then(t => t.slice(0, 64 * 1024 + 1)).catch(() => '');
  }

  try {
    const out = await routeRequest({
      method: request.method, pathname, rawPath: url.pathname,
      queryString: url.search.replace(/^\?/, ''), headers: rawHeaders, bodyText,
      ip, country, asn, origin: url.origin, host, store: getStore(),
    });
    if (out.next) return next();
    const headers = {};
    for (const [k, v] of Object.entries(out.headers || {})) {
      if (v === undefined || v === null || HOP_BY_HOP.has(k.toLowerCase())) continue;
      headers[k] = v;
    }
    return new Response(out.body ?? null, { status: out.status, headers });
  } catch (err) {
    console.error(JSON.stringify({ msg: 'hp_error', error: String(err && err.message || err).slice(0, 200) }));
    const nf = notFoundPage();
    return new Response(nf.body, { status: nf.status, headers: nf.headers });
  }
}
