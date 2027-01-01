import { createHmac, timingSafeEqual } from 'node:crypto';

// Everything in the maze is a pure function of the secret and a key, so the
// same request always gets the same answer and nothing has to be stored.
export function makeSeed(secret) {
  const hex = (n, ...key) => {
    let out = '';
    for (let i = 0; out.length < n; i++) {
      out += createHmac('sha256', secret).update(JSON.stringify([i, ...key])).digest('hex');
    }
    return out.slice(0, n);
  };
  const int = (max, ...key) => parseInt(hex(12, ...key), 16) % max;
  const pick = (list, ...key) => list[int(list.length, ...key)];
  const chance = (p, ...key) => int(1e6, ...key) < p * 1e6;
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  return { hex, int, pick, chance, same };
}
