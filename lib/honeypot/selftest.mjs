// Self-test marking and organic-traffic filtering.
// Events are marked selfTest=true ONLY when the request presents a valid HONEYPOT_ADMIN_TOKEN
// in X-Honeypot-Selftest (verified with timingSafeMatch in handler.mjs — never spoofable).
// Additionally, known self-test source ipHashes (e.g. our own egress IP from earlier manual tests)
// can be listed in Upstash (hp:selftest_sources) so older unflagged self-tests filter cleanly too.

const CACHE_TTL_MS = 30_000;
let cache = { store: null, at: 0, sources: [] };

export function cleanSelfTestSources(sources) {
  if (!Array.isArray(sources)) return [];
  const out = new Set();
  for (const s of sources.slice(0, 40)) {
    const v = String(s || '').trim().toLowerCase();
    if (/^[a-f0-9]{16,64}$/.test(v)) out.add(v);
  }
  return [...out].slice(0, 20);
}

export function isSelfTestEvent(ev, selfTestSources = []) {
  if (!ev || typeof ev !== 'object') return false;
  if (ev.selfTest === true) return true;
  if (!selfTestSources.length || !ev.ipHash) return false;
  const evHash = String(ev.ipHash).toLowerCase();
  // Accept both full 64-char ipHash and the 16-hex id_hash prefix exposed by /api/hp-logs.
  return selfTestSources.some(s => {
    const src = String(s).toLowerCase();
    return src.length >= 16 && (evHash.startsWith(src) || src.startsWith(evHash));
  });
}

export function applySelfTestFilter(rawEvents, { fromMs, toMs, excludeSelfTest = false, selfTestSources = [] } = {}) {
  const cleanSrc = cleanSelfTestSources(selfTestSources);
  const windowAll = (Array.isArray(rawEvents) ? rawEvents : [])
    .filter(ev => ev && typeof ev === 'object' && Number.isFinite(Number(ev.ts)) && Number(ev.ts) >= fromMs && Number(ev.ts) <= toMs);
  const selfTestsExcluded = windowAll.filter(ev => isSelfTestEvent(ev, cleanSrc)).length;
  const list = excludeSelfTest ? windowAll.filter(ev => !isSelfTestEvent(ev, cleanSrc)) : windowAll;
  return { list, selfTestsExcluded, windowTotal: windowAll.length };
}

export async function getSelfTestSources(store) {
  if (!store) return [];
  const now = Date.now();
  if (cache.store === store && now - cache.at < CACHE_TTL_MS) return cache.sources;
  let sources = [];
  try { sources = await store.getSelfTestSources(); } catch { sources = []; }
  sources = cleanSelfTestSources(sources);
  cache = { store, at: now, sources };
  return sources;
}

export async function setSelfTestSources(store, sources) {
  const clean = cleanSelfTestSources(sources);
  await store.setSelfTestSources(clean);
  cache = { store, at: Date.now(), sources: clean };
  return clean;
}

export function invalidateSelfTestCache() {
  cache = { store: null, at: 0, sources: [] };
}
