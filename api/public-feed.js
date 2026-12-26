import { buildPublicFeed } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

export default async function handler(req, res) {
  try {
    const data = await buildPublicFeed(getStore(), { forceFresh: true });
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
