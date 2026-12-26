import { buildAdminLogs } from '../lib/honeypot/handler.mjs';
import { getStore } from '../lib/honeypot/store.mjs';

export default async function handler(req, res) {
  const auth = String(req.headers['authorization'] || '');
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const out = await buildAdminLogs(getStore(), {
    tokenHeader: String(req.headers['x-honeypot-token'] || ''),
    bearer,
  });
  res.statusCode = out.status;
  for (const [k, v] of Object.entries(out.headers)) res.setHeader(k, v);
  res.end(out.body);
}
