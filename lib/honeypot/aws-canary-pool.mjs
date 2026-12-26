// Store-backed AWS Canarytokens pool (persisted in Upstash key hp:aws_pool, never in git).
// Populated via scripts/generate-aws-canary-pool.mjs through the admin endpoint /api/canary-pool.
// Only sanitized public decoy key fields are stored; manage auth_tokens are never accepted here.

const POOL_TTL_CACHE_MS = 60_000; // 60s in-memory cache per warm instance limits Upstash reads
let cache = { store: null, at: 0, pool: [] };

export function sanitizePool(pool) {
  if (!Array.isArray(pool)) return [];
  const out = [];
  for (const item of pool.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const token = String(item.token || '').trim();
    const accessKeyId = String(item.accessKeyId || '').trim();
    const secretAccessKey = String(item.secretAccessKey || '').trim();
    if (!/^[A-Za-z0-9_-]{10,80}$/.test(token)) continue;
    if (!/^AKIA[A-Z0-9]{16}$/.test(accessKeyId)) continue;
    if (!/^[A-Za-z0-9/+=]{20,64}$/.test(secretAccessKey)) continue;
    out.push({
      poolId: String(item.poolId || `awspool-${out.length + 1}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || `awspool-${out.length + 1}`,
      token,
      accessKeyId,
      secretAccessKey,
    });
  }
  return out;
}

export async function getAwsPool(store) {
  if (!store) return [];
  const now = Date.now();
  if (cache.store === store && now - cache.at < POOL_TTL_CACHE_MS) return cache.pool;
  let pool = [];
  try { pool = await store.getAwsPool(); } catch { pool = []; }
  if (!Array.isArray(pool)) pool = [];
  cache = { store, at: now, pool };
  return pool;
}

export async function setAwsPool(store, pool) {
  const clean = sanitizePool(pool);
  await store.setAwsPool(clean);
  cache = { store, at: Date.now(), pool: clean };
  return clean;
}

export function invalidateAwsPoolCache() {
  cache = { store: null, at: 0, pool: [] };
}
