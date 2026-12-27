// One-way opaque identifiers for public drill-down correlation.
// Derived from internal salted ipHash so rows can be grouped/cross-referenced by origin
// on the client without exposing raw ipHash values.

import { sha256Hex } from './decoys.mjs';

export function publicSourceId(ev) {
  return sha256Hex(`pub-src-v1:${String(ev && ev.ipHash || '')}`).slice(0, 16);
}

export function publicEventId(ev) {
  return sha256Hex(`pub-ev-v1:${Number(ev && ev.ts || 0)}:${String(ev && ev.ipHash || '')}:${String(ev && ev.path || '')}:${Number(ev && ev.score || 0)}`).slice(0, 16);
}
