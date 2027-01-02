(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var tok = '';
  try { tok = sessionStorage.getItem('pizca.tp.token') || ''; } catch (e) {}

  function load() {
    return fetch('/api/trapman-dashboard?view=overview', { headers: { Authorization: 'Bearer ' + tok } })
      .then(function (r) {
        if (r.status === 401) { $('err').textContent = '401 · TOKEN INCORRECTO'; $('gate').hidden = false; $('dash').hidden = true; return null; }
        if (!r.ok) { $('err').textContent = 'HTTP ' + r.status; $('gate').hidden = false; return null; }
        return r.json();
      })
      .then(function (j) {
        if (!j) return;
        $('gate').hidden = true; $('dash').hidden = false;
        var t = j.totals || {};
        $('v1').textContent = t.operators || 0;
        $('v2').textContent = t.hosts || 0;
        $('v3').textContent = t.requests || 0;
        $('v4').textContent = t.baits_used || 0;
        $('sess').innerHTML = (j.sessions || []).slice(0, 15).map(function (s) {
          return '<tr><td>' + esc(s.ip) + '</td><td>' + esc(s.verdict || s.persona || '-') + '</td><td>' + (s.depth || 0) + '</td><td>' + (s.baits || 0) + '</td><td>' + (s.requests || 0) + '</td><td>' + esc(s.last || '-') + '</td></tr>';
        }).join('') || '<tr><td colspan=6>SIN SESIONES AÚN</td></tr>';
        var k = j.learned || {};
        $('tech').textContent = JSON.stringify(k.techniques || k, null, 1).slice(0, 1400);
      })
      .catch(function (e) { $('err').textContent = 'ERROR: ' + e.message; });
  }

  $('f').addEventListener('submit', function (e) {
    e.preventDefault();
    tok = $('tok').value.trim();
    if (!tok) return;
    try { sessionStorage.setItem('pizca.tp.token', tok); } catch (err) {}
    load();
  });
  if (tok) load();
})();
