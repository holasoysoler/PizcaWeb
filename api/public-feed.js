import { buildPublicFeed } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'method_not_allowed' }));
    return;
  }
  try {
    // Uses 8s warm-instance cache in addition to Vercel CDN s-maxage=15 to protect Upstash quota.
    const data = await buildPublicFeed(getStore());
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    // CDN caches for 15s so hundreds of open landing tabs cause minimal function/KV traffic.
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=30');
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'feed_unavailable' }));
  }
}
