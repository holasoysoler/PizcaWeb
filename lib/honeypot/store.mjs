// Persistence for honeypot aggregates, recent captures, per-IP scoring state and canary tokens.
// Two interchangeable backends:
//  - MemoryStore: zero config, per-instance memory (default without env vars and local dev).
//  - UpstashRestStore: Vercel KV / Upstash Redis over plain HTTPS pipeline fetch (free tier),
//    with a write-through MemoryStore mirror so a Redis outage or rate-limit never breaks /.

const MAX_EVENTS = 2000;
export const MAX_MAZE_TRACES = 1500;
const MAZE_TRACE_KEY = 'hp:tm_events';

function defaultPrior() {
  return { baselineAt: 0, baitUAs: {}, hits: 0, recentTs: [], docker: null };
}

export function dayKeyUTC(ts) {
  const d = new Date(ts);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

// Mon=0 .. Sun=6 from epoch day (1970-01-01 was Thursday).
export function heatCell(ts) {
  const dayIdx = Math.floor(ts / 86_400_000);
  const dow = ((dayIdx + 3) % 7 + 7) % 7;
  const hour = Math.floor(ts / 3_600_000) % 24;
  return `${dow}_${hour}`;
}

export function trapBucket(ev) {
  if (ev.outcome === 'HONEYTOKEN' || ev.trapId === 'canary') return 'canary';
  if (ev.isMaze) return 'maze';
  if (['env', 'git', 'docker', 'creds', 'login'].includes(ev.trapId)) return ev.trapId;
  return 'other';
}

export class MemoryStore {
  constructor() {
    this.kind = 'memory';
    this.persistent = false;
    this.ips = new Map();
    this.tokens = new Map();
    this.events = [];
    this.mazeEvents = [];
    this.stats = { probes: 0, baseline: 0, secret_hits: 0, bait_hits: 0, maze_tarpit: 0, canaries: 0, tarpit_ms: 0, artex: 0 };
    this.dailyProbes = {};
    this.dailyArtex = {};
    this.dailyCanary = {};
    this.heat = {};
    this.uas = {};
    this.uaFamilies = {};
    this.traps = {};
    this.sources = new Set();
    this.sourcesArtex = new Set();
    this.countries = new Set();
    this.dailySources = new Map();
    this.awsPool = [];
  }

  async getAwsPool() { return this.awsPool.map(x => ({ ...x })); }
  async setAwsPool(pool) { this.awsPool = (pool || []).map(x => ({ ...x })); }
  async getSelfTestSources() { return (this.selfTestSources || []).slice(); }
  async setSelfTestSources(list) { this.selfTestSources = (list || []).slice(); }

  async findTokensInText(text) {
    const segs = [...new Set(String(text || '').toLowerCase().split(/[^a-f0-9]+/).filter(s => s.length === 12 || s.length === 22))].slice(0, 25);
    const out = [];
    for (const s of segs) {
      for (const [token, meta] of this.tokens) {
        if (token === s || token.startsWith(s)) { out.push({ token, ...meta }); break; }
      }
    }
    return out;
  }

  async getIpState(ipHash) {
    const v = this.ips.get(ipHash);
    return v ? JSON.parse(JSON.stringify(v)) : defaultPrior();
  }

  async saveIpState(ipHash, state) {
    if (this.ips.size > 10_000 && !this.ips.has(ipHash)) {
      const first = this.ips.keys().next().value;
      this.ips.delete(first);
    }
    this.ips.set(ipHash, JSON.parse(JSON.stringify(state)));
  }

  async putToken(token, meta) {
    this.tokens.set(token, { ...meta, createdAt: meta.createdAt || Date.now() });
    if (this.tokens.size > 20_000) this.tokens.delete(this.tokens.keys().next().value);
  }

  async getToken(token) {
    return this.tokens.get(token) || null;
  }

  async recordMazeTrace(record) {
    this.mazeEvents.unshift(record);
    if (this.mazeEvents.length > MAX_MAZE_TRACES) this.mazeEvents.length = MAX_MAZE_TRACES;
  }

  // Oldest first, so a Telemetry replay can apply them like the upstream event log.
  async getMazeTraces(limit = MAX_MAZE_TRACES) {
    const n = Math.max(1, Math.min(MAX_MAZE_TRACES, Number(limit) || MAX_MAZE_TRACES));
    return this.mazeEvents.slice(0, n).reverse();
  }

  async resetTelemetry() {
    this.events = [];
    this.mazeEvents = [];
    this.stats = { probes: 0, baseline: 0, secret_hits: 0, bait_hits: 0, maze_tarpit: 0, canaries: 0, tarpit_ms: 0, artex: 0 };
    this.ips.clear();
    this.tokens.clear();
    this.dailyProbes = {};
    this.dailyArtex = {};
    this.dailyCanary = {};
    this.heat = {};
    this.uas = {};
    this.uaFamilies = {};
    this.traps = {};
    this.sources.clear();
    this.sourcesArtex.clear();
    this.countries.clear();
    this.dailySources.clear();
  }

  async recordEvent(ev) {
    const s = this.stats;
    s.probes += 1;
    if (ev.isBaseline) s.baseline += 1;
    if (ev.isSecretHit) s.secret_hits += 1;
    if (ev.isBait) s.bait_hits += 1;
    if (ev.isMaze || ev.isTarpit) s.maze_tarpit += 1;
    if (ev.isCanary) s.canaries += 1;
    if (ev.tarpitMs) s.tarpit_ms += ev.tarpitMs;
    if (ev.isArtex) s.artex += 1;

    const dk = ev.dayKey || dayKeyUTC(ev.ts);
    this.dailyProbes[dk] = (this.dailyProbes[dk] || 0) + 1;
    if (ev.isArtex) this.dailyArtex[dk] = (this.dailyArtex[dk] || 0) + 1;
    if (ev.isCanary) this.dailyCanary[dk] = (this.dailyCanary[dk] || 0) + 1;
    const hc = ev.heatKey || heatCell(ev.ts);
    this.heat[hc] = (this.heat[hc] || 0) + 1;
    this.uas[ev.uaShort] = (this.uas[ev.uaShort] || 0) + 1;
    this.uaFamilies[ev.uaShort] = ev.family;
    const tb = trapBucket(ev);
    this.traps[tb] = (this.traps[tb] || 0) + 1;
    this.sources.add(ev.ipHash);
    const set = this.dailySources.get(dk) || new Set();
    set.add(ev.ipHash);
    this.dailySources.set(dk, set);
    if (this.dailySources.size > 45) this.dailySources.delete(this.dailySources.keys().next().value);
    if (ev.isArtex) this.sourcesArtex.add(ev.ipHash);
    if (ev.country) this.countries.add(ev.country);

    this.events.unshift(ev);
    if (this.events.length > MAX_EVENTS) this.events.length = MAX_EVENTS;
  }

  async getAggregates() {
    return {
      kind: this.kind,
      persistent: this.persistent,
      stats: { ...this.stats },
      dailyProbes: { ...this.dailyProbes },
      dailyArtex: { ...this.dailyArtex },
      dailyCanary: { ...this.dailyCanary },
      heat: { ...this.heat },
      uas: { ...this.uas },
      uaFamilies: { ...this.uaFamilies },
      traps: { ...this.traps },
      sourceCount: this.sources.size,
      artexSourceCount: this.sourcesArtex.size,
      countryCount: this.countries.size,
      dailySourceCounts: Object.fromEntries([...this.dailySources.entries()].map(([k, s]) => [k, s.size])),
      events: this.events.slice(0, MAX_EVENTS),
    };
  }
}

// Convert Upstash HGETALL flat array ["k","v","k2","v2"] (or plain object) into an object.
function toHashObj(res) {
  if (!res) return {};
  if (!Array.isArray(res)) return { ...res };
  const out = {};
  for (let i = 0; i + 1 < res.length; i += 2) out[String(res[i])] = res[i + 1];
  return out;
}

export class UpstashRestStore {
  constructor({ url, token, fetchImpl = fetch }) {
    this.url = url.replace(/\/+$/, '');
    this.token = token;
    this.fetch = fetchImpl;
    this.kind = 'upstash';
    this.persistent = true;
    this.mirror = new MemoryStore();
    this.mirror.persistent = true;
  }

  async pipeline(cmds) {
    if (!cmds.length) return [];
    const res = await this.fetch(`${this.url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds),
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const body = await res.json();
    if (!Array.isArray(body)) throw new Error('Invalid Upstash pipeline response');
    for (const item of body) if (item && item.error) throw new Error(`Upstash command error: ${item.error}`);
    return body.map(i => i.result);
  }

  async getAwsPool() {
    try {
      const [raw] = await this.pipeline([['GET', 'hp:aws_pool']]);
      if (raw) {
        const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(arr)) return arr;
      }
    } catch { /* fall back to mirror */ }
    return this.mirror.getAwsPool();
  }

  async setAwsPool(pool) {
    await this.mirror.setAwsPool(pool);
    await this.pipeline([['SET', 'hp:aws_pool', JSON.stringify(pool)]]);
  }

  async getSelfTestSources() {
    try {
      const [raw] = await this.pipeline([['GET', 'hp:selftest_sources']]);
      if (raw) {
        const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(arr)) return arr;
      }
    } catch { /* fall back to mirror */ }
    return this.mirror.getSelfTestSources();
  }

  async setSelfTestSources(list) {
    await this.mirror.setSelfTestSources(list);
    await this.pipeline([['SET', 'hp:selftest_sources', JSON.stringify(list)]]);
  }

  async getIpState(ipHash) {
    try {
      const [raw] = await this.pipeline([['GET', `hp:ip:${ipHash}`]]);
      if (!raw) return this.mirror.getIpState(ipHash);
      const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return { ...defaultPrior(), ...obj };
    } catch {
      return this.mirror.getIpState(ipHash);
    }
  }

  async saveIpState(ipHash, state) {
    await this.mirror.saveIpState(ipHash, state);
    try {
      await this.pipeline([['SET', `hp:ip:${ipHash}`, JSON.stringify(state), 'EX', '86400']]);
    } catch { /* mirror already updated */ }
  }

  async putToken(token, meta) {
    const full = { ...meta, token, createdAt: meta.createdAt || Date.now() };
    await this.mirror.putToken(token, full);
    try {
      // Individual keys with 30d TTL: expired canary tokens stop matching and memory stays bounded.
      await this.pipeline([
        ['SET', `hp:tok:${token}`, JSON.stringify(full), 'EX', '2592000'],
        ['SET', `hp:tag:${token.slice(0, 12)}`, JSON.stringify(full), 'EX', '2592000'],
      ]);
    } catch { /* mirror already updated */ }
  }

  async getToken(token) {
    try {
      const [raw] = await this.pipeline([['GET', `hp:tok:${token}`]]);
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch { /* fall back */ }
    return this.mirror.getToken(token);
  }

  async findTokensInText(text) {
    const segs = [...new Set(String(text || '').toLowerCase().split(/[^a-f0-9]+/).filter(s => s.length === 12 || s.length === 22))].slice(0, 25);
    if (!segs.length) return [];
    try {
      const keys = segs.map(s => (s.length === 22 ? `hp:tok:${s}` : `hp:tag:${s}`));
      const [res] = await this.pipeline([['MGET', ...keys]]);
      const out = [];
      if (Array.isArray(res)) {
        for (const v of res) {
          if (!v) continue;
          const meta = typeof v === 'string' ? JSON.parse(v) : v;
          out.push(meta);
        }
      }
      return out;
    } catch { /* fall back to mirror */ }
    return this.mirror.findTokensInText(text);
  }

  async resetTelemetry() {
    const keys = [
      'hp:events', MAZE_TRACE_KEY, 'hp:stats', 'hp:daily_probes', 'hp:daily_artex',
      'hp:daily_canary', 'hp:heat', 'hp:uas', 'hp:uafam', 'hp:traps',
      'hp:sources', 'hp:sources_artex', 'hp:countries', 'hp:selftest_sources',
    ];
    // Remove per-IP, per-day and per-token state via SCAN (no KEYS blocking).
    for (const pattern of ['hp:ip:*', 'hp:ds:*', 'hp:tok:*']) {
      let cursor = '0';
      do {
        const [res] = await this.pipeline([['SCAN', cursor, 'MATCH', pattern, 'COUNT', '200']]);
        if (!Array.isArray(res)) break;
        cursor = String(res[0]);
        const found = Array.isArray(res[1]) ? res[1] : [];
        if (found.length) await this.pipeline([['DEL', ...found]]);
      } while (cursor !== '0');
    }
    await this.pipeline([['DEL', ...keys]]);
    await this.mirror.resetTelemetry();
  }

  async recordMazeTrace(record) {
    await this.mirror.recordMazeTrace(record);
    try {
      await this.pipeline([
        ['LPUSH', MAZE_TRACE_KEY, JSON.stringify(record)],
        ['LTRIM', MAZE_TRACE_KEY, '0', String(MAX_MAZE_TRACES - 1)],
      ]);
    } catch { /* mirror already recorded */ }
  }

  async getMazeTraces(limit = MAX_MAZE_TRACES) {
    const n = Math.max(1, Math.min(MAX_MAZE_TRACES, Number(limit) || MAX_MAZE_TRACES));
    try {
      const [raw] = await this.pipeline([['LRANGE', MAZE_TRACE_KEY, '0', String(n - 1)]]);
      if (Array.isArray(raw)) {
        return raw.map(s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch { return null; } }).filter(Boolean).reverse();
      }
    } catch { /* fall back to mirror */ }
    return this.mirror.getMazeTraces(n);
  }

  async recordEvent(ev) {
    await this.mirror.recordEvent(ev);
    const cmds = [];
    const incStat = (field, amount) => { if (amount) cmds.push(['HINCRBY', 'hp:stats', field, String(amount)]); };
    incStat('probes', 1);
    incStat('baseline', ev.isBaseline ? 1 : 0);
    incStat('secret_hits', ev.isSecretHit ? 1 : 0);
    incStat('bait_hits', ev.isBait ? 1 : 0);
    incStat('maze_tarpit', (ev.isMaze || ev.isTarpit) ? 1 : 0);
    incStat('canaries', ev.isCanary ? 1 : 0);
    incStat('tarpit_ms', ev.tarpitMs || 0);
    incStat('artex', ev.isArtex ? 1 : 0);

    const dk = ev.dayKey || dayKeyUTC(ev.ts);
    cmds.push(['HINCRBY', 'hp:daily_probes', dk, '1']);
    if (ev.isArtex) cmds.push(['HINCRBY', 'hp:daily_artex', dk, '1']);
    if (ev.isCanary) cmds.push(['HINCRBY', 'hp:daily_canary', dk, '1']);
    cmds.push(['HINCRBY', 'hp:heat', ev.heatKey || heatCell(ev.ts), '1']);
    cmds.push(['HINCRBY', 'hp:uas', ev.uaShort.slice(0, 60), '1']);
    cmds.push(['HSET', 'hp:uafam', ev.uaShort.slice(0, 60), String(ev.family || '').slice(0, 40)]);
    cmds.push(['HINCRBY', 'hp:traps', trapBucket(ev), '1']);
    cmds.push(['SADD', 'hp:sources', ev.ipHash]);
    cmds.push(['SADD', `hp:ds:${dk}`, ev.ipHash], ['EXPIRE', `hp:ds:${dk}`, '3024000']);
    if (ev.isArtex) cmds.push(['SADD', 'hp:sources_artex', ev.ipHash]);
    if (ev.country) cmds.push(['SADD', 'hp:countries', ev.country.slice(0, 2)]);
    cmds.push(['LPUSH', 'hp:events', JSON.stringify(ev)]);
    cmds.push(['LTRIM', 'hp:events', '0', String(MAX_EVENTS - 1)]);
    try {
      await this.pipeline(cmds);
    } catch { /* mirror already recorded */ }
  }

  async getAggregates() {
    try {
      const res = await this.pipeline([
        ['HGETALL', 'hp:stats'],
        ['HGETALL', 'hp:daily_probes'],
        ['HGETALL', 'hp:daily_artex'],
        ['HGETALL', 'hp:daily_canary'],
        ['HGETALL', 'hp:heat'],
        ['HGETALL', 'hp:uas'],
        ['HGETALL', 'hp:uafam'],
        ['HGETALL', 'hp:traps'],
        ['SCARD', 'hp:sources'],
        ['SCARD', 'hp:sources_artex'],
        ['SCARD', 'hp:countries'],
        ['LRANGE', 'hp:events', '0', String(MAX_EVENTS - 1)],
        ...Array.from({ length: 14 }, (_, i) => {
          const dk = dayKeyUTC(Date.now() - (13 - i) * 86_400_000);
          return ['SCARD', `hp:ds:${dk}`];
        }),
      ]);
      const statsRaw = toHashObj(res[0]);
      const numMap = h => { const out = {}; for (const [k, v] of Object.entries(h)) out[k] = Number(v) || 0; return out; };
      const stats = { ...this.mirror.stats };
      for (const k of Object.keys(stats)) stats[k] = Number(statsRaw[k] || 0);
      const events = (Array.isArray(res[11]) ? res[11] : []).map(s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch { return null; } }).filter(Boolean);
      return {
        kind: this.kind,
        persistent: true,
        stats,
        dailyProbes: numMap(toHashObj(res[1])),
        dailyArtex: numMap(toHashObj(res[2])),
        dailyCanary: numMap(toHashObj(res[3])),
        heat: numMap(toHashObj(res[4])),
        uas: numMap(toHashObj(res[5])),
        uaFamilies: toHashObj(res[6]),
        traps: numMap(toHashObj(res[7])),
        sourceCount: Number(res[8] || 0),
        artexSourceCount: Number(res[9] || 0),
        countryCount: Number(res[10] || 0),
        dailySourceCounts: Object.fromEntries(Array.from({ length: 14 }, (_, i) => {
          const dk = dayKeyUTC(Date.now() - (13 - i) * 86_400_000);
          return [dk, Number(res[12 + i] || 0)];
        })),
        events,
      };
    } catch {
      return this.mirror.getAggregates();
    }
  }
}

// Module-level singleton shared by warm serverless invocations.
let sharedStore = null;

export function getStore() {
  if (sharedStore) return sharedStore;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  sharedStore = url && token ? new UpstashRestStore({ url, token }) : new MemoryStore();
  return sharedStore;
}

// For tests: reset or inject store instance.
export function setStoreForTests(store) {
  sharedStore = store;
}
