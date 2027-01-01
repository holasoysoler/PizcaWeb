import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('braille atlas pure functions map continents and countries correctly', () => {
  const src = read('assets/js/atlas-map.js');
  const ctx = { window: {}, document: { readyState: 'loading', addEventListener() {} }, fetch() {}, setInterval() {} };
  vm.runInNewContext(src, ctx, { filename: 'atlas-map.js' });
  const atlas = ctx.window.PizcaAtlas;
  assert.ok(atlas, 'exports PizcaAtlas');
  assert.equal(atlas.brailleChar([0, 0, 0, 0, 0, 0, 0, 0]), '⠀');
  assert.equal(atlas.brailleChar([1, 0, 0, 0, 0, 0, 0, 0]), '⠁');
  assert.equal(atlas.brailleChar([1, 1, 1, 1, 1, 1, 1, 1]), '⣿');
  assert.equal(atlas.isLand(-3.7, 40.4), true, 'Madrid is land');
  assert.equal(atlas.isLand(138, 36), true, 'Tokyo is land');
  assert.equal(atlas.isLand(-30, 20), false, 'mid-Atlantic is sea');
  const blips = atlas.blipsFromFeed({ countryStats: [{ cc: 'ES', count: 194 }, { cc: 'US', count: 46 }, { cc: 'ZZ', count: 9 }] });
  assert.equal(JSON.stringify(blips.map(b => [b.code, b.n, b.label])), JSON.stringify([['ES', 194, 'ES 194'], ['US', 46, 'US 46']]));
  assert.equal(blips[0].lon, -3.7);
});

test('all four pages keep CSP (external scripts only) and carry the CRT Night Atlas skin', () => {
  for (const page of ['index.html', 'reports.html', 'security.html', 'dashboard.html']) {
    const html = read(page);
    assert.ok(!/<script\b(?![^>]*\bsrc=)/i.test(html), `${page}: no inline script`);
    assert.ok(!/\son[a-z]+\s*=/i.test(html), `${page}: no inline event handlers`);
    assert.ok(html.includes('/assets/css/atlas.css?v=1'), `${page}: loads atlas.css`);
    assert.ok(html.includes('Pizca'), `${page}: Pizca brand`);
  }
  const index = read('index.html');
  for (const id of ['atlasScreen', 'atlasBraille', 'atlasOrigins', 'atlasHudCenter', 'atlasTimecode', 'atlasCmd', 'atlasDegauss', 'atlasHelp', 'atlasTicker']) {
    assert.ok(index.includes(`id="${id}"`), `index.html has #${id}`);
  }
  assert.ok(index.includes('/assets/js/atlas-map.js?v=2'));
  assert.ok(!index.includes('voxelLogo'), 'voxel emblem removed from live site');
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets/js/voxel-logo.js')), 'obsolete voxel script removed');
});
