import { next } from '@vercel/functions';
import { isRealSitePath } from './lib/honeypot/detect.mjs';
import { handleHoneypot } from './lib/honeypot/handler.mjs';
import { getStore } from './lib/honeypot/store.mjs';
import { notFoundPage } from './lib/honeypot/decoys.mjs';

export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!assets/|\\.well-known/|api/).*)'],
};

export default async function middleware(request) {
  const url = new URL(request.url);
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { /* keep raw on malformed encoding */ }

  if (isRealSitePath(request.method, pathname)) {
    return next();
  }

  const rawHeaders = {};
  request.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    rawHeaders[k] = rawHeaders[k] ? `${rawHeaders[k]}, ${value}` : value;
  });

  const xff = rawHeaders['x-forwarded-for'] || '';
  const ip = (xff ? xff.split(',')[0].trim() : rawHeaders['x-real-ip']) || '127.0.0.1';
  const country = rawHeaders['x-vercel-ip-country'] || rawHeaders['cf-ipcountry'] || '';
  const asn = rawHeaders['x-vercel-ip-asn'] || rawHeaders['cf-asn'] || '';

  let bodyText = '';
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    bodyText = await request.text().then(t => t.slice(0, 8192)).catch(() => '');
  }

  try {
    const out = await handleHoneypot({
      method: request.method, pathname, queryString: url.search.replace(/^\?/, ''),
      headers: rawHeaders, bodyText, ip, country, asn, origin: url.origin, store: getStore(),
    });
    return new Response(out.body, { status: out.status, headers: out.headers });
  } catch (err) {
    console.error(JSON.stringify({ msg: 'hp_error', error: String(err && err.message || err).slice(0, 200) }));
    const nf = notFoundPage();
    return new Response(nf.body, { status: nf.status, headers: nf.headers });
  }
}
