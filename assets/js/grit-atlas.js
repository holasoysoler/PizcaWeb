/* Controller for the CRT-GRIT 3D braille globe (real OpenFreeMap / OSM tiles). */
(function () {
  'use strict';
  var cam = { lon: -6, lat: 22, zoom: 1.0 };
  var mode = 'globe'; // 'globe' | 'flat'
  var plugins = { directions: false, weather: false, creatures: false, boats: false };
  var feed = null, blips = [], spin = true, drag = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var GEO = { ES:[-3.7,40.4], DE:[10.4,51.2], US:[-98,39], NL:[5.3,52.1], FR:[2.2,46.6], CN:[104,35], GB:[-2,54],
    SG:[103.8,1.3], BR:[-52,-10], RU:[90,60], JP:[138,36], CA:[-106,56], AU:[134,-25], IT:[12.5,42.8], IN:[78,21],
    KR:[128,36], UA:[31,49], PL:[19,52], TR:[35,39], VN:[106,16], MX:[-102,23], SE:[15,62], FI:[26,62],
    LT:[24,55], BE:[4.5,50.6], PK:[69,30], ID:[117,-2], ZA:[24,-29], AR:[-64,-35] };

  function blipsFromFeed(f) {
    return (f && f.countryStats || []).map(function (c) {
      var g = GEO[c.cc];
      return g ? { code: c.cc, n: c.count, lon: g[0], lat: g[1], label: c.cc + ' ' + c.count } : null;
    }).filter(Boolean);
  }

  function draw() {
    var narrow = innerWidth < 640;
    var cols = narrow ? 64 : innerWidth < 960 ? 98 : 130;
    var rows = narrow ? 30 : 33;
    var opts = { cols: cols, rows: rows, camera: cam, blips: blips };
    if (mode === 'globe') {
      opts.layers = plugins;
      window.PizcaAtlasGlobe.render($('atlasBraille'), opts);
    } else {
      opts.onProgress = function (done, total, tz) {
        var h = $('hudTiles'); if (h) h.textContent = 'tiles ' + done + '/' + total + ' z' + tz;
      };
      window.PizcaAtlasTiles.render($('atlasBraille'), opts);
    }
    $('hudCenter').textContent = 'center: ' + cam.lat.toFixed(1) + ', ' + cam.lon.toFixed(1);
    $('hudZoom').textContent = 'zoom: ' + cam.zoom.toFixed(2);
    $('hudMode').textContent = mode === 'globe' ? 'GLOBE / ORTHO 3D' : 'MAP / MERCATOR';
    $('hudProbes').textContent = 'probes: ' + ((feed && feed.summary && feed.summary.probes) || 0) + ' / sources: ' + ((feed && feed.summary && feed.summary.sources) || 0);
    $('hudPos').textContent = 'wheel: zoom · drag: rotate';
    $('spinBtn').textContent = spin ? '[SPIN ON]' : '[SPIN OFF]';
    var active = Object.keys(plugins).filter(function (k) { return plugins[k]; });
    var plug = $('pluginActive');
    if (plug) plug.textContent = active.length ? 'PLUGINS: ' + active.map(function (k) { return k.toUpperCase(); }).join(' ') : 'PLUGINS: —';
    document.querySelectorAll('.ch[data-plugin]').forEach(function (b) {
      b.classList.toggle('on', !!plugins[b.dataset.plugin]);
    });
  }

  function applyFeed(f) {
    feed = f;
    blips = blipsFromFeed(f);
    $('pluginRows').innerHTML = blips.slice(0, 6).map(function (b) {
      return '<div class="r"><b>◈ ' + esc(b.code) + '</b><span>' + b.n + '</span></div>';
    }).join('') || '<div class="r"><b>NO CARRIER</b><span>0</span></div>';
    $('gridSources').textContent = f.summary.sources;
    $('gridProbes').textContent = f.summary.probes;
    $('gridArtex').textContent = f.summary.artex_high;
    $('gridCanary').textContent = f.summary.canaries;
    var max = Math.max.apply(null, f.daily.map(function (d) { return d.probes; }).concat([1]));
    $('rawChart').textContent = f.daily.slice(8).map(function (d) {
      var blocks = Math.round(d.probes / max * 24);
      return d.label + ' ' + '█'.repeat(blocks) + '░'.repeat(24 - blocks) + ' ' + String(d.probes).padStart(3, ' ') + (d.canary ? ' <CANARY>' : '');
    }).join('\n');
    $('rawTraps').textContent = (f.traps || []).map(function (t) {
      return '[' + t.id.toUpperCase().padEnd(7) + '] ' + t.label.padEnd(18) + ' ' + String(t.count).padStart(4, ' ') + ' HITS';
    }).join('\n');
    $('capRows').innerHTML = (f.captures || []).slice(0, 10).map(function (c) {
      return '<tr><td>' + esc(c.time) + '</td><td>' + esc(c.ip) + '</td><td>' + esc(c.cc) + '</td><td>' + esc(c.ua_short) + '</td><td>' + esc(c.path) + '</td><td>' + c.score + '</td><td>' + esc(c.outcome) + '</td></tr>';
    }).join('');
    $('tickerText').textContent = (f.captures || []).map(function (c) {
      return 'RX ' + esc(c.time) + ' ' + esc(c.cc) + ' ' + esc(c.ip) + ' ' + esc(c.path) + ' ' + esc(c.outcome) + ' sc=' + c.score;
    }).join('  ///  ') + '  ///  TLP:CLEAR · NO EXEC · NO HACK BACK  ///  ';
    draw();
  }

  function refresh() {
    return fetch('/api/public-feed', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(applyFeed).catch(function () { draw(); });
  }
  function glitch() {
    var tube = $('tube');
    tube.classList.remove('is-glitch'); void tube.offsetWidth; tube.classList.add('is-glitch');
    setTimeout(function () { tube.classList.remove('is-glitch'); }, 600);
  }
  function help(on) { $('help').classList.toggle('on', on); $('help').setAttribute('aria-hidden', on ? 'false' : 'true'); }
  function setMode(m) {
    mode = m;
    document.querySelectorAll('.ch').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    draw();
  }
  function cmd(v) {
    v = String(v || '').trim().toLowerCase();
    if (!v) return;
    if (v === '3' || v === 'glitch') glitch();
    else if (v === 'globe') setMode('globe');
    else if (v === 'flat' || v === 'map') setMode('flat');
    else if (v === 'spin') { spin = !spin; draw(); }
    else if (v === 'reset') { cam = { lon: -6, lat: 22, zoom: 1 }; draw(); }
    else if (v === 'help' || v === '?') help(true);
    else if (v === 'reports') location.href = 'grit-reports.html';
    else if (v === 'dashboard') location.href = 'grit-dashboard.html';
    else if (v === 'security') location.href = 'grit-security.html';
    else if (v === 'traps') $('secTraps').scrollIntoView({ behavior: 'smooth' });
    else if (v === 'captures') $('secCap').scrollIntoView({ behavior: 'smooth' });
    else if (v === 'tiles') { window.PizcaAtlasTiles.clearCache(); window.PizcaAtlasGlobe.clearMask(); window.PizcaAtlasGlobe.buildMask().then(draw); }
    else if (plugins.hasOwnProperty(v)) { plugins[v] = !plugins[v]; draw(); }
    else if (v === 'plugins') { Object.keys(plugins).forEach(function (k) { plugins[k] = true; }); draw(); }
  }

  function boot() {
    $('attrText').textContent = window.PizcaAtlasTiles.attribution;
    $('attrStatus').textContent = 'FEED /api/public-feed · MVT / OpenFreeMap';
    $('glitchBtn').addEventListener('click', glitch);
    $('spinBtn').addEventListener('click', function () { spin = !spin; draw(); });
    document.querySelectorAll('.ch[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });
    document.querySelectorAll('.ch[data-plugin]').forEach(function (b) {
      b.addEventListener('click', function () { plugins[b.dataset.plugin] = !plugins[b.dataset.plugin]; draw(); });
    });
    $('helpClose').addEventListener('click', function () { help(false); });
    $('atlasCmd').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var v = $('atlasCmd').value; $('atlasCmd').value = ''; cmd(v); }
      else if (e.key === 'Escape') $('atlasCmd').blur();
    });

    // Scroll-wheel zoom over the CRT tube.
    var screen = $('atlasScreen');
    screen.addEventListener('wheel', function (e) {
      e.preventDefault();
      spin = false;
      var factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
      cam.zoom = Math.max(0.45, Math.min(2.6, +(cam.zoom * factor).toFixed(3)));
      draw();
    }, { passive: false });

    // Drag to rotate the globe (or pan the flat map).
    screen.addEventListener('pointerdown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      drag = { x: e.clientX, y: e.clientY, lon: cam.lon, lat: cam.lat };
      spin = false;
      screen.classList.add('dragging');
      try { screen.setPointerCapture(e.pointerId); } catch (err) {}
    });
    screen.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      cam.lon = (drag.lon - dx * 0.8 + 540) % 360 - 180;
      cam.lat = Math.max(-85, Math.min(85, drag.lat + dy * 0.7));
      draw();
    });
    function endDrag() { drag = null; screen.classList.remove('dragging'); }
    screen.addEventListener('pointerup', endDrag);
    screen.addEventListener('pointercancel', endDrag);

    var t0 = Date.now();
    setInterval(function () {
      var ms = Date.now() - t0;
      $('tc').textContent = 'TC ' + String(Math.floor(ms / 3600000)).padStart(2, '0') + ':' +
        String(Math.floor(ms / 60000) % 60).padStart(2, '0') + ':' +
        String(Math.floor(ms / 1000) % 60).padStart(2, '0') + ':' +
        String(Math.floor(ms / 40) % 25).padStart(2, '0');
    }, 40);
    // Slow auto-spin of the globe when idle.
    setInterval(function () {
      if (!spin || mode !== 'globe' || drag || document.hidden) return;
      cam.lon = (cam.lon + 0.18 + 540) % 360 - 180;
      draw();
    }, 120);
    // Animate drifting creature / probe vessel when those plugins are active.
    setInterval(function () {
      if (mode !== 'globe' || document.hidden || drag) return;
      if (plugins.creatures || plugins.boats) draw();
    }, 320);

    addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ($('help').classList.contains('on')) { if (e.key === 'Escape') help(false); return; }
      var k = e.key.toLowerCase(), ok = true;
      if (k === 'h') cam.lon = (cam.lon - 8 + 540) % 360 - 180;
      else if (k === 'l') cam.lon = (cam.lon + 8 + 540) % 360 - 180;
      else if (k === 'k') cam.lat = Math.min(85, cam.lat + 6);
      else if (k === 'j') cam.lat = Math.max(-85, cam.lat - 6);
      else if (k === 'a' || k === '+' || k === '=') cam.zoom = Math.min(2.6, +(cam.zoom + 0.12).toFixed(2));
      else if (k === 'z' || k === '-') cam.zoom = Math.max(0.45, +(cam.zoom - 0.12).toFixed(2));
      else if (k === '2') setMode('flat');
      else if (k === '1') setMode('globe');
      else if (k === ' ') { spin = !spin; draw(); }
      else if (k === 'd') plugins.directions = !plugins.directions;
      else if (k === 'w') plugins.weather = !plugins.weather;
      else if (k === 'c') plugins.creatures = !plugins.creatures;
      else if (k === 'b') plugins.boats = !plugins.boats;
      else if (k === '3') glitch();
      else if (k === '?') { help(true); return; }
      else if (k === ':') { $('atlasCmd').focus(); e.preventDefault(); return; }
      else ok = false;
      if (ok) { e.preventDefault(); spin = false; draw(); }
    });
    document.querySelectorAll('.ch[data-cam]').forEach(function (b) {
      b.addEventListener('click', function () {
        spin = false;
        var c = b.dataset.cam;
        if (c === 'in') cam.zoom = Math.min(2.6, +(cam.zoom * 1.22).toFixed(2));
        else if (c === 'out') cam.zoom = Math.max(0.45, +(cam.zoom / 1.22).toFixed(2));
        else if (c === 'left') cam.lon = (cam.lon - 15 + 540) % 360 - 180;
        else if (c === 'right') cam.lon = (cam.lon + 15 + 540) % 360 - 180;
        else if (c === 'up') cam.lat = Math.min(85, cam.lat + 12);
        else if (c === 'down') cam.lat = Math.max(-85, cam.lat - 12);
        draw();
      });
    });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 150); });

    draw(); // sphere rim immediately
    window.PizcaAtlasGlobe.buildMask().then(draw);
    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, 15000);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})();
