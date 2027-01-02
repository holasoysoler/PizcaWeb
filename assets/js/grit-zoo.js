(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SPECIMENS = [
    { name: 'KRAKEN', latin: 'artex.recon', art: [
      '                    .  *  .',
      '          .    /\\  |  /\\    .',
      '       ~~~\\___/  \\_|_/  \\___/~~~',
      '     ~~~   /   (██●  ●██)   \\   ~~~',
      '    ~~~  /|   /  ~~~~~~  \\   |\\  ~~~',
      '          / |  |  |  |  |  | \\',
      '        ~~  |  |  |  |  |  |  ~~',
      '      ~   ~~ |  |  |  |  | ~~   ~',
      '    ~    ~  ~~ ~  ~  ~  ~~  ~    ~',
      '   ~   ~     ~   *  *   ~     ~   ~'] },
    { name: 'WYVERN', latin: 'curl.scanner', art: [
      '                  /\\',
      '        ______  _/  \\_  ______',
      '    ___/  /  /  (●  ●)  \\  \\  \\___',
      '   /__  /__/  /  \\____/  \\  \\__  \\',
      '      \\/  \\__/  /\\  /\\  \\__/  \\/',
      '            __/  \\/  \\__',
      '           /  /\\  /\\  \\',
      '         ~~  /  \\/  \\  ~~',
      '       *     /  ~~  \\     *'] },
    { name: 'DRAGON', latin: 'python.requests', art: [
      '        *                         _',
      '   ~~~~~\\______                  / \\    *',
      '  ~~  ___/  (●●)\\_______________/   \\____',
      '     /  /\\   ~~   /\\  /\\  /\\  /\\  /\\  /\\',
      '  ~~/  /  \\__~~__/  \\/  \\/  \\/  \\/  \\/  \\',
      '    /  /\\   ~~   /\\  /\\  /\\  /\\  /\\  /\\',
      '   /__/  \\__~~__/  \\/  \\/  \\/  \\/  \\/  \\',
      ' ~~      ~~   *   ~~   *   ~~    ~~'] },
    { name: 'PHOENIX', latin: 'go.http.client', art: [
      '                \\  |  /',
      '             \\   (●)   /',
      '         ____\\__/|||\\__/____',
      '     ___/ / / /  |||  \\ \\ \\ \\___',
      '    /__ / / /   /|||\\   \\ \\ \\ \\__',
      '       \\ \\ \\  /  |||  \\  / / /',
      '        \\_\\_\\/  / | \\  \\/_/_/',
      '           ~~~  /  |  \\  ~~~',
      '               *  ~~  *'] },
    { name: 'WHALE', latin: 'artex.custom', art: [
      '             .      *      .',
      '         ____/\\____________/\\____',
      '     ___/  (●)   ~~~~~~~~~~~   \\  \\___',
      '    /   \\_______________________/    \\',
      '    \\____/  /  /  /  /  /  /  \\_____/',
      '        ~~~/  /  /  /  /  /  ~~~',
      '      ~    \\/  \\/  \\/  \\/  \\/    ~',
      '     ~   ~    ~   *   *   ~    ~   ~'] }
  ];
  var st = { idx: 0, orbit: 0, zoom: 1, ride: false, paused: false, t: 0 };
  var feed = null;

  function metrics(i) {
    var ua = (feed && feed.uas && feed.uas[i]) || { label: 'artex-unknown', count: 0 };
    var cc = (feed && feed.countryStats && feed.countryStats[i]) || { cc: '??', count: 0 };
    var score = Math.min(99, Math.round(ua.count / 2) + 12);
    return { ua: ua, cc: cc, score: score, req: ua.count, depth: 1 + (i * 2) % 7 };
  }

  function draw() {
    var s = SPECIMENS[st.idx], m = metrics(st.idx);
    var sway = Math.round(Math.sin(st.orbit * Math.PI / 180 + st.t / 20) * 18);
    var el = $('creature');
    el.textContent = s.art.join('\n');
    el.style.left = 'calc(50% + ' + sway + 'px)';
    el.style.fontSize = (18 * st.zoom).toFixed(1) + 'px';
    el.classList.toggle('hot', st.ride);
    $('zooName').textContent = s.name + ' // ' + m.ua.label + ' · ' + m.cc.cc + ' · ' + m.cc.count + ' HITS';
    $('meter').textContent = 'TOXICIDAD [' + '█'.repeat(Math.round(m.score / 10)) + '░'.repeat(10 - Math.round(m.score / 10)) + '] ' + m.score + '% · ' + (st.ride ? 'MONTADO' : 'OBSERVANDO');
    $('osd').textContent = 'ORBIT ' + String(Math.round(st.orbit + 360) % 360).padStart(3, '0') + '° · ZOOM ' + st.zoom.toFixed(1) + ' · 0.4ms' + (st.paused ? ' · PAUSE' : '');
    $('dScore').textContent = m.score;
    $('dReq').textContent = m.req;
    $('dDepth').textContent = m.depth;
    $('dOrbit').textContent = String(Math.round(st.orbit + 360) % 360).padStart(3, '0') + '°';
    $('dossier').textContent =
      '══ ESPÉCIMEN ' + (st.idx + 1) + '/5 · ' + s.name + ' (' + s.latin + ') ══\n' +
      'CLIENTE DECLARADO : ' + m.ua.label + ' (' + m.req + ' peticiones)\n' +
      'ORIGEN PRINCIPAL  : ' + m.cc.cc + ' · ' + m.cc.count + ' impactos\n' +
      'SCORE DE AMENAZA  : ' + m.score + '/100   ·   PROFUNDIDAD: ' + m.depth + ' hosts\n' +
      'HÁBITAT           : /, /.env, /.git/config, Docker API, /admin/login\n' +
      'COMPORTAMIENTO    : olfatea secretos, reúsa tokens falsos, entra en el maze.\n' +
      'CAPTURA           : solo IP enmascarada a.b.c.x + hash salado SHA-256.\n' +
      'ESTADO            : ' + (st.ride ? 'MONTADO EN LA CABEZA (RIDE MODE)' : 'EN JAULA · SIN EJECUCIÓN');

    // Perspective dot floor (pure ASCII, no geography whatsoever).
    var lines = [];
    for (var y = 0; y < 20; y++) {
      var row = '', depth = y + 1;
      for (var x = 0; x < 150; x++) {
        var persp = Math.abs(x - 75) * (18 - y) / 18;
        var phase = (x * 3 + y * 7 + Math.round(st.orbit / 4) + st.t) % 11;
        row += phase === 0 ? (depth > 12 ? '·' : '⠿') : (persp > 70 ? ' ' : ' ');
      }
      lines.push(row);
    }
    $('floor').textContent = lines.join('\n');
    document.querySelectorAll('.zoo-list .row').forEach(function (r, i) { r.classList.toggle('on', i === st.idx); });
    document.querySelectorAll('.zoo-thumb').forEach(function (b, i) { b.classList.toggle('on', i === st.idx); });
  }

  fetch('/api/public-feed', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (f) {
    feed = f;
    $('list').innerHTML = SPECIMENS.map(function (s, i) {
      var m = metrics(i);
      return '<div class="row' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><span><b>' + (i + 1) + '</b> ' + s.name + '</span><span>' + m.req + '</span></div>';
    }).join('');
    $('thumbs').innerHTML = SPECIMENS.map(function (s, i) {
      return '<button type="button" class="zoo-thumb' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><b>0' + (i + 1) + '</b> ' + s.name + '\n' + s.latin + '</button>';
    }).join('');
    document.querySelectorAll('[data-i]').forEach(function (e) { e.addEventListener('click', function () { st.idx = +e.dataset.i; draw(); }); });
    draw();
  }).catch(function () { draw(); });

  function act(a) {
    if (a >= '1' && a <= '5') st.idx = +a - 1;
    else if (a === 'left') st.orbit -= 12;
    else if (a === 'right') st.orbit += 12;
    else if (a === 'up') st.zoom = Math.min(1.8, +(st.zoom + 0.15).toFixed(2));
    else if (a === 'down') st.zoom = Math.max(0.6, +(st.zoom - 0.15).toFixed(2));
    else if (a === 'ride') st.ride = !st.ride;
    else if (a === 'pause') st.paused = !st.paused;
    draw();
  }
  document.querySelectorAll('.pad button').forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.z); }); });
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if ($('help').classList.contains('on')) { if (k === 'escape') $('help').classList.remove('on'); return; }
    if (k === 'arrowleft') act('left');
    else if (k === 'arrowright') act('right');
    else if (k === 'arrowup') act('up');
    else if (k === 'arrowdown') act('down');
    else if (k === 'r') act('ride');
    else if (k === ' ') act('pause');
    else if (k === '?') { $('help').classList.add('on'); return; }
    else if (k >= '1' && k <= '5') act(k);
    else return;
    e.preventDefault();
  });
  $('helpClose').addEventListener('click', function () { $('help').classList.remove('on'); });
  setInterval(function () { if (!st.paused) { st.t++; st.orbit += st.ride ? 0.9 : 0.25; draw(); } }, 110);
  draw();
})();
