/* Pizca CRT Night Atlas — production braille map + CRT controls.
   Visual language: ttymap (MIT/Apache-2.0) braille dot-matrix + plugin windows/HUD,
   fused with a 90s CRT surveillance deck. No dependencies, no inline handlers,
   no demo data: everything shown comes from /api/public-feed (masked IPs only). */
(function () {
  'use strict';

  var LAND = [
    [[-168,65],[-155,71],[-130,70],[-110,68],[-95,72],[-80,62],[-60,52],[-52,47],[-66,44],[-75,35],[-81,25],[-90,21],[-97,26],[-105,20],[-117,32],[-124,40],[-125,49],[-135,57],[-150,60],[-168,65]],
    [[-81,9],[-72,12],[-60,10],[-50,2],[-35,-6],[-38,-15],[-48,-25],[-58,-35],[-65,-45],[-70,-54],[-75,-46],[-72,-30],[-70,-18],[-80,-5],[-81,9]],
    [[-10,36],[-9,43],[-2,48],[3,51],[8,54],[12,56],[20,55],[28,60],[31,70],[45,68],[60,70],[80,73],[105,76],[130,72],[160,68],[175,65],[160,60],[142,54],[135,44],[128,38],[121,31],[122,23],[110,20],[105,10],[100,3],[95,16],[88,22],[80,8],[72,20],[66,25],[58,24],[50,30],[43,12],[35,30],[28,36],[20,40],[12,44],[3,42],[-5,36],[-10,36]],
    [[-17,15],[-16,28],[-6,36],[10,37],[20,32],[33,31],[43,12],[51,11],[42,-2],[40,-15],[35,-24],[28,-33],[18,-34],[12,-18],[9,-1],[-2,5],[-10,5],[-17,15]],
    [[113,-22],[115,-33],[122,-34],[130,-32],[138,-35],[146,-39],[153,-28],[153,-20],[145,-15],[136,-12],[130,-12],[122,-17],[113,-22]],
    [[-52,60],[-42,60],[-20,70],[-22,81],[-40,83],[-58,80],[-62,72],[-52,60]],
    [[-6,50],[2,53],[-2,58],[-6,56],[-6,50]],
    [[130,31],[136,35],[141,41],[145,44],[142,38],[137,34],[130,31]],
    [[-180,-70],[-120,-72],[-60,-70],[0,-70],[60,-68],[120,-70],[180,-70],[180,-90],[-180,-90],[-180,-70]]
  ];

  var GEO = {
    ES: [-3.7, 40.4], DE: [10.4, 51.2], US: [-98, 39], NL: [5.3, 52.1], FR: [2.2, 46.6],
    CN: [104, 35], GB: [-2, 54], SG: [103.8, 1.3], BR: [-52, -10], RU: [90, 60],
    JP: [138, 36], CA: [-106, 56], AU: [134, -25], IT: [12.5, 42.8], IN: [78, 21],
    KR: [128, 36], UA: [31, 49], PL: [19, 52], TR: [35, 39], VN: [106, 16],
    MX: [-102, 23], SE: [15, 62], FI: [26, 62], LT: [24, 55], BE: [4.5, 50.6],
    PK: [69, 30], ID: [117, -2], ZA: [24, -29], AR: [-64, -35]
  };

  var BITS = [1, 2, 4, 8, 16, 32, 64, 128];
  var POLL_MS = 15000;
  var cam = { lon: -8, lat: 24, zoom: 1.05, tilt: false };
  var lastFeed = null;
  var blips = [];
  var root = null;

  function inPoly(x, y, poly) {
    var hit = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) hit = !hit;
    }
    return hit;
  }

  function isLand(lon, lat) {
    for (var i = 0; i < LAND.length; i++) if (inPoly(lon, lat, LAND[i])) return true;
    return false;
  }

  function brailleChar(dots) {
    var n = 0x2800;
    for (var i = 0; i < 8; i++) if (dots[i]) n += BITS[i];
    return String.fromCharCode(n);
  }

  function buildLayer(arr, W, H, cols, rows, min) {
    var s = '';
    for (var gy = 0; gy < rows; gy++) {
      for (var gx = 0; gx < cols; gx++) {
        var d = [];
        for (var k = 0; k < 8; k++) {
          var x = gx * 2 + ((k >= 3 && k <= 5) || k === 7 ? 1 : 0);
          var y = gy * 4 + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 0 : k === 4 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 3);
          d.push(arr[y * W + x] >= min ? 1 : 0);
        }
        s += brailleChar(d);
      }
      s += '\n';
    }
    return s;
  }

  function renderMap(container, opts) {
    var cols = opts.cols || 150, rows = opts.rows || 33;
    var lon = opts.lon, lat = opts.lat, zoom = opts.zoom, blipList = opts.blips || [];
    var W = cols * 2, H = rows * 4;
    var sea = [], land = [], marks = [];
    var spanLon = 360 / zoom, spanLat = 170 / zoom;
    var x, y, i;

    for (y = 0; y < H; y++) {
      var latY = lat + spanLat / 2 - (y + 0.5) * spanLat / H;
      for (x = 0; x < W; x++) {
        var lonX = ((lon - spanLon / 2 + (x + 0.5) * spanLon / W + 540) % 360) - 180;
        var isL = Math.abs(latY) <= 85 && isLand(lonX, latY);
        var grid = (x % 16 === 0 || y % 12 === 0) ? 1.4 : 1;
        sea.push(isL ? 0 : grid);
        land.push(isL ? 1 : 0);
        marks.push(0);
      }
    }
    // Coastline in white, exactly like ttymap's braille border layer.
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
      i = y * W + x;
      if (land[i] && (!land[i - 1] || !land[i + 1] || !land[i - W] || !land[i + W])) marks[i] = 2;
    }
    var blipLayer = marks.slice();
    for (var b = 0; b < blipList.length; b++) {
      var px = ((blipList[b].lon - (lon - spanLon / 2) + 540) % 360) / spanLon * W;
      var py = (lat + spanLat / 2 - blipList[b].lat) / spanLat * H;
      var ix = Math.round(px), iy = Math.round(py);
      if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var bx = ix + dx, by = iy + dy;
        if (bx < 0 || bx >= W || by < 0 || by >= H) continue;
        if (Math.abs(dx) + Math.abs(dy) <= 1) blipLayer[by * W + bx] = 1;
      }
    }
    var coast = marks.map(function (v) { return v === 2 ? 1 : 0; });
    var blip = blipLayer.map(function (v) { return v === 1 ? 1 : 0; });

    var frag = document.createDocumentFragment();
    [['bm-sea', sea], ['bm-land', land], ['bm-coast', coast], ['bm-mark', blip]].forEach(function (pair) {
      var pre = document.createElement('pre');
      pre.className = pair[0];
      pre.setAttribute('aria-hidden', 'true');
      pre.textContent = buildLayer(pair[1], W, H, cols, rows, 0.9);
      frag.appendChild(pre);
    });
    for (var j = 0; j < blipList.length; j++) {
      var t = blipList[j];
      var tx = ((t.lon - (lon - spanLon / 2) + 540) % 360) / spanLon * W;
      var ty = (lat + spanLat / 2 - t.lat) / spanLat * H;
      if (tx < 4 || tx > W - 8 || ty < 2 || ty > H - 2) continue;
      var tag = document.createElement('span');
      tag.className = 'bm-tag';
      tag.style.left = (tx / W * 100) + '%';
      tag.style.top = (ty / H * 100) + '%';
      tag.textContent = t.label;
      frag.appendChild(tag);
    }
    container.replaceChildren(frag);
  }

  function blipsFromFeed(feed) {
    var stats = (feed && feed.countryStats) || [];
    var out = [];
    for (var i = 0; i < stats.length && out.length < 14; i++) {
      var c = stats[i].cc || stats[i].code;
      if (!GEO[c]) continue;
      out.push({ code: c, n: stats[i].count || 0, lon: GEO[c][0], lat: GEO[c][1], label: c + ' ' + (stats[i].count || 0) });
    }
    return out;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function updateFromFeed(feed) {
    lastFeed = feed;
    blips = blipsFromFeed(feed);
    draw();
    var rows = document.getElementById('atlasOrigins');
    if (rows) {
      rows.innerHTML = blips.slice(0, 4).map(function (b, i) {
        return '<div class="ao-row' + (i < 3 ? ' hot' : '') + '"><span class="ao-k">◈ ' + esc(b.code) + '</span><span class="ao-v">' + b.n + ' hits</span></div>';
      }).join('') || '<div class="ao-row"><span class="ao-k">sin orígenes aún</span></div>';
    }
    var ticker = document.getElementById('atlasTicker');
    if (ticker && feed && Array.isArray(feed.captures) && feed.captures.length) {
      ticker.textContent = feed.captures.map(function (c) {
        return '◈ ' + esc(c.time || '') + ' UTC · ' + esc(c.cc || '') + ' · ' + esc(c.ip || '') + ' · ' + esc(c.path || '') + ' · ' + esc(c.outcome || '') + (c.score ? ' · score ' + c.score : '');
      }).join('     ///     ') + '     ///     TLP:CLEAR · SEÑUELOS INERTES     ///     ';
    }
  }

  function draw() {
    var container = document.getElementById('atlasBraille');
    if (!container) return;
    var narrow = window.innerWidth < 640, mid = window.innerWidth < 960;
    renderMap(container, {
      cols: narrow ? 76 : mid ? 112 : 150,
      rows: narrow ? 28 : 33,
      lon: cam.lon, lat: cam.lat, zoom: cam.zoom, blips: blips
    });
    setText('atlasHudCenter', 'center: ' + cam.lat.toFixed(1) + ', ' + cam.lon.toFixed(1));
    setText('atlasHudZoom', 'zoom: ' + cam.zoom.toFixed(2));
    setText('atlasHudProbes', 'probes: ' + ((lastFeed && lastFeed.summary && lastFeed.summary.probes) || 0) + ' · sources: ' + ((lastFeed && lastFeed.summary && lastFeed.summary.sources) || 0));
    setText('atlasScale', cam.zoom > 2 ? '200 km' : cam.zoom > 1.3 ? '1.000 km' : '5.000 km');
    if (root) root.classList.toggle('is-tilt', cam.tilt);
  }

  function refresh() {
    return fetch('/api/public-feed', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('feed ' + r.status); return r.json(); })
      .then(updateFromFeed)
      .catch(function () { if (!lastFeed) draw(); });
  }

  function exec(cmd) {
    cmd = String(cmd || '').trim().toLowerCase();
    if (!cmd) return;
    if (cmd === '3') { cam.tilt = !cam.tilt; draw(); }
    else if (cmd === 'reset') { cam = { lon: -8, lat: 24, zoom: 1.05, tilt: false }; draw(); }
    else if (cmd === 'traps') { var t = document.getElementById('traps'); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
    else if (cmd === 'map' || cmd === 'telemetry') { var m = document.getElementById('telemetry'); if (m) m.scrollIntoView({ behavior: 'smooth' }); }
    else if (cmd === 'captures') { var c = document.getElementById('captures'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }
    else if (cmd === 'reports') { location.href = '/reports.html'; }
    else if (cmd === 'dashboard') { location.href = '/dashboard.html'; }
    else if (cmd === 'help' || cmd === '?') toggleHelp();
  }

  function toggleHelp(force) {
    var h = document.getElementById('atlasHelp');
    if (!h) return;
    var show = force === undefined ? !h.classList.contains('is-open') : !!force;
    h.classList.toggle('is-open', show);
    h.setAttribute('aria-hidden', show ? 'false' : 'true');
    var close = document.getElementById('atlasHelpClose');
    if (show && close) close.focus();
  }

  function bindControls() {
    var input = document.getElementById('atlasCmd');
    var close = document.getElementById('atlasHelpClose');
    var degauss = document.getElementById('atlasDegauss');
    if (close) close.addEventListener('click', function () { toggleHelp(false); });
    if (input) input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var v = input.value; input.value = ''; exec(v); }
      else if (e.key === 'Escape') input.blur();
    });
    if (degauss) degauss.addEventListener('click', function () {
      if (!root) return;
      root.classList.remove('is-degauss');
      void root.offsetWidth;
      root.classList.add('is-degauss');
    });
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = e.target && e.target.tagName;
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);
      if (typing) return;
      if (document.getElementById('atlasHelp') && document.getElementById('atlasHelp').classList.contains('is-open')) {
        if (e.key === 'Escape') { toggleHelp(false); e.preventDefault(); }
        return;
      }
      if (document.querySelector('dialog[open]')) return;
      var k = e.key.toLowerCase(), moved = true;
      if (k === 'h') cam.lon = (cam.lon - 8 + 540) % 360 - 180;
      else if (k === 'l') cam.lon = (cam.lon + 8 + 540) % 360 - 180;
      else if (k === 'k') cam.lat = Math.min(72, cam.lat + 5);
      else if (k === 'j') cam.lat = Math.max(-62, cam.lat - 5);
      else if (k === 'a') cam.zoom = Math.min(4, +(cam.zoom + 0.25).toFixed(2));
      else if (k === 'z') cam.zoom = Math.max(0.7, +(cam.zoom - 0.25).toFixed(2));
      else if (k === '3') { cam.tilt = !cam.tilt; }
      else if (k === '?') { toggleHelp(); return; }
      else if (k === ':') { if (input) { input.focus(); e.preventDefault(); } return; }
      else moved = false;
      if (moved) { e.preventDefault(); draw(); }
    });
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(draw, 150);
    });
    var timecode = document.getElementById('atlasTimecode');
    if (timecode) {
      var start = Date.now();
      setInterval(function () {
        var ms = Date.now() - start;
        timecode.textContent = 'TC ' + String(Math.floor(ms / 3600000)).padStart(2, '0') + ':' +
          String(Math.floor(ms / 60000) % 60).padStart(2, '0') + ':' +
          String(Math.floor(ms / 1000) % 60).padStart(2, '0') + ':' +
          String(Math.floor(ms / 40) % 25).padStart(2, '0');
      }, 40);
    }
  }

  function boot() {
    root = document.getElementById('atlasScreen');
    if (!root) return;
    bindControls();
    draw();
    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, POLL_MS);
  }

  window.PizcaAtlas = Object.freeze({
    brailleChar: brailleChar,
    isLand: isLand,
    renderMap: renderMap,
    blipsFromFeed: blipsFromFeed,
    exec: exec
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
