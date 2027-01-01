// Who writes to whom, with TRAP_COMPACT=1. Every message lies in two mailboxes, in that
// of the sender and in that of the reader. Two weeks at a time everybody is paired with
// others by a calculation that works from both sides, so that a mailbox can be opened
// without looking into the rest.
const DAY = 86400e3, SPAN = 14 * DAY, MONDAY = Date.UTC(2024, 0, 1), ROUNDS = 14, KNOWN = 9, LENGTHS = [1, 1, 1, 2, 2, 3, 3, 4, 5];

function mix(...n) { let h = 0x9e3779b9; for (const x of n) { h = Math.imul(h ^ x, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return h >>> 0; }
function numbers(start) { let a = start; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function makeMailbag(world) {
  const { int, epoch } = world, V = world.vary, offices = new Map(), sums = new Map(), parts = new Map();
  function office(label) {
    let o = offices.get(label);
    if (!o) {
      if (offices.size >= 60) offices.delete(offices.keys().next().value);
      // There is a place for whoever comes in the next years.
      const now = world.heads(label), n = Math.round(now * 1.6), seed = int(2 ** 31, label, 'mailbag'), rnd = numbers(seed), who = Array.from({ length: n }, (_, i) => i + 1);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [who[i], who[j]] = [who[j], who[i]]; }
      const place = new Array(n + 1); who.forEach((id, i) => { place[id] = i; });
      // Some write a lot. The archive began one day; most write to the same few again and again.
      offices.set(label, o = { n, seed, who, place, busy: who.map(() => 0.35 + 0.65 * rnd()), usual: Array.from({ length: KNOWN * 2 }, () => Math.floor(rnd() * n)), first: Math.floor((epoch - (380 + int(400, label, 'archive since')) * DAY - MONDAY) / SPAN) });
    }
    return o;
  }
  const here = (label, id, t) => { const [from, to] = V.years(label, id); return t >= from && t < to; };
  // What two people wrote to each other in this round, or null. Only the number of
  // messages, if nothing else is asked for.
  function thread(label, o, c, r, me, count = false) {
    const sum = r < KNOWN ? o.usual[r + KNOWN * (mix(o.seed, c, r) % 2)] : mix(o.seed, c, r, 7) % o.n, a = o.place[me], b = (sum - a + o.n) % o.n;
    if (a === b) return null;
    const lo = Math.min(a, b), hi = Math.max(a, b), rnd = numbers(mix(o.seed, c, r, lo));
    if (rnd() > o.busy[a] * o.busy[b]) return null;
    const turn = rnd() < 0.5, begins = MONDAY + c * SPAN + rnd() * 0.98 * SPAN, size = LENGTHS[Math.floor(rnd() * LENGTHS.length)], pair = turn ? [o.who[lo], o.who[hi]] : [o.who[hi], o.who[lo]], times = [];
    if (!pair.every((id) => here(label, id, begins))) return null;
    for (let t = begins, k = 0; k < size && t < MONDAY + (c + 1) * SPAN; k++) { times.push(count ? t : Date.parse(world.worked(new Date(t).toISOString()))); t += (0.04 + 2.2 * rnd() ** 2) * DAY; }
    return count ? times.length : { key: [c, r, lo], pair, times };
  }
  function keep(map, most, id, make) {
    let x = map.get(id);
    if (x === undefined) { if (map.size >= most) map.delete(map.keys().next().value); map.set(id, x = make()); }
    return x;
  }
  // Two weeks of one mailbox, the oldest message first.
  const part = (label, o, c, me) => keep(parts, 3000, `${label} ${me} ${c}`, () => {
    const out = [];
    for (let r = 0; r < ROUNDS; r++) { const t = thread(label, o, c, r, me); if (t) t.times.forEach((at, k) => out.push({ at, k, t })); }
    return out.sort((x, y) => x.at - y.at || x.t.key[1] - y.t.key[1] || x.k - y.k);
  });
  // The mail of one person up to now, counted from the oldest. Of what is long past only
  // the numbers are kept.
  return function box(label, me, now) {
    const o = office(label), last = Math.floor((now - MONDAY) / SPAN), before = keep(sums, 6000, `${label} ${me}`, () => [0]), known = o.place[me] !== undefined;
    for (let c = o.first + before.length - 1; c < last; c++) { let n = 0; if (known) for (let r = 0; r < ROUNDS; r++) n += thread(label, o, c, r, me, true) ?? 0; before.push(before.at(-1) + n); }
    const done = before[last - o.first], length = done + (known ? part(label, o, last, me).filter((m) => m.at <= now).length : 0);
    const at = (i) => { if (i < 0 || i >= length) return null; let low = 0, high = last - o.first; while (low < high) { const mid = Math.ceil((low + high) / 2); if (before[mid] <= i) low = mid; else high = mid - 1; } return part(label, o, o.first + low, me)[i - before[low]]; };
    return { length, at };
  };
}
