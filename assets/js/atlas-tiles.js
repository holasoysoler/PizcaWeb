/* Real OpenFreeMap / OpenStreetMap braille rasterizer for Pizca.
   Fetches TileJSON from https://tiles.openfreemap.org/planet, decodes MVT via PizcaMVT,
   and renders water, landcover, borders and places as ttymap-style braille dot layers.
   Attribution: OpenFreeMap © OpenMapTiles · Data from OpenStreetMap. */
(function (root) {
  'use strict';

  var TILEJSON_URL = 'https://tiles.openfreemap.org/planet';
  var ATTRIBUTION = 'OpenFreeMap © OpenMapTiles · Data from OpenStreetMap';
  var cache = new Map();
  var template = null;
  var inflight = new Map();

  function mercX(lon) { return (lon + 180) / 360; }
  function mercY(lat) {
    var r = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
    return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
  }
  function unmercLon(x) { return x * 360 - 180; }
  function unmercLat(y) {
    var n = Math.PI - 2 * Math.PI * y;
    return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  }

  function fetchTemplate() {
    if (template) return Promise.resolve(template);
    return fetch(TILEJSON_URL, { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('tilejson ' + r.status); return r.json(); })
      .then(function (j) { template = j.tiles && j.tiles[0]; if (!template) throw new Error('no tiles in tilejson'); return template; });
  }

  function getTile(z, x, y) {
    var max = Math.pow(2, z);
    x = ((x % max) + max) % max;
    var key = z + '/' + x + '/' + y;
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    if (inflight.has(key)) return inflight.get(key);
    var pr = fetchTemplate().then(function (tpl) {
      var url = tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y);
      return fetch(url, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('tile ' + key + ' ' + r.status);
        return r.arrayBuffer();
      }).then(function (buf) {
        var layers = root.PizcaMVT.decode(buf);
        var byName = {};
        for (var i = 0; i < layers.length; i++) byName[layers[i].name] = layers[i];
        if (cache.size > 48) cache.clear();
        cache.set(key, byName);
        return byName;
      });
    }).catch(function (err) {
      console.error('atlas_tile_error', key, String(err && err.message || err));
      return null;
    }).finally(function () { inflight.delete(key); });
    inflight.set(key, pr);
    return pr;
  }

  function markPolygon(flags, rings, toScreen, W, H, value, evenOdd) {
    var mask = evenOdd ? new Uint8Array(W * H) : null;
    var polys = [];
    for (var r = 0; r < rings.length; r++) {
      var ring = rings[r], pts = [], minX = W, maxX = 0, minY = H, maxY = 0;
      for (var i = 0; i < ring.length; i++) {
        var q = toScreen(ring[i][0], ring[i][1]);
        pts.push(q);
        if (q[0] < minX) minX = q[0]; if (q[0] > maxX) maxX = q[0];
        if (q[1] < minY) minY = q[1]; if (q[1] > maxY) maxY = q[1];
      }
      if (pts.length < 3 || maxX < 0 || minX >= W || maxY < 0 || minY >= H) continue;
      polys.push({ pts: pts, minX: Math.max(0, Math.floor(minX)), maxX: Math.min(W - 1, Math.ceil(maxX)), minY: Math.max(0, Math.floor(minY)), maxY: Math.min(H - 1, Math.ceil(maxY)) });
    }
    if (!polys.length) return;
    for (var p = 0; p < polys.length; p++) {
      var poly = polys[p], v = poly.pts;
      for (var y = poly.minY; y <= poly.maxY; y++) {
        var sy = y + 0.5, xs = [];
        for (var k = 0, j = v.length - 1; k < v.length; j = k++) {
          var a = v[j], b = v[k];
          if ((a[1] > sy) !== (b[1] > sy)) xs.push(a[0] + (sy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
        xs.sort(function (m, n) { return m - n; });
        for (var q2 = 0; q2 + 1 < xs.length; q2 += 2) {
          var x0 = Math.max(poly.minX, Math.ceil(xs[q2] - 0.5));
          var x1 = Math.min(poly.maxX, Math.floor(xs[q2 + 1] - 0.5));
          for (var x = x0; x <= x1; x++) {
            if (mask) mask[y * W + x] ^= 1;
            else flags[y * W + x] = value;
          }
        }
      }
    }
    if (mask) for (var m = 0; m < mask.length; m++) if (mask[m]) flags[m] = value;
  }

  function markLine(flags, line, toScreen, W, H, value) {
    if (!line || line.length < 2) return;
    var prev = toScreen(line[0][0], line[0][1]);
    for (var i = 1; i < line.length; i++) {
      var cur = toScreen(line[i][0], line[i][1]);
      var dx = cur[0] - prev[0], dy = cur[1] - prev[1];
      var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      for (var s = 0; s <= steps; s++) {
        var x = Math.round(prev[0] + dx * s / steps), y = Math.round(prev[1] + dy * s / steps);
        if (x >= 0 && x < W && y >= 0 && y < H) flags[y * W + x] = value;
      }
      prev = cur;
    }
  }

  var BITS = [1, 2, 4, 8, 16, 32, 64, 128];
  function brailleChar(dots) {
    var n = 0x2800;
    for (var i = 0; i < 8; i++) if (dots[i]) n += BITS[i];
    return String.fromCharCode(n);
  }
  function layerText(flags, W, H, cols, rows, min) {
    var s = '';
    for (var gy = 0; gy < rows; gy++) {
      for (var gx = 0; gx < cols; gx++) {
        var d = [];
        for (var k = 0; k < 8; k++) {
          var x = gx * 2 + ((k >= 3 && k <= 5) || k === 7 ? 1 : 0);
          var y = gy * 4 + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 0 : k === 4 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 3);
          d.push((flags[y * W + x] || 0) >= min ? 1 : 0);
        }
        s += brailleChar(d);
      }
      s += '\n';
    }
    return s;
  }

  function render(container, opts) {
    var cols = opts.cols || 150, rows = opts.rows || 33;
    var W = cols * 2, H = rows * 4;
    var cam = opts.camera || { lon: -8, lat: 24, zoom: 1 };
    var blips = opts.blips || [];
    var worldPx = W * cam.zoom;
    var camMx = mercX(cam.lon), camMy = mercY(cam.lat);
    function toScreen(tx, ty, extent, tx0, ty0, tz) {
      var mx = (tx0 + tx / extent) / Math.pow(2, tz);
      var my = (ty0 + ty / extent) / Math.pow(2, tz);
      return [(mx - camMx) * worldPx + W / 2, (my - camMy) * worldPx + H / 2];
    }
    function geoToScreen(lon, lat) {
      return [(mercX(lon) - camMx) * worldPx + W / 2, (mercY(lat) - camMy) * worldPx + H / 2];
    }

    var sea = new Uint8Array(W * H), land = new Uint8Array(W * H), cover = new Uint8Array(W * H);
    var coast = new Uint8Array(W * H), mark = new Uint8Array(W * H);
    land.fill(1);
    // Subtle graticule so the terminalMap feel survives even before tiles arrive.
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (x % 16 === 0 || y % 12 === 0) sea[y * W + x] = 0.4;
    }
    var placeLabels = [];
    var tz = Math.max(0, Math.min(6, Math.round(Math.log2(cam.zoom)) + 1));
    var tiles = [];
    var nTiles = Math.pow(2, tz), tilePx = worldPx / nTiles;
    var x0 = Math.floor((camMx * worldPx - W / 2) / tilePx) - 1;
    var x1 = Math.ceil((camMx * worldPx + W / 2) / tilePx) + 1;
    var y0 = Math.max(0, Math.floor((camMy * worldPx - H / 2) / tilePx) - 1);
    var y1 = Math.min(nTiles - 1, Math.ceil((camMy * worldPx + H / 2) / tilePx) + 1);
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 20) tz = Math.max(0, tz - 1), tiles = [];
    if (!tiles.length) {
      nTiles = Math.pow(2, tz); tilePx = worldPx / nTiles;
      x0 = Math.floor((camMx * worldPx - W / 2) / tilePx) - 1;
      x1 = Math.ceil((camMx * worldPx + W / 2) / tilePx) + 1;
      y0 = Math.max(0, Math.floor((camMy * worldPx - H / 2) / tilePx) - 1);
      y1 = Math.min(nTiles - 1, Math.ceil((camMy * worldPx + H / 2) / tilePx) + 1);
    }

    function paint(byName, tx, ty) {
      var T = function (gx, gy) { return toScreen(gx, gy, 4096, tx, ty, tz); };
      var water = byName.water;
      if (water) water.features.forEach(function (f) {
        if (f.tags.class === 'ocean') markPolygon(sea, f.rings, T, W, H, 1, true);
        else markPolygon(sea, f.rings, T, W, H, 1);
      });
      var lc = byName.landcover;
      if (lc) lc.features.forEach(function (f) {
        if (f.tags.class === 'wood' || f.tags.class === 'grass' || f.tags.class === 'glacier' || f.tags.class === 'forest') {
          markPolygon(cover, f.rings, T, W, H, 1);
        }
      });
      var bd = byName.boundary;
      if (bd) bd.features.forEach(function (f) {
        f.lines.forEach(function (line) { markLine(coast, line, T, W, H, 1); });
        f.rings.forEach(function (line) { markLine(coast, line, T, W, H, 1); });
      });
      var pl = byName.place;
      if (pl) pl.features.forEach(function (f) {
        if (!f.points || !f.points.length) return;
        var cls = f.tags['class'] || '', rank = Number(f.tags.rank || 99);
        if (cls !== 'city' && cls !== 'town' && cls !== 'country' && cls !== 'state') return;
        if (rank > 5) return;
        var name = f.tags['name:es'] || f.tags['name:en'] || f.tags.name || f.tags.name_int;
        if (!name || name.length > 22) return;
        var q = T(f.points[0][0], f.points[0][1]);
        if (q[0] < 8 || q[0] > W - 8 || q[1] < 6 || q[1] > H - 6) return;
        placeLabels.push({ x: q[0] / W * 100, y: q[1] / H * 100, label: name, rank: rank, cls: cls, sx: q[0], sy: q[1] });
      });
    }

    // Paint cached tiles synchronously; fetch missing ones and repaint via callback.
    var missing = [];
    for (var tx = x0; tx <= x1; tx++) for (var ty = y0; ty <= y1; ty++) {
      var key = tz + '/' + ((tx % nTiles) + nTiles) % nTiles + '/' + ty;
      if (cache.has(key)) paint(cache.get(key), tx, ty);
      else missing.push([tz, tx, ty]);
    }
    function blipLayer() {
      var m = new Uint8Array(W * H);
      blips.forEach(function (b) {
        var q = geoToScreen(b.lon, b.lat);
        var ix = Math.round(q[0]), iy = Math.round(q[1]);
        if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var bx = ix + dx, by = iy + dy;
          if (bx >= 0 && bx < W && by >= 0 && by < H && Math.abs(dx) + Math.abs(dy) <= 1) m[by * W + bx] = 1;
        }
      });
      return m;
    }
    function emit() {
      for (var i = 0; i < W * H; i++) land[i] = (sea[i] || cover[i]) ? 0 : 1;
      var frag = document.createDocumentFragment();
      [['bm-sea', sea], ['bm-land', land], ['bm-cover', cover], ['bm-coast', coast], ['bm-mark', blipLayer()]].forEach(function (pair) {
        var pre = document.createElement('pre');
        pre.className = pair[0];
        pre.setAttribute('aria-hidden', 'true');
        pre.textContent = layerText(pair[1], W, H, cols, rows, 0.9);
        frag.appendChild(pre);
      });
      // Place labels: keep a sparse, non-overlapping set (highest rank first).
      placeLabels.sort(function (a, b) { return a.rank - b.rank; });
      var placed = [];
      for (var i = 0; i < placeLabels.length && placed.length < 24; i++) {
        var L = placeLabels[i], clash = false;
        for (var j = 0; j < placed.length; j++) {
          if (Math.abs(placed[j].sx - L.sx) < 52 && Math.abs(placed[j].sy - L.sy) < 18) { clash = true; break; }
        }
        if (clash) continue;
        placed.push(L);
        var el = document.createElement('span');
        el.className = 'bm-place' + (L.cls === 'country' ? ' country' : '');
        el.style.left = L.x + '%'; el.style.top = L.y + '%';
        el.textContent = L.label;
        frag.appendChild(el);
      }
      blips.forEach(function (b) {
        var q = geoToScreen(b.lon, b.lat);
        if (q[0] < 4 || q[0] > W - 8 || q[1] < 2 || q[1] > H - 2) return;
        var tag = document.createElement('span');
        tag.className = 'bm-tag';
        tag.style.left = (q[0] / W * 100) + '%';
        tag.style.top = (q[1] / H * 100) + '%';
        tag.textContent = b.label;
        frag.appendChild(tag);
      });
      container.replaceChildren(frag);
      var seaPre = container.querySelector('.bm-sea');
      if (seaPre) {
        container.style.width = seaPre.offsetWidth + 'px';
        container.style.height = seaPre.offsetHeight + 'px';
      }
    }
    emit();
    if (missing.length && typeof opts.onProgress === 'function') opts.onProgress(0, missing.length, tz);
    if (missing.length) {
      Promise.all(missing.map(function (t) { return getTile(t[0], t[1], t[2]); })).then(function (results) {
        results.forEach(function (byName, i) { if (byName) paint(byName, missing[i][1], missing[i][2]); });
        emit();
        if (typeof opts.onProgress === 'function') opts.onProgress(results.length, missing.length, tz);
      });
    } else if (typeof opts.onProgress === 'function') opts.onProgress(1, 1, tz);
  }

  var api = {
    render: render,
    attribution: ATTRIBUTION,
    tilejsonUrl: TILEJSON_URL,
    mercX: mercX, mercY: mercY, unmercLon: unmercLon, unmercLat: unmercLat,
    brailleChar: brailleChar,
    clearCache: function () { cache.clear(); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PizcaAtlasTiles = api;
})(typeof window !== 'undefined' ? window : null);
