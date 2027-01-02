(function () {
  'use strict';
  var G = window.PizcaGrit, $ = function (id) { return document.getElementById(id); };
  $('chrome').innerHTML = G.chrome('grit-weather.html', 'weather.exe /wind /signal');
  $('foot').innerHTML = G.foot();
  var cam = { lon: -6, lat: 34, zoom: 1.05 }, mode = 'arrows', t = 0, feed = null, bl = [], point = null;
  var ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  var stage = $('stage');

  function drawMap() {
    window.PizcaAtlasTiles.render($('mapPre'), {
      cols: 140, rows: 34, camera: cam, blips: bl,
      onProgress: function (done, total, tz) { $('osdRight').textContent = 'tiles ' + done + '/' + total + ' z' + tz + ' · ' + mode.toUpperCase(); }
    });
    drawWind();
  }
  function drawWind() {
    var W = 280, H = 136, out = [];
    bl.forEach(function (b) {
      var mx = G.mercX(b.lon), my = G.mercY(b.lat);
      var cx = 140 * cam.zoom, cy = 68 * cam.zoom;
      var sx = (mx - G.mercX(cam.lon)) * cx + W / 2;
      var sy = (my - G.mercY(cam.lat)) * cy + H / 2;
      if (sx < 6 || sx > W - 6 || sy < 6 || sy > H - 6) return;
      var bearing = Math.atan2(-3.7 - b.lon, 40.4 - b.lat) / Math.PI + 1;
      var idx = Math.round(bearing * 4) % 8;
      var spd = Math.min(28, Math.max(1, Math.round(b.n / 7)));
      var drift = mode === 'trails' ? (t % 18) : 0;
      var dx = [1, 0.7, 0, -0.7, -1, -0.7, 0, 0.7][idx], dy = [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7][idx];
      var el = document.createElement('span');
      el.style.left = (sx + dx * drift) / W * 100 + '%';
      el.style.top = (sy + dy * drift) / H * 100 + '%';
      el.style.color = spd > 12 ? '#ff2a00' : spd > 5 ? '#ffaa00' : '#39ff39';
      el.textContent = (mode === 'trails' ? ARROWS[idx] + '···' : ARROWS[idx] + spd);
      out.push(el);
    });
    var layer = $('windLayer'); layer.replaceChildren.apply(layer, out);
  }
  function pointWin(x, y) {
    var rect = $('mapPre').getBoundingClientRect();
    var nx = (x - rect.left) / rect.width - 0.5, ny = (y - rect.top) / rect.height - 0.5;
    var lon = cam.lon + nx * 360 / cam.zoom, lat = G.unmercLat(G.mercY(cam.lat) + ny / cam.zoom);
    point = [lon, lat];
    var sea = G.sampleSea(lon, lat);
    var hits = bl.reduce(function (s, b) { return s + Math.max(0, 12 - Math.hypot(b.lon - lon, b.lat - lat) / 6); }, 0);
    var wind = Math.min(28, Math.round(hits / 3));
    $('wxbody').innerHTML =
      '<b>' + lat.toFixed(2) + '°N ' + lon.toFixed(2) + '°E</b><br>' +
      'SUPERFICIE: ' + (sea ? 'MAR / OCÉANO' : 'TIERRA') + '<br>' +
      'SEÑAL: ' + Math.round(hits) + ' hits · viento ' + wind + ' m/s<br>' +
      'TEMP: ' + (12 + Math.round(hits / 8)) + '°C (score)<br>' +
      'LLUVIA: ' + (feed && feed.summary ? feed.summary.canaries : 0) + ' canaries<br>' +
      'NUBES: ' + (feed && feed.summary ? feed.summary.artex_high : 0) + ' ARTEX';
  }
  stage.addEventListener('click', function (e) { if (e.target.closest('.win')) return; pointWin(e.clientX, e.clientY); });
  G.feed().then(function (f) {
    feed = f; bl = G.blips(f);
    $('forecast').textContent = 'HORA  TEMP(score)  VIENTO(hits)  LLUVIA(canaries)  PROB  CIELO\n' +
      (f.daily || []).slice(-12).map(function (d, i) {
        return String(12 + i).padStart(2, '0') + ':00  ' + String(10 + Math.round(d.probes / 14)).padStart(3) + '°C       ' +
          String(Math.round(d.probes / 4)).padStart(3) + ' m/s       ' + String(d.canary || 0).padStart(2) + ' mm          ' +
          String(Math.min(99, Math.round(d.probes / 2))).padStart(2) + '%   ' + (d.probes > 40 ? 'TORMENTA' : d.probes > 10 ? 'NUBOSO' : 'DESPEJADO');
      }).join('\n');
    drawMap();
  }).catch(function () { drawMap(); });
  function step() { t++; if (mode === 'trails') drawWind(); }
  setInterval(step, 120);
  function setMode(m) {
    mode = m;
    document.querySelectorAll('.pad button[data-w]').forEach(function (b) { b.classList.toggle('on', b.dataset.w === m); });
    drawWind();
  }
  document.querySelectorAll('.pad button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.w) setMode(b.dataset.w);
      else if (b.dataset.cam === 'a') cam.zoom = Math.min(3, +(cam.zoom + 0.2).toFixed(2));
      else if (b.dataset.cam === 'z') cam.zoom = Math.max(0.7, +(cam.zoom - 0.2).toFixed(2));
      else if (b.dataset.cam === 'left') cam.lon = (cam.lon - 10 + 540) % 360 - 180;
      else if (b.dataset.cam === 'right') cam.lon = (cam.lon + 10 + 540) % 360 - 180;
      drawMap();
    });
  });
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'w') setMode(mode === 'arrows' ? 'trails' : 'arrows');
    else if (k === '+' || k === 'a') cam.zoom = Math.min(3, +(cam.zoom + 0.2).toFixed(2));
    else if (k === '-' || k === 'z') cam.zoom = Math.max(0.7, +(cam.zoom - 0.2).toFixed(2));
    else return;
    e.preventDefault(); drawMap();
  });
})();
