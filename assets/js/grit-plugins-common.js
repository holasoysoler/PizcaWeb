/* Shared gritty-plugin helpers: chrome, real feed, OSM land/sea mask, braille primitives. */
(function (root) {
  'use strict';
  var GEO = { ES:[-3.7,40.4], DE:[10.4,51.2], US:[-98,39], NL:[5.3,52.1], FR:[2.2,46.6], CN:[104,35], GB:[-2,54],
    SG:[103.8,1.3], BR:[-52,-10], RU:[90,60], JP:[138,36], CA:[-106,56], AU:[134,-25], IT:[12.5,42.8], IN:[78,21],
    KR:[128,36], UA:[31,49], PL:[19,52], TR:[35,39], VN:[106,16], MX:[-102,23], SE:[15,62], FI:[26,62],
    LT:[24,55], BE:[4.5,50.6], PK:[69,30], ID:[117,-2], ZA:[24,-29], AR:[-64,-35] };

  function chrome(active, title) {
    var items = [
      ['grit.html', 'GLOBO'],
      ['grit-creatures.html', 'BESTIARIO'],
      ['grit-weather.html', 'VIENTO'],
      ['grit-directions.html', 'RUTA'],
      ['grit-boats.html', 'SONDA'],
      ['grit-reports.html', 'CTI'],
      ['grit-dashboard.html', 'PANEL'],
      ['grit-security.html', 'POLÍTICA']
    ];
    return '<div class="tracking" aria-hidden="true"></div><div class="shell">' +
      '<div class="dosbar"><span>C:\\PIZCA\\PLUGINS&gt; ' + title + '</span><span class="right">[TLP:CLEAR] [OSM / OPENFREEMAP] [NO EXEC]</span></div>' +
      '<header class="topbar"><div class="brand">PIZCA <span class="code">// 001</span> <span style="color:#1e8c1e">GRIMOIRE</span></div>' +
      '<nav class="topnav">' + items.map(function (i) {
        return '<a href="' + i[0] + '"' + (i[0] === active ? ' class="on"' : '') + '>' + i[1] + '</a>';
      }).join('') + '</nav><span class="pill rec">7 SEÑUELOS ARMADOS</span></header>';
  }
  function foot() {
    return '<div class="foot"><span>PABLO SOLER · CYBERSECURITY · OPENFREEMAP © OpenMapTiles · OSM CONTRIBUTORS</span>' +
      '<span><a href="grit.html">← GLOBO</a><a href="grit-reports.html">CTI</a><a href="grit-dashboard.html">PANEL</a><a href="grit-security.html">POLÍTICA</a><a href="/">↗ SITIO ACTUAL (ANTIGUO)</a></span></div></div>';
  }
  function feed() { return fetch('/api/public-feed', { cache: 'no-store' }).then(function (r) { return r.json(); }); }
  function blips(f) {
    return (f && f.countryStats || []).map(function (c) {
      var g = GEO[c.cc];
      return g ? { code: c.cc, n: c.count, lon: g[0], lat: g[1], label: c.cc + ' ' + c.count } : null;
    }).filter(Boolean);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mercX(lon) { return (lon + 180) / 360; }
  function mercY(lat) { var r = Math.max(-85, Math.min(85, lat)) * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; }
  function unmercLat(y) { var n = Math.PI - 2 * Math.PI * y; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
  function paint(container, text, cls) {
    var pre = document.createElement('pre');
    pre.className = cls || 'raw';
    pre.textContent = text;
    container.replaceChildren(pre);
  }
  var BITS = [1,2,4,8,16,32,64,128];
  function braille(dots) { var n = 0x2800; for (var i = 0; i < 8; i++) if (dots[i]) n += BITS[i]; return String.fromCharCode(n); }
  root.PizcaGrit = {
    GEO: GEO, chrome: chrome, foot: foot, feed: feed, blips: blips, esc: esc,
    mercX: mercX, mercY: mercY, unmercLat: unmercLat, paint: paint, braille: braille,
    mask: function () { return root.PizcaAtlasGlobe ? root.PizcaAtlasGlobe.buildMask() : Promise.resolve(null); },
    sampleSea: function (lon, lat) { return root.PizcaAtlasGlobe ? root.PizcaAtlasGlobe.sampleSea(lon, lat) : 1; }
  };
})(typeof window !== 'undefined' ? window : null);
