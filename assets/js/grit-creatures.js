(function () {
  'use strict';
  var G = window.PizcaGrit, $ = function (id) { return document.getElementById(id); };
  $('chrome').innerHTML = G.chrome('grit-creatures.html', 'creatures.exe /fly /artex');
  $('foot').innerHTML = G.foot();

  var CREATURES = [
    { name: 'KRAKEN', art: [
      '              .  *  .',
      '        .   /\\ | /\\   .',
      '     ~~~\\___\\|/___/~~~',
      '   ~~~   /  (●●)  \\   ~~~',
      '  ~~~  /|  /~~\\  |\\  ~~~',
      '        / |  |  | \\',
      '      ~~  |  |  |  ~~',
      '    ~   ~~  ~  ~  ~~   ~',
      '  ~    ~    ~  ~    ~    ~'] },
    { name: 'WYVERN', art: [
      '               /\\',
      '      ______ _/  \\_ ______',
      '  ___/  /  /  (●  ●)  \\  \\  \\___',
      ' /__  /__/  /  \\____/  \\  \\__  \\',
      '    \\/  \\__/  /\\  /\\  \\__/  \\/',
      '          __/  \\/  \\__',
      '         /  /\\  /\\  \\',
      '       ~~  /  \\/  \\  ~~',
      '          *   ~~   *'] },
    { name: 'DRAGON', art: [
      '        *                    _',
      '   ~~~~~\\______             / \\    *',
      '  ~~  ___/  (●●)\\___________/   \\____',
      '     /  /\\   ~~   /\\  /\\  /\\  /\\  /\\',
      '  ~~/  /  \\__~~__/  \\/  \\/  \\/  \\/  \\',
      '    /  /\\   ~~   /\\  /\\  /\\  /\\  /\\',
      '   /__/  \\__~~__/  \\/  \\/  \\/  \\/  \\',
      ' ~~      ~~   *   ~~   *   ~~    ~~'] },
    { name: 'PHOENIX', art: [
      '             \\  |  /',
      '          \\   (●)   /',
      '      ____\\__/|||\\__/____',
      '  ___/ / / /  |||  \\ \\ \\ \\___',
      ' /__ / / /   /|||\\   \\ \\ \\ \\__',
      '    \\ \\ \\  /  |||  \\  / / /',
      '     \\_\\_\\/  / | \\  \\/_/_/',
      '        ~~~  /  |  \\  ~~~',
      '            *  ~~  *'] },
    { name: 'WHALE', art: [
      '          .     *     .',
      '      ____/\\_________/\\____',
      '  ___/  (●)   ~~~~~~~    \\  \\___',
      ' /   \\___________________/    \\',
      ' \\____/  /  /  /  /  /  \\_____/',
      '     ~~~/  /  /  /  /  ~~~',
      '   ~    \\/  \\/  \\/  \\/    ~',
      '  ~   ~    ~   *   ~    ~   ~'] }
  ];
  var state = { idx: 0, hdg: 0, spd: 540, alt: 370, lon: -6, lat: 28, riding: false, t: 0 };
  var feed = null, bl = [];

  function render() {
    var W = 150, H = 26, lines = [];
    // Horizon terrain silhouette sampled from real OSM land mask along current heading.
    for (var y = 0; y < H; y++) {
      var row = '';
      for (var x = 0; x < W; x++) {
        var depth = H - y;
        var ang = (state.hdg + (x - W / 2) * 0.35) * Math.PI / 180;
        var d = depth * 0.045;
        var lon = state.lon + Math.sin(ang) * d, lat = state.lat + Math.cos(ang) * d;
        var land = !G.sampleSea(lon, lat);
        var ridge = land ? Math.max(0, 11 - Math.abs((x * 7 + Math.round(d * 40)) % 17)) : 0;
        row += (depth < ridge + 2) ? (depth % 3 === 0 ? '▓' : '▒') : (land ? (x + y) % 3 === 0 ? '⠿' : '⠄' : (x + y) % 4 === 0 ? '⠄' : ' ');
      }
      lines.push(row);
    }
    $('horizon').style.cssText = 'left:0;right:0;bottom:0;text-align:center;';
    $('horizon').textContent = lines.join('\n');

    var c = CREATURES[state.idx];
    var sway = Math.round(Math.sin(state.t / 14) * 4), bob = Math.round(Math.cos(state.t / 18) * 2);
    $('creatureLayer').style.cssText = 'left:calc(50% - 90px + ' + sway + 'px);top:' + (34 + bob) + '%;';
    $('creatureLayer').textContent = c.art.join('\n');
    var ua = (feed && feed.uas && feed.uas[state.idx]) || { label: 'artex-unknown', count: 0 };
    var cc = bl[state.idx] || { code: '??', n: 0 };
    $('creatureLabel').textContent = c.name + ' // ' + ua.label + ' · ' + cc.code + ' · ' + cc.n + ' HITS';
    $('osdRight').textContent = 'HDG ' + String(Math.round(state.hdg) % 360).padStart(3, '0') + '° · ALT ' + Math.round(state.alt) + 'm · SPD ' + Math.round(state.spd) + ' km/h';
    $('dHdg').textContent = String(Math.round(state.hdg) % 360).padStart(3, '0') + '°';
    $('dSpd').textContent = Math.round(state.spd);
    $('dAlt').textContent = Math.round(state.alt);
    $('dossier').textContent =
      '══ CRIATURA ' + (state.idx + 1) + '/5 · ' + c.name + ' ══\n' +
      'PERFIL DE AGENTE: ' + ua.label + ' (' + ua.count + ' peticiones)\n' +
      'ORIGEN OBSERVADO: ' + cc.code + ' · ' + cc.n + ' impactos\n' +
      'COMPORTAMIENTO: vuela sobre el terreno real de OpenStreetMap,\n' +
      '  rodea el sensor y busca archivos inertes (/.env, /.git/config).\n' +
      'MODO: ' + (state.riding ? 'MOUNTADO EN LA CABEZA' : 'ACOMPAÑANDO AL CAMPO DE VUELO') + '\n' +
      'NO HAY MALWARE · NO HAY EJECUCIÓN · SOLO TELEMETRÍA';
    document.querySelectorAll('.pad button[data-p]').forEach(function (b, i) { b.classList.toggle('on', i === state.idx); });
  }

  G.feed().then(function (f) {
    feed = f; bl = G.blips(f);
    $('profiles').innerHTML = CREATURES.map(function (c, i) {
      var u = (f.uas && f.uas[i]) || { label: 'unknown', count: 0 };
      return '<div class="' + (i === 0 ? 'sel' : '') + '"><b>' + (i + 1) + '</b> ' + c.name + ' · ' + G.esc(u.label.slice(0, 16)) + '</div>';
    }).join('');
  }).catch(function () {});

  function step() {
    state.t++;
    state.hdg = (state.hdg + (state.riding ? 0.9 : 0.35) + 360) % 360;
    var r = state.hdg * Math.PI / 180;
    state.lon = (state.lon + Math.sin(r) * state.spd / 40000 + 540) % 360 - 180;
    state.lat = Math.max(-80, Math.min(80, state.lat + Math.cos(r) * state.spd / 40000));
    render();
  }
  G.mask().then(render);
  setInterval(step, 90);
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k >= '1' && k <= '5') { state.idx = +k - 1; render(); }
    else if (k === 'ArrowUp') { state.spd = Math.min(1200, state.spd + 60); state.alt += 20; render(); }
    else if (k === 'ArrowDown') { state.spd = Math.max(120, state.spd - 60); state.alt = Math.max(20, state.alt - 20); render(); }
    else if (k === 'ArrowLeft') { state.hdg = (state.hdg - 8 + 360) % 360; render(); }
    else if (k === 'ArrowRight') { state.hdg = (state.hdg + 8) % 360; render(); }
    else if (k.toLowerCase() === 'r') { state.riding = !state.riding; render(); }
    else return;
    e.preventDefault();
  });
  document.querySelectorAll('.pad button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.p) state.idx = +b.dataset.p - 1;
      else if (b.dataset.cam === 'left') state.hdg = (state.hdg - 10 + 360) % 360;
      else if (b.dataset.cam === 'right') state.hdg = (state.hdg + 10) % 360;
      else if (b.dataset.cam === 'up') state.spd = Math.min(1200, state.spd + 60);
      else if (b.dataset.cam === 'down') state.spd = Math.max(120, state.spd - 60);
      else if (b.dataset.cam === 'ride') state.riding = !state.riding;
      render();
    });
  });
  render();
})();
