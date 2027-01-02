(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  fetch('/api/public-feed', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (f) {
    var s = f.summary || {}, funnel = f.funnel || [], top = (funnel[0] || {}).count || 1;
    $('rpt').textContent =
      '══════════════════════════════════════════════════════════════════════\n' +
      ' INFORME CTI · PIZCA // 001 · TLP:CLEAR · ' + new Date().toISOString().slice(0, 19) + ' UTC\n' +
      '══════════════════════════════════════════════════════════════════════\n\n' +
      ' FUENTES ÚNICAS ............. ' + (s.sources || 0) + '\n' +
      ' SONDAS REGISTRADAS ......... ' + (s.probes || 0) + '\n' +
      ' PERFILES ARTEX (SCORE>=60) . ' + (s.artex_high || 0) + '\n' +
      ' HONEYTOKENS REUTILIZADOS ... ' + (s.canaries || 0) + '\n' +
      ' PAÍSES OBSERVADOS .......... ' + (s.countries || 0) + '\n\n' +
      ' EMBUDO:\n' + funnel.map(function (x) {
        return '  ' + x.label.toUpperCase().slice(0, 22).padEnd(24) + String(x.count).padStart(4) + ' ' + '█'.repeat(Math.round(x.count / top * 20));
      }).join('\n') + '\n\n' +
      ' NOTA: señuelos inertes, sin ejecución remota, sin hack back.\n' +
      ' IPs truncadas a.b.c.x y hash salado SHA-256. Sin capturas de body.';
    $('uas').textContent = (f.uas || []).slice(0, 8).map(function (u) {
      return '  ' + u.label.slice(0, 32).padEnd(34) + String(u.count).padStart(4);
    }).join('\n');
    $('ccs').textContent = (f.countryStats || []).slice(0, 10).map(function (c) {
      return '  ' + (c.cc || '??') + '  ' + String(c.count).padStart(4) + '  ' + '▓'.repeat(Math.min(20, Math.round(c.count / 10)));
    }).join('\n');
    $('rows').innerHTML = (f.captures || []).slice(0, 12).map(function (c) {
      return '<tr><td>' + esc(c.time) + '</td><td>' + esc(c.ip) + '</td><td>' + esc(c.cc) + '</td><td>' + esc(c.ua_short) + '</td><td>' + esc(c.path) + '</td><td>' + c.score + '</td><td>' + esc(c.outcome) + '</td></tr>';
    }).join('');
  }).catch(function (e) { $('rpt').textContent = 'NO CARRIER: ' + e.message; });
})();
