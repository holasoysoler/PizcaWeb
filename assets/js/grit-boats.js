(function () {
  'use strict';
  var G = window.PizcaGrit, $ = function (id) { return document.getElementById(id); };
  $('chrome').innerHTML = G.chrome('grit-boats.html', 'boats.exe /drive /probe');
  $('foot').innerHTML = G.foot();
  var state = { lon: -28, lat: 32, hdg: 90, spd: 0, rud: 0, zoom: 1.0, blocked: false, trail: [], hits: 0 };
  var cam = { lon: -28, lat: 32, zoom: 1.4 }, feed = null, bl = [];

  function screenPos(lon, lat) {
    var W = 280, H = 136, cx = 140 * cam.zoom, cy = 68 * cam.zoom;
    return [(G.mercX(lon) - G.mercX(cam.lon)) * cx + W / 2, (G.mercY(lat) - G.mercY(cam.lat)) * cy + H / 2];
  }
  function draw() {
    var tmp = document.createElement('div');
    window.PizcaAtlasTiles.render(tmp, { cols: 140, rows: 34, camera: cam, blips: bl });
    var frag = document.createDocumentFragment();
    tmp.querySelectorAll('pre').forEach(function (p) {
      p.style.left = '50%'; p.style.top = '50%'; p.style.transform = 'translate(-50%,-50%)';
      frag.appendChild(p);
    });
    $('seaMap').replaceChildren(frag);

    var pos = screenPos(state.lon, state.lat);
    var pctX = Math.max(2, Math.min(98, pos[0] / 280 * 100)), pctY = Math.max(2, Math.min(98, pos[1] / 136 * 100));
    $('boat').style.left = pctX + '%'; $('boat').style.top = pctY + '%';
    $('boat').style.transform = 'translate(-50%,-50%) rotate(' + (state.hdg - 90) + 'deg)';
    $('wake').textContent = state.trail.slice(-60).map(function (p) {
      var q = screenPos(p[0], p[1]);
      return q[0] >= 0 && q[0] < 280 && q[1] >= 0 && q[1] < 136 ? '⠿' : '';
    }).join('');
    // ASCII minimap from the real OSM mask
    var mm = [];
    for (var y = 0; y < 10; y++) {
      var row = '';
      for (var x = 0; x < 28; x++) {
        var lon = state.lon + (x - 14) * 2.4, lat = state.lat + (5 - y) * 1.4;
        var isBoat = Math.abs(x - 14) < 1 && Math.abs(y - 5) < 1;
        row += isBoat ? '■' : (G.sampleSea(lon, lat) ? '·' : '▒');
      }
      mm.push(row);
    }
    $('minimap').textContent = 'MINIMAP · 1 CELL ~140km\n' + mm.join('\n');
    $('dSpd').textContent = Math.round(state.spd * 12);
    $('dHdg').textContent = String(Math.round(state.hdg) % 360).padStart(3, '0') + '°';
    $('dRud').textContent = Math.round(state.rud) + '°';
    $('dScore').textContent = Math.min(99, Math.round(state.hits / 4));
    $('osdRight').textContent = 'PORT: OPENFREEMAP · ' + state.lat.toFixed(1) + '°N ' + state.lon.toFixed(1) + '°E · ' + (state.blocked ? 'SHORE!' : 'UNDER WAY');
    $('navlog').textContent =
      'POS ' + state.lat.toFixed(2) + '°N ' + state.lon.toFixed(2) + '°E   HDG ' + Math.round(state.hdg) + '°   SPD ' + Math.round(state.spd * 12) + ' kn\n' +
      'AGUA: ' + (G.sampleSea(state.lon, state.lat) ? 'MAR ABIERTO' : 'COSTA / TIERRA') + '   ESTELA: ' + state.trail.length + ' peticiones\n' +
      'PROBE VESSEL: navega por el océano OSM real hacia los señuelos de pizca.me.\n' +
      'Si toca tierra, el casco se detiene. Sin hack back, sin salida al exterior.';
  }
  function step() {
    state.rud *= 0.85;
    state.hdg = (state.hdg + state.rud * 0.35 + 360) % 360;
    state.spd *= 0.97;
    var r = state.hdg * Math.PI / 180;
    var dLon = Math.sin(r) * state.spd * 0.085, dLat = Math.cos(r) * state.spd * 0.085;
    var nLon = state.lon + dLon, nLat = state.lat + dLat;
    if (G.sampleSea(nLon, nLat)) {
      state.lon = nLon; state.lat = nLat; state.blocked = false;
      state.trail.push([state.lon, state.lat]); if (state.trail.length > 120) state.trail.shift();
      state.hits += 1;
      cam.lon += (state.lon - cam.lon) * 0.12; cam.lat += (state.lat - cam.lat) * 0.12;
    } else { state.spd = 0; state.blocked = true; }
    draw();
  }
  G.mask().then(draw);
  G.feed().then(function (f) { feed = f; bl = G.blips(f); draw(); }).catch(function () {});
  setInterval(step, 110);
  function act(a) {
    if (a === 'up') state.spd = Math.min(18, state.spd + 2.2);
    else if (a === 'down') state.spd = Math.max(-6, state.spd - 1.8);
    else if (a === 'left') state.rud = Math.max(-30, state.rud - 8);
    else if (a === 'right') state.rud = Math.min(30, state.rud + 8);
    else if (a === 'stop') state.spd = 0;
    else if (a === 'zoom') { cam.zoom = cam.zoom > 2.2 ? 1.0 : +(cam.zoom + 0.5).toFixed(2); draw(); }
  }
  document.querySelectorAll('.pad button').forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.b); }); });
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowUp') act('up');
    else if (k === 'ArrowDown') act('down');
    else if (k === 'ArrowLeft') act('left');
    else if (k === 'ArrowRight') act('right');
    else if (k.toLowerCase() === 'f') act('stop');
    else return;
    e.preventDefault();
  });
  draw();
})();
