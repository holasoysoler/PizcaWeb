/* 3D braille globe rendered from real OpenFreeMap / OpenStreetMap vector tiles.
   Builds an equirectangular land/sea mask by rasterizing OpenFreeMap ocean polygons
   through PizcaAtlasTiles, then projects it orthographically onto a braille dot sphere.
   Supports wheel zoom, drag rotation, auto-spin, origin blips and coastlines. */
(function (root) {
  'use strict';
  var MW = 720, MH = 360; // 2x4 braille dots per cell -> 360x90 cells world mask
  var mask = null, maskReady = null;

  function mercX(lon) { return (lon + 180) / 360; }
  function mercY(lat) {
    var r = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180;
    return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
  }
  function charDots(ch) {
    var n = ch.charCodeAt(0) - 0x2800, d = [];
    var BITS = [1, 2, 4, 8, 16, 32, 64, 128];
    for (var i = 0; i < 8; i++) d.push((n & BITS[i]) ? 1 : 0);
    return d;
  }

  // Rasterize OSM ocean polygons once into a 720x360 equirectangular sea mask.
  function buildMask() {
    if (mask) return Promise.resolve(mask);
    if (maskReady) return maskReady;
    var off = document.createElement('div');
    off.style.cssText = 'position:absolute;left:-99999px;top:0;width:1800px;height:900px;';
    document.body.appendChild(off);
    maskReady = new Promise(function (resolve) {
      var tries = 0;
      function attempt() {
        root.PizcaAtlasTiles.render(off, {
          cols: 360, rows: 90,
          camera: { lon: 0, lat: 0, zoom: 0.5 },
          blips: [],
          onProgress: function (done, total) {
            if (done < total) return;
            var seaPre = off.querySelector('.bm-sea');
            if (!seaPre || !seaPre.textContent) { setTimeout(attempt, 400); return; }
            var m = new Uint8Array(MW * MH);
            var s = seaPre.textContent;
            for (var gy = 0; gy < 90; gy++) {
              for (var gx = 0; gx < 360; gx++) {
                var ch = s[gy * 361 + gx];
                if (!ch || ch.charCodeAt(0) < 0x2800) continue;
                var d = charDots(ch);
                for (var k = 0; k < 8; k++) {
                  var px = gx * 2 + ((k >= 3 && k <= 5) || k === 7 ? 1 : 0);
                  var py = gy * 4 + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 0 : k === 4 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 3);
                  if (d[k] && px < MW && py < MH) m[py * MW + px] = 1;
                }
              }
            }
            off.remove();
            // If still almost empty (tiles failed), retry a couple of times.
            var filled = 0;
            for (var i = 0; i < m.length; i++) filled += m[i];
            if (filled < 10000 && tries++ < 3) { setTimeout(attempt, 700); return; }
            mask = m;
            resolve(mask);
          }
        });
      }
      attempt();
    });
    return maskReady;
  }

  function sampleSea(lon, lat) {
    if (!mask || lat > 85.05 || lat < -85.05) return 1;
    var x = Math.min(MW - 1, Math.max(0, Math.floor(mercX(lon) * MW)));
    var y = Math.min(MH - 1, Math.max(0, Math.floor(mercY(lat) * MH)));
    return mask[y * MW + x];
  }

  function invOrtho(nx, ny, lon0, lat0) {
    var r2 = nx * nx + ny * ny;
    if (r2 > 1) return null;
    var rho = Math.sqrt(r2), c = Math.asin(rho);
    var p = lat0 * Math.PI / 180, l0 = lon0 * Math.PI / 180;
    var lat, lon;
    if (rho < 1e-7) { lat = lat0; lon = lon0; }
    else {
      lat = Math.asin(Math.cos(c) * Math.sin(p) + (ny * Math.sin(c) * Math.cos(p)) / rho) * 180 / Math.PI;
      lon = l0 + Math.atan2(nx * Math.sin(c), rho * Math.cos(p) * Math.cos(c) - ny * Math.sin(p) * Math.sin(c)) * 180 / Math.PI;
    }
    return [lon, lat];
  }

  function fwdOrtho(lon, lat, lon0, lat0) {
    var d = (lon - lon0) * Math.PI / 180, p = lat0 * Math.PI / 180, q = lat * Math.PI / 180;
    var cosc = Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos(d);
    if (cosc <= 0) return null;
    return [Math.cos(q) * Math.sin(d), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(d), cosc];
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

  function slerp(a, b, t) {
    var p = a[0] * Math.PI / 180, q = a[1] * Math.PI / 180;
    var r = b[0] * Math.PI / 180, s = b[1] * Math.PI / 180;
    var x1 = Math.cos(q) * Math.cos(p), y1 = Math.cos(q) * Math.sin(p), z1 = Math.sin(q);
    var x2 = Math.cos(s) * Math.cos(r), y2 = Math.cos(s) * Math.sin(r), z2 = Math.sin(s);
    var dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
    var o = Math.acos(dot);
    if (o < 1e-6) return [a[0], a[1]];
    var k = Math.sin(o), w1 = Math.sin((1 - t) * o) / k, w2 = Math.sin(t * o) / k;
    var x = w1 * x1 + w2 * x2, y = w1 * y1 + w2 * y2, z = w1 * z1 + w2 * z2;
    return [Math.atan2(y, x) * 180 / Math.PI, Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI];
  }

  var CREATURES = [
    ['KRAKEN', '   .  *  .      ', '  /\\ | /\\  .    ', ' ~~\\|/~~\\|/~~   ', '  ~~ |  | ~~    ', '   / |  | \\     ', '  /  |  |  \\    ', ' ~   ~  ~   ~   '],
    ['WYVERN', '      /\\        ', '  ___/  \\___    ', ' <   o  o   >   ', '  \\__/\\/\\__/    ', '    /    \\      ', '   /  ^^  \\     ', '  ~        ~    '],
    ['DRAGON', '  *       _     ', ' ~~\\_____/ \\    ', '  (  o  o  )~~  ', ' ~~\\__/\\__/     ', '   /  ~~  \\     ', '  /   ~~   \\    ', ' ~   *  *   ~   ']
  ];

  function render(container, opts) {
    var cols = opts.cols || 110, rows = opts.rows || 34;
    var W = cols * 2, H = rows * 4;
    var lon0 = opts.lon || 0, lat0 = opts.lat || 18;
    var zoom = opts.zoom || 1;
    var blips = opts.blips || [];
    var R = Math.min(W, H) * 0.46 * zoom;
    var cx = W / 2, cy = H / 2;
    var sea = new Uint8Array(W * H), land = new Uint8Array(W * H), coast = new Uint8Array(W * H), mark = new Uint8Array(W * H);

    if (mask) {
      for (var py = 0; py < H; py++) {
        for (var px = 0; px < W; px++) {
          var nx = (px - cx) / R, ny = (cy - py) / R;
          var g = invOrtho(nx, ny, lon0, lat0);
          if (!g) continue;
          var i = py * W + px;
          if (sampleSea(g[0], g[1])) sea[i] = 1;
          else land[i] = 1;
          // Coastline: land/sea transition with neighbour (or across limb).
          var sR = invOrtho(nx + 2 / R, ny, lon0, lat0);
          var sD = invOrtho(nx, ny + 2 / R, lon0, lat0);
          if ((sR && sampleSea(sR[0], sR[1]) !== sampleSea(g[0], g[1])) ||
              (sD && sampleSea(sD[0], sD[1]) !== sampleSea(g[0], g[1]))) coast[i] = 1;
          // Limb / graticule: sparse dots at the sphere edge and meridians.
          if (nx * nx + ny * ny > 0.94) { if ((px + py) % 2 === 0) coast[i] = 1; }
          else if (Math.abs(g[0] % 30) < 0.35 || Math.abs(g[1] % 30) < 0.35) {
            if ((px + py) % 3 === 0) coast[i] = Math.max(coast[i], 0.5);
          }
        }
      }
    } else {
      // Before OSM tiles arrive: draw the sphere limb + graticule only, no fake continents.
      for (var y2 = 0; y2 < H; y2++) for (var x2 = 0; x2 < W; x2++) {
        var a = (x2 - cx) / R, b = (cy - y2) / R, r2 = a * a + b * b;
        if (r2 <= 1 && r2 > 0.9 && (x2 + y2) % 2 === 0) coast[y2 * W + x2] = 1;
      }
    }
    // Origin blips projected onto the visible hemisphere.
    var tags = [];
    blips.forEach(function (b) {
      var f = fwdOrtho(b.lon, b.lat, lon0, lat0);
      if (!f) return;
      var bx = cx + f[0] * R, by = cy - f[1] * R;
      var ix = Math.round(bx), iy = Math.round(by);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var qx = ix + dx, qy = iy + dy;
        if (qx >= 0 && qx < W && qy >= 0 && qy < H && Math.abs(dx) + Math.abs(dy) <= 1) mark[qy * W + qx] = 1;
      }
      tags.push({ x: bx / W * 100, y: by / H * 100, label: b.label });
    });

    var frag = document.createDocumentFragment();
    [['bm-sea', sea], ['bm-land', land], ['bm-coast', coast], ['bm-mark', mark]].forEach(function (pair) {
      var pre = document.createElement('pre');
      pre.className = pair[0];
      pre.setAttribute('aria-hidden', 'true');
      pre.textContent = layerText(pair[1], W, H, cols, rows, 0.9);
      frag.appendChild(pre);
    });
    tags.forEach(function (t) {
      var el = document.createElement('span');
      el.className = 'bm-tag';
      el.style.left = t.x + '%'; el.style.top = t.y + '%';
      el.textContent = t.label;
      frag.appendChild(el);
    });

    var layers = opts.layers || {};
    var target = [opts.target && opts.target.lon != null ? opts.target.lon : -3.7, opts.target && opts.target.lat != null ? opts.target.lat : 40.4];
    var routes = [];
    if ((layers.directions || layers.boats) && blips.length) {
      routes = blips.slice(0, 6).map(function (b) { return { from: b, to: target }; });
      if (layers.directions) {
        var route = new Uint8Array(W * H);
        routes.forEach(function (r) {
          for (var s = 0; s <= 80; s++) {
            var g = slerp([r.from.lon, r.from.lat], r.to, s / 80);
            var f = fwdOrtho(g[0], g[1], lon0, lat0);
            if (!f) continue;
            var rx = Math.round(cx + f[0] * R), ry = Math.round(cy - f[1] * R);
            if (rx >= 0 && rx < W && ry >= 0 && ry < H) route[ry * W + rx] = 1;
          }
        });
        var routePre = document.createElement('pre');
        routePre.className = 'bm-route';
        routePre.setAttribute('aria-hidden', 'true');
        routePre.textContent = layerText(route, W, H, cols, rows, 0.9);
        frag.appendChild(routePre);
      }
    }
    if (layers.weather) {
      var arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
      for (var wy = 18; wy < H - 14; wy += 18) for (var wx = 18; wx < W - 14; wx += 22) {
        var gw = invOrtho((wx - cx) / R, (cy - wy) / R, lon0, lat0);
        if (!gw) continue;
        var bearing = Math.atan2(target[0] - gw[0], target[1] - gw[1]) / Math.PI + 1;
        var idx = Math.round(bearing * 4) % 8;
        var spd = 1 + Math.floor((Math.abs(gw[0] - target[0]) + Math.abs(gw[1] - target[1])) / 28);
        if (spd > 9) spd = 9;
        var wind = document.createElement('span');
        wind.className = 'bm-wind';
        wind.style.left = (wx / W * 100) + '%'; wind.style.top = (wy / H * 100) + '%';
        wind.textContent = arrows[idx] + spd;
        frag.appendChild(wind);
      }
    }
    if (layers.creatures) {
      var ci = Math.floor(Date.now() / 9000) % CREATURES.length;
      var art = CREATURES[ci];
      var drift = (Date.now() / 140) % (W + 120) - 60;
      var cr = document.createElement('span');
      cr.className = 'bm-creature';
      cr.style.left = (drift / W * 100) + '%';
      cr.style.top = '12%';
      cr.textContent = art[0] + '\n' + art.slice(1).join('\n');
      frag.appendChild(cr);
    }
    if (layers.boats && routes.length) {
      var r0 = routes[0], t = (Date.now() / 7000) % 1;
      var pos = slerp([r0.from.lon, r0.from.lat], r0.to, t);
      var bf = fwdOrtho(pos[0], pos[1], lon0, lat0);
      if (bf) {
        var boat = document.createElement('span');
        boat.className = 'bm-boat';
        boat.style.left = ((cx + bf[0] * R) / W * 100) + '%';
        boat.style.top = ((cy - bf[1] * R) / H * 100) + '%';
        boat.textContent = '<■>';
        frag.appendChild(boat);
        var dials = document.createElement('span');
        dials.className = 'bm-dials';
        dials.textContent = 'PROBE.EXE  HDG ' + Math.round(360 * t) + '°  REQ ' + r0.from.n + '  SC ' + Math.min(99, Math.round(r0.from.n / 2));
        frag.appendChild(dials);
      }
    }
    container.replaceChildren(frag);
    var seaPre = container.querySelector('.bm-sea');
    if (seaPre) {
      container.style.width = seaPre.offsetWidth + 'px';
      container.style.height = seaPre.offsetHeight + 'px';
    }
  }

  root.PizcaAtlasGlobe = {
    render: render,
    buildMask: buildMask,
    invOrtho: invOrtho,
    fwdOrtho: fwdOrtho,
    sampleSea: sampleSea,
    clearMask: function () { mask = null; maskReady = null; }
  };
})(typeof window !== 'undefined' ? window : null);
