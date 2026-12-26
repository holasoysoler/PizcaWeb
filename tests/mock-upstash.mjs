// Minimal Redis command engine exposed over Upstash's HTTP /pipeline format.
// Lets us test UpstashRestStore end-to-end over real HTTP without an external account.
import http from 'node:http';


export function startMockUpstash() {
  const strings = new Map();
  const hashes = new Map();
  const lists = new Map();
  const sets = new Map();
  const ttls = new Map();

  const H = k => hashes.get(k) || (hashes.set(k, new Map()), hashes.get(k));
  const L = k => lists.get(k) || (lists.set(k, []), lists.get(k));
  const S = k => sets.get(k) || (sets.set(k, new Set()), sets.get(k));
  const alive = k => { const exp = ttls.get(k); if (exp && exp < Date.now()) { strings.delete(k); hashes.delete(k); lists.delete(k); sets.delete(k); ttls.delete(k); return false; } return true; };
  const Hg = k => alive(k) ? H(k) : new Map();

  function run(args) {
    const cmd = String(args[0]).toUpperCase();
    const a = args.slice(1).map(String);
    switch (cmd) {
      case 'GET': return alive(a[0]) ? (strings.get(a[0]) ?? null) : null;
      case 'MGET': return a.map(k => (alive(k) ? (strings.get(k) ?? null) : null));
      case 'SET': {
        if (a[2] && a[2].toUpperCase() === 'NX' && strings.has(a[0])) return null;
        strings.set(a[0], a[1]);
        const exIdx = a.findIndex(x => x.toUpperCase() === 'EX');
        if (exIdx >= 0) ttls.set(a[0], Date.now() + Number(a[exIdx + 1]) * 1000);
        return 'OK';
      }
      case 'EXPIRE': ttls.set(a[0], Date.now() + Number(a[1]) * 1000); return 1;
      case 'HINCRBY': {
        const h = Hg(a[0]);
        const next = (Number(h.get(a[1])) || 0) + Number(a[2]);
        h.set(a[1], String(next));
        hashes.set(a[0], h);
        return next;
      }
      case 'HSET': {
        const h = Hg(a[0]);
        for (let i = 1; i + 1 < a.length; i += 2) h.set(a[i], a[i + 1]);
        hashes.set(a[0], h);
        return 1;
      }
      case 'HGETALL': {
        const out = [];
        for (const [k, v] of Hg(a[0])) out.push(k, v); // Upstash REST returns flat array!
        return out;
      }
      case 'HMGET': return a.slice(1).map(f => Hg(a[0]).get(f) ?? null);
      case 'LPUSH': {
        const l = L(a[0]);
        for (let i = a.length - 1; i >= 1; i--) l.unshift(a[i]);
        return l.length;
      }
      case 'LTRIM': {
        const l = L(a[0]);
        const n = Number(a[2]) + 1;
        lists.set(a[0], l.slice(0, n));
        return 'OK';
      }
      case 'LRANGE': {
        const l = L(a[0]);
        const start = Number(a[1]), stop = Number(a[2]);
        return stop < 0 ? l.slice(start) : l.slice(start, stop + 1);
      }
      case 'SADD': {
        const s = S(a[0]);
        for (let i = 1; i < a.length; i++) s.add(a[i]);
        return a.length - 1;
      }
      case 'SCARD': return S(a[0]).size;
      default: return { __error: `unsupported command ${cmd}` };
    }
  }

  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      try {
        const parsed = JSON.parse(body || '[]');
        if (req.url === '/pipeline') {
          res.end(JSON.stringify(parsed.map(args => {
            const r = run(args);
            return r && typeof r === 'object' && r.__error ? { error: r.__error } : { result: r };
          })));
        } else {
          const r = run(parsed);
          res.end(JSON.stringify(r && typeof r === 'object' && r.__error ? { error: r.__error } : { result: r }));
        }
      } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: String(e) })); }
    });
  });

  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({ url: `http://127.0.0.1:${port}`, close: () => new Promise(r => server.close(r)) });
    });
  });
}
