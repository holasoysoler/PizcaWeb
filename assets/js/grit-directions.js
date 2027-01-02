(function () {
  'use strict';
  var G = window.PizcaGrit, $ = function (id) { return document.getElementById(id); };
  $('chrome').innerHTML = G.chrome('grit-directions.html', 'directions.exe /kill-chain');
  $('foot').innerHTML = G.foot();
  var STEPS = [
    { arrow: '→', label: '/.env', detail: 'token único emitido', mode: 'HTTP GET' },
    { arrow: '↘', label: '/admin/login', detail: 'reúso de credencial falsa', mode: 'HTTP POST' },
    { arrow: '→', label: '/c/<hash>', detail: 'canary AWS + token', mode: 'CALLBACK' },
    { arrow: '↗', label: 'api.pizca.me', detail: 'guest token en el maze', mode: 'DNS / TLS' },
    { arrow: '↓', label: '*.pizca.me', detail: 'host revelado por pista', mode: 'TRAPMAN' },
    { arrow: '■', label: 'EN MAZE', detail: 'sin salida · solo registro', mode: 'END' }
  ];
  var cam = { lon: -6, lat: 34, zoom: 1.05 }, routes = [], ri = 0, si = 0, fly = false, flyT = 0;
  function slerp(a, b, t) {
    var p = a[0] * Math.PI / 180, q = a[1] * Math.PI / 180, r = b[0] * Math.PI / 180, s = b[1] * Math.PI / 180;
    var x1 = Math.cos(q) * Math.cos(p), y1 = Math.cos(q) * Math.sin(p), z1 = Math.sin(q);
    var x2 = Math.cos(s) * Math.cos(r), y2 = Math.cos(s) * Math.sin(r), z2 = Math.sin(s);
    var d = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2)), o = Math.acos(d);
    if (o < 1e-6) return a;
    var k = Math.sin(o), w1 = Math.sin((1 - t) * o) / k, w2 = Math.sin(t * o) / k;
    var x = w1 * x1 + w2 * x2, y = w1 * y1 + w2 * y2, z = w1 * z1 + w2 * z2;
    return [Math.atan2(y, x) * 180 / Math.PI, Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI];
  }
  function draw() {
    var r = routes[ri];
    if (!r) return;
    if (fly) { flyT = (flyT + 0.012) % 1; var p = slerp([r.from.lon, r.from.lat], [-3.7, 40.4], flyT); cam.lon = p[0]; cam.lat = p[1]; }
    var W = 280, H = 136, route = new Uint8Array(W * H);
    var cx = 140 * cam.zoom, cy = 68 * cam.zoom;
    for (var s = 0; s <= 140; s++) {
      var g = slerp([r.from.lon, r.from.lat], [-3.7, 40.4], s / 140);
      var x = Math.round((G.mercX(g[0]) - G.mercX(cam.lon)) * cx + W / 2);
      var y = Math.round((G.mercY(g[1]) - G.mercY(cam.lat)) * cy + H / 2);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var rx = x + dx, ry = y + dy;
        if (rx >= 0 && rx < W && ry >= 0 && ry < H) route[ry * W + rx] = 1;
      }
    }
    var out = '', cols = 140, rows = 34;
    for (var gy = 0; gy < rows; gy++) {
      for (var gx = 0; gx < cols; gx++) {
        var d = [];
        for (var k = 0; k < 8; k++) {
          var px = gx * 2 + ((k >= 3 && k <= 5) || k === 7 ? 1 : 0);
          var py = gy * 4 + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 0 : k === 4 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 3);
          d.push(route[py * W + px] ? 1 : 0);
        }
        out += G.braille(d);
      }
      out += '\n';
    }
    function paintRoute() {
      var old = $('dirMap').querySelector('.bm-route');
      if (old) old.remove();
      var rp = document.createElement('pre');
      rp.className = 'bm-route';
      rp.textContent = out;
      $('dirMap').appendChild(rp);
      $('dirMap').querySelectorAll('pre').forEach(function (p) {
        p.style.left = '50%'; p.style.top = '50%'; p.style.transform = 'translate(-50%,-50%)';
      });
    }
    window.PizcaAtlasTiles.render($('dirMap'), {
      cols: cols, rows: rows, camera: cam, blips: [],
      onProgress: function (done, total) { if (done === total) paintRoute(); }
    });
    paintRoute();

    var dist = Math.round(Math.hypot(r.from.lon + 3.7, r.from.lat - 40.4) * 111);
    $('dirCount').textContent = (ri + 1) + ' OF ' + routes.length;
    $('dirFrom').textContent = r.from.code + ' → PIZCA (ES)\n' + r.from.n + ' hits';
    $('osdRight').textContent = 'ROUTE ' + (ri + 1) + ' OF ' + routes.length + ' · ' + dist + ' km · ' + (fly ? 'FLYING' : 'IDLE');
    $('dirBody').innerHTML = '<b>' + r.from.code + ' → PIZCA (ES)</b><br>' + dist + ' km · ' + (12 + Math.round(dist / 180)) + ' min · ' + r.from.n + ' hits<br><br>' +
      STEPS.map(function (st, i) {
        return '<div class="step' + (i === si ? ' sel' : '') + '"><b>' + st.arrow + '</b><span>' + st.label + ' · ' + st.detail + '</span></div>';
      }).join('');
    $('chain').textContent = STEPS.map(function (st, i) {
      return String(i + 1).padStart(2, '0') + '  ' + st.arrow + '  ' + st.label.padEnd(18) + ' ' + st.mode.padEnd(10) + ' ' + st.detail + (i === si ? '   ◀ SELECTED' : '');
    }).join('\n');
  }
  G.feed().then(function (f) {
    routes = G.blips(f).filter(function (b) { return b.code !== 'ES'; }).slice(0, 8).map(function (b) { return { from: b }; });
    try { draw(); } catch (err) { $('dirBody').textContent = 'DRAW ERR: ' + err.message; }
  }).catch(function (err) { $('dirBody').textContent = 'FEED ERR: ' + err.message; });
  setInterval(function () { if (fly) draw(); }, 90);
  document.querySelectorAll('.pad button').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = b.dataset.d;
      if (d === 'n') { ri = (ri + 1) % Math.max(1, routes.length); fly = false; }
      else if (d === 'p') fly = !fly;
      else if (d === 'j') si = Math.min(STEPS.length - 1, si + 1);
      else if (d === 'k') si = Math.max(0, si - 1);
      else if (d === 'a') cam.zoom = Math.min(3, +(cam.zoom + 0.2).toFixed(2));
      else if (d === 'z') cam.zoom = Math.max(0.7, +(cam.zoom - 0.2).toFixed(2));
      draw();
    });
  });
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'n') ri = (ri + 1) % Math.max(1, routes.length);
    else if (k === 'p') fly = !fly;
    else if (k === 'j') si = Math.min(STEPS.length - 1, si + 1);
    else if (k === 'k') si = Math.max(0, si - 1);
    else return;
    e.preventDefault(); draw();
  });
})();
