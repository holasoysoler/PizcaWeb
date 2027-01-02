(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var STAGES = [
    { a: '→', t: '/.env', m: 'GET', d: 'token único emitido' },
    { a: '↘', t: '/admin/login', m: 'POST', d: 'reúso de credencial falsa' },
    { a: '→', t: '/c/<hash>', m: 'CALLBACK', d: 'canary AWS activado' },
    { a: '↗', t: 'api.pizca.me', m: 'TLS', d: 'guest token del maze' },
    { a: '↓', t: '*.pizca.me', m: 'TRAPMAN', d: 'host revelado por pista' },
    { a: '■', t: 'EN MAZE', m: 'END', d: 'sin salida · solo registro' }
  ];
  var ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  var st = { mode: 'arrows', suspect: 0, block: 0, play: true, t: 0 };
  var feed = null, wf = [];

  function blockText(n) {
    var d = feed.daily[n] || { label: '--/--', probes: 0, artex: 0, canary: 0 };
    return d.label + '  ' + String(d.probes).padStart(4, ' ') + ' sondas  ' + String(d.artex).padStart(3, ' ') + ' ARTEX  ' + String(d.canary || 0).padStart(2, ' ') + ' canaries';
  }

  function draw() {
    if (!feed) return;
    var max = Math.max.apply(null, feed.daily.map(function (d) { return d.probes; }).concat([1]));
    // Waterfall: 30 vertical intensity columns, scrolling like weather rain.
    var lines = [];
    for (var y = 0; y < 26; y++) {
      var row = '';
      for (var x = 0; x < 54; x++) {
        var idx = (x + st.t) % feed.daily.length;
        var d = feed.daily[idx];
        var level = Math.min(7, Math.round(d.probes / max * 7));
        var glyph = ['⠄', '⠁', '⠃', '⠇', '⠏', '⠟', '⠿', '⣿'][level];
        var hit = y === (st.block % 26);
        if (hit) row += '═';
        else if (d.canary && y % 7 === 0) row += '◈';
        else row += glyph;
      }
      lines.push(row);
    }
    $('waterfall').textContent = lines.join('\n');
    $('wMode').textContent = st.mode.toUpperCase() + ' · ' + (st.play ? 'RX' : 'HOLD');

    // Oscilloscope: waveform of daily probes with wind-like direction arrows.
    var wave = [];
    for (var i = 0; i < 34; i++) {
      var q = (i + st.t) % feed.daily.length;
      var n = feed.daily[q].probes / max;
      var bars = Math.round(n * 34);
      var dir = ARROWS[(q + Math.round(st.t / 3)) % 8];
      wave.push(String(feed.daily[q].label).padStart(5, ' ') + ' ' +
        (st.mode === 'arrows' ? dir + String(Math.round(n * 28)).padStart(2, ' ') : '·'.repeat(Math.max(1, bars % 5)) + '···') +
        ' ' + '⣿'.repeat(bars) + '░'.repeat(34 - bars));
    }
    $('scope').textContent = wave.join('\n');

    // Kill-chain ladder for the selected suspect.
    var ua = (feed.uas && feed.uas[st.suspect % feed.uas.length]) || { label: 'unknown', count: 0 };
    var cc = (feed.countryStats && feed.countryStats[st.suspect % feed.countryStats.length]) || { cc: '??', count: 0 };
    $('suspect').textContent = 'SUSPECT ' + (st.suspect + 1) + '/' + feed.countryStats.length;
    $('ladder').innerHTML = '<div style="color:var(--amber);padding:4px 2px;border-bottom:1px solid var(--dim)">' +
      'FROM ' + cc.cc + ' / ' + esc(ua.label.slice(0, 20)) + '<br>TO PIZCA · ' + cc.count + ' hits · score ' + Math.min(99, Math.round(ua.count / 2) + 12) + '</div>' +
      STAGES.map(function (s, i) {
        return '<div class="r' + (i === st.block % STAGES.length ? ' on' : '') + '" data-stage="' + i + '">' +
          '<span class="n">' + s.a + '</span><span>' + s.t + '<br><span style="color:var(--dim)">' + s.d + '</span></span><span class="v">' + s.m + '</span></div>';
      }).join('');
    $('readout').textContent =
      '══ VENTANA DE PUNTO · BLOQUE ' + String(st.block).padStart(2, '0') + ' ══\n' +
      'DÍA        : ' + blockText(st.block % feed.daily.length) + '\n' +
      'SOSPECHOSO : ' + cc.cc + ' · ' + ua.label + ' (' + ua.count + ' peticiones)\n' +
      'FASE ACTIVA: ' + STAGES[st.block % STAGES.length].t + ' · ' + STAGES[st.block % STAGES.length].d + '\n' +
      'TEMP (score): ' + (12 + Math.round((feed.daily[st.block % feed.daily.length].probes || 0) / 14)) + '°C\n' +
      'VIENTO (hits): ' + Math.round((feed.daily[st.block % feed.daily.length].probes || 0) / 4) + ' m/s · ' + ARROWS[st.block % 8] + '\n' +
      'LLUVIA (canaries): ' + (feed.daily[st.block % feed.daily.length].canary || 0) + ' mm\n' +
      'TLP:CLEAR · IP enmascarada · sin capturas de body';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  fetch('/api/public-feed', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (f) {
    feed = f;
    var s = f.summary || {};
    $('kSources').textContent = s.sources || 0;
    $('kProbes').textContent = s.probes || 0;
    $('kArtex').textContent = s.artex_high || 0;
    $('kCanary').textContent = s.canaries || 0;
    $('ticker').textContent = (f.captures || []).map(function (c) {
      return 'RX ' + c.time + ' ' + c.cc + ' ' + c.ip + ' ' + c.path + ' ' + c.outcome + ' sc=' + c.score;
    }).join('  ///  ') + '  ///  TLP:CLEAR · NO EXEC · NO HACK BACK  ///  ';
    draw();
  }).catch(function () {});

  function act(a) {
    if (a === 'w') st.mode = st.mode === 'arrows' ? 'trails' : 'arrows';
    else if (a === 'd') st.suspect = (st.suspect + 1) % 8;
    else if (a === 'p') st.play = !st.play;
    else if (a === 'up') st.block = Math.max(0, st.block - 1);
    else if (a === 'down') st.block = Math.min(29, st.block + 1);
    else if (a === 'f') { var g = document.querySelector('.storm-grid'); g.classList.remove('is-glitch'); void g.offsetWidth; g.classList.add('is-glitch'); setTimeout(function () { g.classList.remove('is-glitch'); }, 500); }
    draw();
  }
  document.querySelectorAll('.storm-pad button').forEach(function (b) { b.addEventListener('click', function () { act(b.dataset.s); }); });
  $('ladder').addEventListener('click', function (e) {
    var r = e.target.closest('[data-stage]'); if (r) { st.block = +r.dataset.stage; draw(); }
  });
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'w') act('w');
    else if (k === 'd') act('d');
    else if (k === 'p') act('p');
    else if (k === 'arrowup') act('up');
    else if (k === 'arrowdown') act('down');
    else if (k === 'f') act('f');
    else return;
    e.preventDefault();
  });
  setInterval(function () { if (st.play) { st.t++; st.block = (st.block + 1) % 30; draw(); } }, 700);
})();
