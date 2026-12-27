(function () {
  'use strict';

  try {
    var earlyQ = new URLSearchParams(location.search).get('lang');
    var earlyLang = earlyQ === 'en' || earlyQ === 'es' ? earlyQ : localStorage.getItem('pizca.lang');
    if (earlyLang === 'en') document.documentElement.lang = 'en';
  } catch (e) {}

  var POLL_MS = 15000;
  var DEMO_POLL_MS = 3000;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var FUNNEL_LABELS = {
    es: [
      'Sondeo base (rutas inexistentes)',
      'Escaneo de secretos (.env / .git)',
      'Desvío a maze + tarpit',
      'Descarga de señuelos con honeytoken',
      'Callback canary / reúso de credencial'
    ],
    en: [
      'Baseline probes (nonexistent paths)',
      'Secret scanning (.env / .git)',
      'Diverted to maze + tarpit',
      'Honeytoken decoy download',
      'Canary callback / credential reuse'
    ]
  };

  var OUTCOMES = {
    'HONEYTOKEN': { cls: 'b-honey', es: 'HONEYTOKEN', en: 'HONEYTOKEN' },
    'TARPIT': { cls: 'b-tarpit', es: 'TARPIT', en: 'TARPIT' },
    'EN MAZE': { cls: 'b-tarpit', es: 'EN MAZE', en: 'IN MAZE' },
    'SEÑUELO': { cls: 'b-decoy', es: 'SEÑUELO', en: 'DECOY' },
    'REGISTRADO': { cls: 'b-reg', es: 'REGISTRADO', en: 'LOGGED' }
  };

  var I18N = {
    es: {
      title: 'Pablo Soler — Cybersecurity',
      description: 'Pablo Soler — Cybersecurity. Telemetría en vivo de un honeypot defensivo en pizca.me: señuelos inertes, honeytokens y agentes autónomos detectados.',
      skipLink: 'Saltar al contenido',
      navTelemetry: 'Telemetría',
      navTraps: 'Señuelos',
      navCaptures: 'Capturas',
      navReports: 'Informes',
      statusDecoys: '7 SEÑUELOS ACTIVOS',
      statusDemo: 'MODO DEMO',
      statusOffline: 'TELEMETRÍA SIN CONEXIÓN',
      demoBanner: 'MODO DEMO · datos sintéticos de ejemplo (no son ataques reales)',
      heroKicker: 'CYBERSECURITY · PIZCA.ME · HONEYPOT DEFENSIVO',
      heroTitleLead: 'Telemetría real de un señuelo para',
      heroTitleAccent: 'agentes autónomos.',
      ctaReports: 'Ver informes CTI →',
      emptyShowCharts: 'Ver gráficos vacíos',
      emptyHideCharts: 'Ocultar gráficos vacíos',
      chartDataToggle: 'Ver tabla de datos diarios',
      heatDataToggle: 'Ver tabla completa del mapa de calor',
      heatScaleNote: 'Escala dorada relativa a la hora de mayor actividad (100 = máximo).',
      thAction: 'Detalle',
      trapActiveLabel: 'Señuelo activo',
      mapTitle: 'Mapa de procedencia · retícula de puntos',
      mapSub: 'Origen de las sondas en el registro reciente conservado; selecciona un país para filtrar sus capturas.',
      mapLegOrigins: 'País con sondas',
      mapLegCanaries: 'Honeytoken activado (anillo coral)',
      mapDataToggle: 'Ver tabla de países detectados',
      heroSub: 'Esta página aloja trampas reales pero inertes — archivos .env falsos, un .git sin código, una API Docker simulada y honeytokens únicos — para observar cómo agentes autónomos de pentesting como ARTEX recorren, explotan y reutilizan credenciales señuelo.',
      statTarpit: 'Tiempo en tarpit',
      statCountries: 'Países de origen',
      statTraps: 'Señuelos en línea',
      emptyNote: 'Las trampas están armadas y escuchando. No hay sondas registradas en la ventana de 30 días: los contadores permanecen en cero y aquí nunca se simula actividad.',
      kpiSources: 'Fuentes únicas',
      kpiProbes: 'Sondas a señuelos',
      kpiArtex: 'Agentes IA (score ≥ 60)',
      kpiCanaries: 'Honeytokens activados',
      chartTitle: 'Actividad de sondas · últimos 30 días',
      chartSub: 'Sondas diarias contra los señuelos (UTC)',
      legArtex: 'ARTEX (IA)',
      legOther: 'Otras sondas',
      legCanary: 'Canaries',
      chartAria: 'Gráfica de sondas de los últimos 30 días',
      ttProbes: 'Sondas',
      ttArtex: 'ARTEX',
      ttCanary: 'Canaries',
      funnelTitle: 'Embudo de engaño',
      funnelSub: 'Conversión por etapa del señuelo',
      heatTitle: 'Ritmo de ataques · día × hora (UTC)',
      heatSub: 'Intensidad de sondas por franja horaria',
      heatAria: 'Mapa de calor de actividad por día y hora UTC',
      heatTz: 'UTC · lun–dom',
      heatLow: 'baja',
      heatHigh: 'alta',
      uaTitle: 'Firmas de cliente más frecuentes',
      uaSub: 'User-Agent normalizado y familia de cliente',
      trapsTitle: 'Señuelos activos en este dominio',
      trapsMeta: 'inertes · sin ejecución · solo registro',
      safe1Title: '01 / Señuelos inertes',
      safe1Text: 'Los archivos y la API Docker son falsos y estáticos. Nada ejecuta comandos ni toca un daemon real: solo registra y puntúa la petición.',
      safe2Title: '02 / Honeytokens por visitante',
      safe2Text: 'Cada secreto expuesto se genera por visitante. Si una credencial vuelve por otro canal o desde otra IP, podemos correlacionar el reúso.',
      safe3Title: '03 / IPs enmascaradas y leads',
      safe3Text: 'El feed público oculta la última parte de la IP y las query strings. Las puntuaciones son pistas heurísticas, nunca atribución definitiva.',
      capTitle: 'Registro en vivo de capturas',
      capLive: 'sondeo cada 15s',
      capEmpty: 'Sin capturas registradas todavía.',
      thUtc: 'UTC',
      thIp: 'IP origen',
      thCountry: 'País',
      thClient: 'Cliente detectado',
      thPath: 'Señuelo alcanzado',
      thScore: 'Puntuación',
      thStatus: 'Estado',
      thLoop: 'Bucle',
      methodText: 'Oh, Honey Honey',
      footerNote: 'Pablo Soler · Cybersecurity · España / remoto',
      footerReports: 'Informes CTI',
      footerPolicy: 'Política',
      privacyNote: 'Privacidad y retención: solo se registran peticiones a señuelos. Mostramos las últimas 12 capturas con la IP truncada en el último octeto, hora al minuto, país y User-Agent simplificado, sin cookies. El registro operativo conserva hasta 2.000 eventos para informes CTI y los hashes diarios de IP expiran a los 35 días. Las credenciales mostradas son falsas.',
      syncConnecting: 'Conectando con la telemetría en vivo…',
      syncLive: function (t) { return 'Telemetría en vivo · sync ' + t + ' UTC'; },
      syncAgo: function (s) { return 'última sync hace ' + s + 's · reintentando…'; },
      syncNever: 'Sin conexión con telemetría · reintentando…',
      langAria: 'Cambiar a inglés',
      langTitle: 'Switch to English',
      days: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
      daysFull: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    },
    en: {
      title: 'Pablo Soler — Cybersecurity',
      description: 'Pablo Soler — Cybersecurity. Live telemetry from a defensive honeypot on pizca.me: inert decoys, honeytokens and detected autonomous agents.',
      skipLink: 'Skip to content',
      navTelemetry: 'Telemetry',
      navTraps: 'Decoys',
      navCaptures: 'Captures',
      navReports: 'Reports',
      statusDecoys: '7 DECOYS LIVE',
      statusDemo: 'DEMO MODE',
      statusOffline: 'TELEMETRY OFFLINE',
      demoBanner: 'DEMO MODE · synthetic sample data (not real attacks)',
      heroKicker: 'CYBERSECURITY · PIZCA.ME · DEFENSIVE HONEYPOT',
      heroTitleLead: 'Live telemetry from a decoy built for',
      heroTitleAccent: 'autonomous agents.',
      ctaReports: 'View CTI reports →',
      emptyShowCharts: 'Show empty charts',
      emptyHideCharts: 'Hide empty charts',
      chartDataToggle: 'Show daily data table',
      heatDataToggle: 'Show full heatmap data table',
      heatScaleNote: 'Golden scale relative to the busiest hour (100 = peak).',
      thAction: 'Detail',
      trapActiveLabel: 'Decoy active',
      mapTitle: 'Origin map · dot matrix',
      mapSub: 'Origin of probes in the recent retained ring; select a country to filter its captures.',
      mapLegOrigins: 'Country with probes',
      mapLegCanaries: 'Honeytoken triggered (coral ring)',
      mapDataToggle: 'Show detected countries table',
      heroSub: 'This site hosts real but inert traps — fake .env files, a code-free .git, a simulated Docker API and unique honeytokens — to observe how autonomous pentesting agents like ARTEX crawl, exploit and reuse decoy credentials.',
      statTarpit: 'Tarpit dwell time',
      statCountries: 'Origin countries',
      statTraps: 'Decoys online',
      emptyNote: 'The traps are armed and listening. No probes recorded in the 30-day window: counters stay at zero and activity is never simulated here.',
      kpiSources: 'Unique sources',
      kpiProbes: 'Decoy probes',
      kpiArtex: 'AI agents (score ≥ 60)',
      kpiCanaries: 'Honeytokens triggered',
      chartTitle: 'Probe activity · last 30 days',
      chartSub: 'Daily probes against decoys (UTC)',
      legArtex: 'ARTEX (AI)',
      legOther: 'Other probes',
      legCanary: 'Canaries',
      chartAria: 'Probe activity chart for the last 30 days',
      ttProbes: 'Probes',
      ttArtex: 'ARTEX',
      ttCanary: 'Canaries',
      funnelTitle: 'Deception funnel',
      funnelSub: 'Conversion across decoy stages',
      heatTitle: 'Attack rhythm · day × hour (UTC)',
      heatSub: 'Probe intensity by time slot',
      heatAria: 'Heatmap of activity by day and UTC hour',
      heatTz: 'UTC · Mon–Sun',
      heatLow: 'low',
      heatHigh: 'high',
      uaTitle: 'Most frequent client signatures',
      uaSub: 'Normalized User-Agent and client family',
      trapsTitle: 'Live decoys on this domain',
      trapsMeta: 'inert · no execution · log-only',
      safe1Title: '01 / Inert decoys',
      safe1Text: 'Files and the Docker API are fake and static. Nothing executes commands or touches a real daemon: requests are only logged and scored.',
      safe2Title: '02 / Per-visitor honeytokens',
      safe2Text: 'Every exposed secret is minted per visitor. If a credential resurfaces through another channel or IP, we can correlate its reuse.',
      safe3Title: '03 / Masked IPs and leads',
      safe3Text: 'The public feed masks the last part of each IP and strips query strings. Scores are heuristic leads, never definitive attribution.',
      capTitle: 'Live capture ledger',
      capLive: 'polling every 15s',
      capEmpty: 'No captures recorded yet.',
      thUtc: 'UTC',
      thIp: 'Source IP',
      thCountry: 'Country',
      thClient: 'Detected client',
      thPath: 'Decoy reached',
      thScore: 'Score',
      thStatus: 'Status',
      thLoop: 'Loop',
      methodText: 'Oh, Honey Honey',
      footerNote: 'Pablo Soler · Cybersecurity · Spain / remote',
      footerReports: 'CTI Reports',
      footerPolicy: 'Policy',
      privacyNote: 'Privacy & retention: we only log requests to decoys. We show the latest 12 captures with the last IP octet masked, minute-level timestamps, country and simplified User-Agent, with no cookies. Operational logs retain up to 2,000 events for CTI reports and daily IP hashes expire after 35 days. Displayed credentials are fake.',
      syncConnecting: 'Connecting to live telemetry…',
      syncLive: function (t) { return 'Live telemetry · synced ' + t + ' UTC'; },
      syncAgo: function (s) { return 'last sync ' + s + 's ago · retrying…'; },
      syncNever: 'Telemetry unreachable · retrying…',
      langAria: 'Cambiar a español',
      langTitle: 'Cambiar a español',
      days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
      daysFull: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    }
  };

  var params = new URLSearchParams(window.location.search);
  var isDemo = params.get('demo') === '1';
  var lang = resolveInitialLang();
  var lastFeed = null;
  var lastSyncAt = 0;
  var lastSyncOk = true;
  var inFlight = false;
  var prevSigs = null;
  var emptyChartsExpanded = false;
  var pinnedChartIdx = -1;
  var chartCursorIdx = 0;
  var lastDaily = [];
  var heatTipTimer = null;
  var demoEventsPool = [];

  function resolveInitialLang() {
    var q = params.get('lang');
    if (q === 'en' || q === 'es') return q;
    try {
      var stored = localStorage.getItem('pizca.lang');
      if (stored === 'en' || stored === 'es') return stored;
    } catch (e) {}
    return 'es';
  }

  function t() { return I18N[lang]; }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtInt(n) {
    var num = Number(n);
    if (!isFinite(num)) num = 0;
    var neg = num < 0;
    var digits = String(Math.abs(Math.round(num)));
    var sep = lang === 'es' ? '.' : ',';
    var out = digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    return (neg ? '-' : '') + out;
  }

  function fmtPct(v) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    return n.toFixed(1).replace(/\.0$/, '') + '%';
  }

  function fmtHours(v) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    return n.toFixed(1) + 'h';
  }

  function fmtAxis(v) {
    if (v >= 1000) {
      var k = v / 1000;
      return (Math.round(k * 10) / 10).toString().replace(/\.0$/, '') + 'k';
    }
    return String(Math.round(v));
  }

  function utcClock(d) {
    return d.toISOString().slice(11, 19);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    return node;
  }

  function applyStaticStrings() {
    var dict = t();
    document.documentElement.lang = lang;
    document.title = dict.title;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', dict.description);

    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      if (typeof dict[key] === 'string') node.textContent = dict[key];
    });

    var btn = document.getElementById('langToggle');
    if (btn) {
      btn.textContent = lang === 'es' ? 'EN' : 'ES';
      btn.setAttribute('aria-label', dict.langAria);
      btn.setAttribute('title', dict.langTitle);
    }

    var chart = document.getElementById('mainChart');
    if (chart) chart.setAttribute('aria-label', dict.chartAria);
    var heat = document.getElementById('heatmap');
    if (heat) heat.setAttribute('aria-label', dict.heatAria);
  }

  function setLang(next, pushUrl) {
    lang = next === 'en' ? 'en' : 'es';
    try { localStorage.setItem('pizca.lang', lang); } catch (e) {}
    if (pushUrl) {
      try {
        var u = new URL(window.location.href);
        u.searchParams.set('lang', lang);
        window.history.replaceState(null, '', u.toString());
      } catch (e) {}
    }
    applyStaticStrings();
    renderSyncStatus();
    if (lastFeed) renderFeed(lastFeed);
  }

  function renderSyncStatus() {
    var node = document.getElementById('syncStatus');
    if (!node) return;
    var dict = t();
    if (isDemo) {
      node.textContent = lang === 'es'
        ? 'Generador local sintético · actualización cada 3s'
        : 'Local synthetic generator · updates every 3s';
      return;
    }
    if (lastSyncOk && lastSyncAt) {
      node.textContent = dict.syncLive(utcClock(new Date(lastSyncAt)));
    } else if (lastSyncAt) {
      var secs = Math.max(1, Math.round((Date.now() - lastSyncAt) / 1000));
      node.textContent = dict.syncAgo(secs);
    } else {
      node.textContent = lastSyncOk ? dict.syncConnecting : dict.syncNever;
    }
    var line = node.closest ? node.closest('.sync-line') : null;
    if (line) line.classList.toggle('is-offline', !lastSyncOk);
    renderStatusPill();
  }

  function renderStatusPill() {
    var dict = t();
    var pill = document.getElementById('statusPill');
    var txt = document.getElementById('statusPillText');
    var statOnline = document.getElementById('statTrapsOnline');
    var trapsCount = (lastFeed && Array.isArray(lastFeed.traps) && lastFeed.traps.length) ? lastFeed.traps.length : 7;
    if (pill && txt) {
      pill.classList.remove('is-demo', 'is-offline');
      if (isDemo) {
        pill.classList.add('is-demo');
        txt.textContent = dict.statusDemo;
      } else if (!lastSyncOk) {
        pill.classList.add('is-offline');
        txt.textContent = dict.statusOffline;
      } else {
        txt.textContent = dict.statusDecoys.replace(/^7/, String(trapsCount));
      }
    }
    if (statOnline) {
      statOnline.textContent = (!isDemo && !lastSyncOk) ? '—' : (trapsCount + '/' + trapsCount);
    }
  }

  function renderEmptyState(isEmpty) {
    var panel = document.getElementById('emptyPanel');
    var block = document.getElementById('analyticsBlock');
    var btn = document.getElementById('toggleEmptyCharts');
    var showCharts = !isEmpty || emptyChartsExpanded;
    if (panel) panel.hidden = !isEmpty;
    if (block) block.hidden = !showCharts;
    if (btn) {
      btn.setAttribute('aria-expanded', isEmpty && emptyChartsExpanded ? 'true' : 'false');
      btn.textContent = emptyChartsExpanded ? t().emptyHideCharts : t().emptyShowCharts;
    }
  }

  function drawSpark(id, values, color) {
    var svg = document.getElementById(id);
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var vals = (values || []).map(function (v) { return Number(v) || 0; });
    if (vals.length < 2) vals = [0, 0];
    var w = 96, h = 26, pad = 2;
    var max = Math.max.apply(null, vals);
    var min = Math.min.apply(null, vals);
    var span = max - min;
    var stepX = (w - pad * 2) / (vals.length - 1);
    var pts = vals.map(function (v, i) {
      var x = pad + i * stepX;
      var y = span === 0 ? h / 2 : h - pad - ((v - min) / span) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    var line = svgEl('polyline', {
      points: pts.join(' '),
      fill: 'none',
      stroke: color,
      'stroke-width': '1.5',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round'
    });
    svg.appendChild(line);
    var last = pts[pts.length - 1].split(',');
    svg.appendChild(svgEl('circle', { cx: last[0], cy: last[1], r: '2', fill: color }));
  }

  function niceMax(maxVal) {
    if (maxVal <= 0) return 4;
    var rough = maxVal / 4;
    var pow = Math.pow(10, Math.floor(Math.log10(rough)));
    var norm = rough / pow;
    var mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return mult * pow * 4;
  }

  function renderMainChart(daily) {
    var svg = document.getElementById('mainChart');
    var tooltip = document.getElementById('tooltip');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var data = Array.isArray(daily) ? daily : [];
    lastDaily = data;
    if (chartCursorIdx >= data.length) chartCursorIdx = 0;
    var W = 760, H = 270;
    var padL = 46, padR = 12, padT = 18, padB = 32;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var bottom = padT + plotH;

    var maxRaw = 0;
    data.forEach(function (d) { maxRaw = Math.max(maxRaw, Number(d.probes) || 0); });
    var maxY = niceMax(maxRaw);

    var ticks = 4;
    for (var ti = 0; ti <= ticks; ti++) {
      var val = maxY * ti / ticks;
      var y = bottom - (plotH * ti / ticks);
      svg.appendChild(svgEl('line', {
        x1: padL, x2: W - padR, y1: y, y2: y,
        stroke: ti === 0 ? '#363c43' : '#272b30',
        'stroke-width': '1'
      }));
      var lbl = svgEl('text', {
        x: padL - 8, y: y + 3.5,
        fill: '#8b9198', 'font-size': '10',
        'font-family': 'JetBrains Mono, monospace', 'text-anchor': 'end'
      });
      lbl.textContent = fmtAxis(val);
      svg.appendChild(lbl);
    }

    var n = data.length || 1;
    var slot = plotW / n;
    var barW = Math.max(2, Math.min(18, slot * 0.62));

    data.forEach(function (d, i) {
      var cx = padL + slot * i + slot / 2;
      var probes = Number(d.probes) || 0;
      var artex = Math.min(probes, Number(d.artex) || 0);
      var canary = Number(d.canary) || 0;
      var hP = probes / maxY * plotH;
      var hA = artex / maxY * plotH;
      if (artex > 0) hA = Math.max(hA, 1.5);
      var hGrey = Math.max(0, hP - hA);
      var x = cx - barW / 2;

      if (hGrey > 0.2) {
        svg.appendChild(svgEl('rect', {
          x: x.toFixed(2), y: (bottom - hP).toFixed(2),
          width: barW.toFixed(2), height: hGrey.toFixed(2),
          fill: '#6b7480'
        }));
      }
      if (hA > 0) {
        svg.appendChild(svgEl('rect', {
          x: x.toFixed(2), y: (bottom - hA).toFixed(2),
          width: barW.toFixed(2), height: hA.toFixed(2),
          fill: '#a9c4b8'
        }));
      }
      if (canary > 0) {
        svg.appendChild(svgEl('circle', {
          cx: cx.toFixed(2), cy: (bottom - hP - 6).toFixed(2),
          r: '2.6', fill: '#e8705f'
        }));
      }

      if (i % 5 === 0 || i === data.length - 1) {
        if (i === data.length - 1 && (data.length - 1) % 5 === 4) {
          // skip crowding near the penultimate tick
        } else {
          var xt = svgEl('text', {
            x: cx.toFixed(2), y: (bottom + 19).toFixed(2),
            fill: '#8b9198', 'font-size': '10',
            'font-family': 'JetBrains Mono, monospace', 'text-anchor': 'middle'
          });
          xt.textContent = d.label || '';
          svg.appendChild(xt);
        }
      }

      var hit = svgEl('rect', {
        x: (padL + slot * i).toFixed(2), y: padT,
        width: slot.toFixed(2), height: plotH,
        fill: 'transparent', 'data-idx': i
      });
      hit.style.cursor = 'pointer';
      hit.addEventListener('mouseenter', function () {
        chartCursorIdx = i;
        if (pinnedChartIdx < 0 || pinnedChartIdx === i) showTooltip(i, d, cx, hP);
      });
      hit.addEventListener('mouseleave', function () {
        if (tooltip && pinnedChartIdx < 0) tooltip.hidden = true;
      });
      hit.addEventListener('click', function (ev) {
        if (ev) ev.stopPropagation();
        pinnedChartIdx = pinnedChartIdx === i ? -1 : i;
        if (pinnedChartIdx < 0) {
          if (tooltip) tooltip.hidden = true;
        } else {
          chartCursorIdx = i;
          showChartAt(i);
        }
      });
      svg.appendChild(hit);
    });
    renderChartDataTable(data);
  }

  function showChartAt(idx) {
    if (!lastDaily.length || idx < 0 || idx >= lastDaily.length) return;
    var maxRaw = 0;
    lastDaily.forEach(function (d) { maxRaw = Math.max(maxRaw, Number(d.probes) || 0); });
    var maxY = niceMax(maxRaw) || 1;
    var W = 760, padL = 46, padR = 12, padT = 18, plotH = 270 - 18 - 32;
    var slot = (W - padL - padR) / (lastDaily.length || 1);
    var cx = padL + slot * idx + slot / 2;
    var hP = (Number(lastDaily[idx].probes) || 0) / maxY * plotH;
    showTooltip(idx, lastDaily[idx], cx, hP);
  }

  function renderChartDataTable(data) {
    var table = document.getElementById('chartDataTable');
    if (!table) return;
    table.textContent = '';
    var thead = el('thead');
    var htr = el('tr');
    [lang === 'es' ? 'Día' : 'Day', t().ttProbes, t().legArtex, t().legCanary].forEach(function (label) {
      var th = el('th', null, label);
      th.setAttribute('scope', 'col');
      htr.appendChild(th);
    });
    thead.appendChild(htr);
    table.appendChild(thead);
    var tbody = el('tbody');
    data.forEach(function (d) {
      var tr = el('tr');
      tr.appendChild(el('td', null, d.label || '—'));
      tr.appendChild(el('td', null, fmtInt(d.probes)));
      tr.appendChild(el('td', null, fmtInt(d.artex)));
      tr.appendChild(el('td', null, fmtInt(d.canary)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function showTooltip(idx, d, cx, hP) {
    var tooltip = document.getElementById('tooltip');
    var svg = document.getElementById('mainChart');
    var box = svg ? svg.parentElement : null;
    if (!tooltip || !svg || !box) return;
    var dict = t();

    while (tooltip.firstChild) tooltip.removeChild(tooltip.firstChild);
    tooltip.appendChild(el('div', 'tt-date', d.label || ('#' + (idx + 1))));
    [
      [dict.ttProbes, fmtInt(d.probes)],
      [dict.ttArtex, fmtInt(d.artex)],
      [dict.ttCanary, fmtInt(d.canary)]
    ].forEach(function (row) {
      var r = el('div', 'tt-row');
      r.appendChild(el('span', null, row[0]));
      r.appendChild(el('b', null, row[1]));
      tooltip.appendChild(r);
    });

    tooltip.hidden = false;
    var rect = svg.getBoundingClientRect();
    var boxRect = box.getBoundingClientRect();
    var px = (cx / 760) * rect.width + (rect.left - boxRect.left);
    var py = Math.max(0, ((270 - 18 - 32 - hP) / 270) * rect.height - 92);
    var tw = tooltip.offsetWidth || 150;
    var left = px + 12;
    if (left + tw > boxRect.width) left = Math.max(0, px - tw - 12);
    tooltip.style.left = left.toFixed(0) + 'px';
    tooltip.style.top = py.toFixed(0) + 'px';
  }

  function renderFunnel(funnel) {
    var wrap = document.getElementById('funnel');
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    var labels = FUNNEL_LABELS[lang] || FUNNEL_LABELS.es;
    var rows = Array.isArray(funnel) ? funnel.slice(0, 5) : [];
    rows.forEach(function (row, i) {
      var item = el('div', 'funnel-row is-clickable');
      item.setAttribute('data-funnel-idx', String(i));
      var meta = el('div', 'funnel-meta');
      meta.appendChild(el('span', 'funnel-label', labels[i] || row.label || ''));
      var val = el('span', 'funnel-val');
      val.appendChild(el('b', null, fmtInt(row.count)));
      val.appendChild(document.createTextNode(' · ' + fmtPct(row.pct)));
      meta.appendChild(val);
      var track = el('div', 'funnel-track');
      var fill = el('div', 'funnel-fill');
      var pct = Number(row.pct);
      fill.style.width = (isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0) + '%';
      track.appendChild(fill);
      item.appendChild(meta);
      item.appendChild(track);
      wrap.appendChild(item);
    });
  }

  var lastHeatMatrix = [];
  var lastHeatCounts = null;

  function formatHeatTip(r, c, cnt, pct) {
    var unit = lang === 'es' ? 'sondas' : 'probes';
    var ofPeak = lang === 'es' ? ' del pico' : ' of peak';
    return t().daysFull[r] + ' · ' + String(c).padStart(2, '0') + ':00 UTC — ' + fmtInt(cnt) + ' ' + unit + ' (' + Math.round(pct) + '%' + ofPeak + ')';
  }

  function renderHeatmap(matrix, heatCounts) {
    var wrap = document.getElementById('heatmap');
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    var days = t().days;
    var daysFull = t().daysFull;
    lastHeatMatrix = Array.isArray(matrix) ? matrix : [];
    lastHeatCounts = Array.isArray(heatCounts) ? heatCounts : null;

    var peak = { r: 0, c: 0, cnt: -1 };
    var maxCnt = 0;
    for (var pr = 0; pr < 7; pr++) {
      for (var pc = 0; pc < 24; pc++) {
        var pv = Number((lastHeatMatrix[pr] || [])[pc]) || 0;
        var pcnt = lastHeatCounts && Array.isArray(lastHeatCounts[pr]) ? (Number(lastHeatCounts[pr][pc]) || 0) : Math.round(pv);
        if (pcnt > maxCnt) maxCnt = pcnt;
        if (pcnt > peak.cnt) peak = { r: pr, c: pc, cnt: pcnt };
      }
    }

    for (var r = 0; r < 7; r++) {
      wrap.appendChild(el('span', 'heat-day', days[r]));
      var row = Array.isArray(lastHeatMatrix[r]) ? lastHeatMatrix[r] : [];
      for (var c = 0; c < 24; c++) {
        var v = Number(row[c]);
        if (!isFinite(v)) v = 0;
        v = Math.max(0, Math.min(100, v));
        var cnt = lastHeatCounts && Array.isArray(lastHeatCounts[r]) ? (Number(lastHeatCounts[r][c]) || 0) : Math.round(v);
        var tier = v <= 0 ? 0 : v <= 20 ? 1 : v <= 40 ? 2 : v <= 60 ? 3 : v <= 85 ? 4 : 5;
        var cell = el('span', 'heat-cell hs-' + tier);
        cell.setAttribute('data-r', String(r));
        cell.setAttribute('data-c', String(c));
        cell.setAttribute('aria-hidden', 'true');
        cell.setAttribute('title', formatHeatTip(r, c, cnt, v));
        wrap.appendChild(cell);
      }
    }

    wrap.appendChild(el('span', null, ''));
    for (var h = 0; h < 24; h++) {
      var lbl = el('span', 'heat-hour', h % 3 === 0 ? String(h).padStart(2, '0') : '');
      wrap.appendChild(lbl);
    }

    var summarySuffix = maxCnt > 0
      ? (lang === 'es' ? ' Hora pico: ' : ' Peak slot: ') + daysFull[peak.r] + ' ' + String(peak.c).padStart(2, '0') + ':00 UTC, ' + fmtInt(peak.cnt) + ' ' + (lang === 'es' ? 'sondas.' : 'probes.')
      : '';
    wrap.setAttribute('aria-label', t().heatAria + '.' + summarySuffix);
    renderHeatDataTable();
  }

  function renderHeatDataTable() {
    var table = document.getElementById('heatDataTable');
    if (!table) return;
    table.textContent = '';
    var thead = el('thead');
    var htr = el('tr');
    var thDay = el('th', null, lang === 'es' ? 'Día / hora' : 'Day / hour');
    thDay.setAttribute('scope', 'col');
    htr.appendChild(thDay);
    for (var h = 0; h < 24; h++) {
      var th = el('th', null, String(h).padStart(2, '0'));
      th.setAttribute('scope', 'col');
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    table.appendChild(thead);
    var tbody = el('tbody');
    for (var r = 0; r < 7; r++) {
      var tr = el('tr');
      tr.appendChild(el('td', null, t().daysFull[r]));
      for (var c = 0; c < 24; c++) {
        var pv = Number((lastHeatMatrix[r] || [])[c]) || 0;
        var cnt = lastHeatCounts && Array.isArray(lastHeatCounts[r]) ? (Number(lastHeatCounts[r][c]) || 0) : Math.round(pv);
        tr.appendChild(el('td', null, fmtInt(cnt)));
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
  }

  function hideHeatTip() {
    var tip = document.getElementById('heatTip');
    if (tip) tip.hidden = true;
  }

  function showHeatTipForCell(cell) {
    var tip = document.getElementById('heatTip');
    var wrap = document.getElementById('heatmap');
    var box = wrap ? wrap.parentElement : null;
    if (!tip || !wrap || !box) return;
    var r = Number(cell.getAttribute('data-r'));
    var c = Number(cell.getAttribute('data-c'));
    var pv = Number((lastHeatMatrix[r] || [])[c]) || 0;
    var cnt = lastHeatCounts && Array.isArray(lastHeatCounts[r]) ? (Number(lastHeatCounts[r][c]) || 0) : Math.round(pv);
    tip.textContent = formatHeatTip(r, c, cnt, pv);
    tip.hidden = false;
    var cr = cell.getBoundingClientRect();
    var br = box.getBoundingClientRect();
    var left = cr.left - br.left + cr.width / 2 - tip.offsetWidth / 2;
    left = Math.max(0, Math.min(left, box.clientWidth - tip.offsetWidth));
    var top = cr.top - br.top - tip.offsetHeight - 6;
    if (top < 0) top = cr.bottom - br.top + 6;
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function isArtexUa(family, label) {
    return /artex/i.test(String(family || '')) || /artex/i.test(String(label || ''));
  }

  function renderUas(uas) {
    var wrap = document.getElementById('uaList');
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    var rows = Array.isArray(uas) ? uas.slice(0, 8) : [];
    if (!rows.length) {
      wrap.appendChild(el('div', 'ua-empty', t().capEmpty));
      return;
    }
    var maxShare = 0;
    rows.forEach(function (u) { maxShare = Math.max(maxShare, Number(u.share) || 0); });
    rows.forEach(function (u) {
      var share = Number(u.share) || 0;
      var item = el('div', 'ua-row is-clickable');
      item.setAttribute('data-ua-label', u.label || '');
      var meta = el('div', 'ua-meta');
      var name = el('span', 'ua-name', u.label || '—');
      if (u.family) name.title = u.family;
      var shareNode = el('span', 'ua-share');
      shareNode.appendChild(el('b', null, fmtInt(u.count)));
      shareNode.appendChild(document.createTextNode(' · ' + fmtPct(share)));
      meta.appendChild(name);
      meta.appendChild(shareNode);
      var track = el('div', 'ua-track');
      var fill = el('div', 'ua-fill' + (isArtexUa(u.family, u.label) ? ' is-artex' : ''));
      var rel = maxShare > 0 ? (share / maxShare) * 100 : share;
      fill.style.width = Math.max(2, Math.min(100, rel)).toFixed(1) + '%';
      track.appendChild(fill);
      item.appendChild(meta);
      item.appendChild(track);
      wrap.appendChild(item);
    });
  }

  function renderTraps(traps) {
    var wrap = document.getElementById('trapStrip');
    if (!wrap || !Array.isArray(traps)) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    traps.slice(0, 7).forEach(function (trap) {
      var chip = el('button', 'trap-chip is-clickable');
      chip.type = 'button';
      chip.setAttribute('data-trap-id', trap.id || '');
      chip.setAttribute('aria-haspopup', 'dialog');
      var label = el('code', 'trap-label', trap.label || trap.id || '');
      label.title = trap.label || '';
      var bottom = el('span', 'trap-bottom');
      bottom.appendChild(el('span', 'trap-count', fmtInt(trap.count)));
      var dot = el('span', 'trap-state-dot');
      dot.title = t().trapActiveLabel;
      dot.setAttribute('aria-hidden', 'true');
      bottom.appendChild(dot);
      chip.appendChild(label);
      chip.appendChild(bottom);
      wrap.appendChild(chip);
    });
  }

  function rowSignature(r) {
    return [r.time, r.ip, r.ua_short, r.path, r.score, r.outcome, r.dwell].join('|');
  }

  function scoreColor(score) {
    if (score >= 60) return '#e8705f';
    if (score >= 30) return '#e0a458';
    return '#a9c4b8';
  }

  function renderCaptures(captures) {
    var tbody = document.getElementById('captureRows');
    if (!tbody) return;
    var rows = Array.isArray(captures) ? captures.slice(0, 12) : [];
    var nextSigs = new Set();
    rows.forEach(function (r) { nextSigs.add(rowSignature(r)); });

    var canFlash = prevSigs !== null && prevSigs.size > 0;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    if (!rows.length) {
      var trEmpty = el('tr');
      var tdEmpty = el('td', 'cap-empty-cell', t().capEmpty);
      tdEmpty.colSpan = 9;
      trEmpty.appendChild(tdEmpty);
      tbody.appendChild(trEmpty);
      prevSigs = nextSigs;
      return;
    }

    rows.forEach(function (r, rowIdx) {
      var tr = el('tr', 'is-clickable');
      tr.setAttribute('data-cap-idx', String(rowIdx));
      var sig = rowSignature(r);
      if (canFlash && !prevSigs.has(sig)) tr.classList.add('row-new');

      tr.appendChild(el('td', 't-muted', r.time || '—'));
      tr.appendChild(el('td', 't-ip', r.ip || '—'));

      var tdGeo = el('td');
      tdGeo.appendChild(el('span', 'cc-tag', r.cc || '--'));
      tr.appendChild(tdGeo);

      var tdUa = el('td');
      var uaSpan = el('span', 't-ua', r.ua_short || '—');
      uaSpan.title = r.ua_short || '';
      tdUa.appendChild(uaSpan);
      tr.appendChild(tdUa);

      var tdPath = el('td');
      var pSpan = el('span', 't-path', r.path || '/');
      pSpan.title = r.path || '/';
      tdPath.appendChild(pSpan);
      tr.appendChild(tdPath);

      var tdScore = el('td');
      var scWrap = el('div', 'score-cell');
      var score = Number(r.score) || 0;
      scWrap.appendChild(el('span', null, String(score)));
      var bar = el('span', 'score-bar');
      var fill = el('span', 'score-fill');
      fill.style.width = Math.max(0, Math.min(100, score)) + '%';
      fill.style.background = scoreColor(score);
      bar.appendChild(fill);
      scWrap.appendChild(bar);
      tdScore.appendChild(scWrap);
      tr.appendChild(tdScore);

      var outcomeKey = String(r.outcome || 'REGISTRADO').toUpperCase();
      var out = OUTCOMES[outcomeKey] || { cls: 'b-reg', es: r.outcome || 'REGISTRADO', en: r.outcome || 'LOGGED' };
      var tdOut = el('td');
      tdOut.appendChild(el('span', 'badge ' + out.cls, out[lang] || out.es));
      tr.appendChild(tdOut);

      tr.appendChild(el('td', 't-muted', r.dwell || '—'));
      var tdAct = el('td', 'td-act');
      var openBtn = el('button', 'row-open', '›');
      openBtn.type = 'button';
      openBtn.setAttribute('data-cap-open', String(rowIdx));
      openBtn.setAttribute('aria-label', (lang === 'es' ? 'Ver detalle: ' : 'View detail: ') + (r.time || '') + ' ' + (r.ip || '') + ' ' + (r.path || ''));
      tdAct.appendChild(openBtn);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });

    prevSigs = nextSigs;
  }

  function renderFeed(feed) {
    if (!feed || typeof feed !== 'object') return;
    lastFeed = feed;
    var summary = feed.summary || {};
    var daily = Array.isArray(feed.daily) ? feed.daily : [];

    var pairs = [
      ['kpiSources', 'deltaSources', 'statCountries', summary.sources, 'sparkSources', '#8b9198', feed.deltas && feed.deltas.sources],
      ['kpiProbes', 'deltaProbes', null, summary.probes, 'sparkProbes', '#a9c4b8', feed.deltas && feed.deltas.probes],
      ['kpiArtex', 'deltaArtex', null, summary.artex_high, 'sparkArtex', '#a9c4b8', feed.deltas && feed.deltas.artex_high],
      ['kpiCanaries', 'deltaCanaries', null, summary.canaries, 'sparkCanaries', '#e8705f', feed.deltas && feed.deltas.canaries]
    ];
    pairs.forEach(function (p) {
      var numEl = document.getElementById(p[0]);
      if (numEl) numEl.textContent = fmtInt(p[3]);
      var deltaEl = document.getElementById(p[1]);
      if (deltaEl) deltaEl.textContent = p[6] || '—';
      drawSpark(p[4], daily.map(function (d) {
        if (p[4] === 'sparkArtex') return d.artex;
        if (p[4] === 'sparkCanaries') return d.canary;
        return d.probes;
      }), p[5]);
    });

    var tarpitEl = document.getElementById('statTarpit');
    if (tarpitEl) tarpitEl.textContent = fmtHours(summary.tarpit_hours);
    var countriesEl = document.getElementById('statCountries');
    if (countriesEl) countriesEl.textContent = fmtInt(summary.countries);

    renderEmptyState(Boolean(feed.empty || !(Number(summary.probes) > 0)));
    renderStatusPill();

    renderMainChart(daily);
    renderFunnel(feed.funnel);
    renderHeatmap(feed.heatmap, feed.heatCounts);
    renderUas(feed.uas);
    renderTraps(feed.traps);
    renderCaptures(feed.captures);
    if (window.PizcaDotMap && typeof window.PizcaDotMap.render === 'function') window.PizcaDotMap.render(feed, lang);
  }

  function fetchFeed() {
    if (isDemo || inFlight) return Promise.resolve();
    inFlight = true;
    return fetch('/api/public-feed', {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        lastSyncOk = true;
        lastSyncAt = Date.now();
        renderFeed(data);
        renderSyncStatus();
      })
      .catch(function () {
        lastSyncOk = false;
        renderSyncStatus();
      })
      .then(function () {
        inFlight = false;
      });
  }

  /* Deterministic demo generator (?demo=1 only) */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createDemoState() {
    var rand = mulberry32(0x51EC7A);
    function between(a, b) { return a + Math.floor(rand() * (b - a + 1)); }

    var dayLabels = [];
    var now = new Date();
    for (var i = 29; i >= 0; i--) {
      var d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      dayLabels.push(String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0'));
    }

    var weights = dayLabels.map(function (_, idx) {
      var wave = 1050 + 480 * Math.sin(idx / 4.2) + between(-180, 240);
      var spike = (idx === 6 || idx === 18 || idx === 25) ? between(700, 1500) : 0;
      return Math.max(120, wave + spike);
    });
    var totalWeight = weights.reduce(function (a, b) { return a + b; }, 0);
    var targetProbes = 48392;
    var daily = dayLabels.map(function (label, idx) {
      var probes = Math.round(weights[idx] / totalWeight * targetProbes);
      return { label: label, probes: probes, artex: 0, canary: 0 };
    });
    var sumP = daily.reduce(function (a, d) { return a + d.probes; }, 0);
    daily[daily.length - 1].probes += (targetProbes - sumP);

    var remainingArtex = 312;
    daily.forEach(function (d, idx) {
      if (idx === daily.length - 1) {
        d.artex = remainingArtex;
      } else {
        var a = Math.max(1, Math.round(remainingArtex / (daily.length - idx) + between(-3, 3)));
        d.artex = Math.min(a, remainingArtex - (daily.length - idx - 1));
        remainingArtex -= d.artex;
      }
    });
    var remainingCanaries = 87;
    for (var ci = 0; ci < 27 && remainingCanaries > 0; ci += between(2, 5)) {
      var cc = Math.min(remainingCanaries, between(2, 7));
      daily[ci].canary = cc;
      remainingCanaries -= cc;
    }
    daily[28].canary += Math.max(0, remainingCanaries);

    var heatCounts = [];
    var heatPeak = 0;
    for (var r = 0; r < 7; r++) {
      var row = [];
      for (var h = 0; h < 24; h++) {
        var office = (h >= 8 && h <= 19) ? 165 : (h >= 5 && h < 8 ? 58 : 22);
        var weekend = (r === 5 || r === 6) ? 0.62 : 1;
        var cnt = Math.max(0, Math.round((office * weekend) + between(-24, 65) + ((h === 14 || h === 15) ? 52 : 0)));
        row.push(cnt);
        if (cnt > heatPeak) heatPeak = cnt;
      }
      heatCounts.push(row);
    }
    var heatmap = heatCounts.map(function (row) {
      return row.map(function (cnt) { return heatPeak > 0 ? Math.round(cnt / heatPeak * 100) : 0; });
    });

    var uasRaw = [
      { label: 'artex-recon/2.1', short: 'artex-recon', family: 'ARTEX', weight: 0.24 },
      { label: 'artex-i8900', short: 'artex-i8900', family: 'ARTEX', weight: 0.17 },
      { label: 'norma/0.4', short: 'norma/0.4', family: 'Norma (agente)', weight: 0.11 },
      { label: 'Docker-Client/24.0 + zstd', short: 'Docker-Client + zstd', family: 'Docker client', weight: 0.14 },
      { label: 'python-requests/2.32.3', short: 'python-requests', family: 'Python', weight: 0.12 },
      { label: 'curl/8.5.0', short: 'curl/8.5.0', family: 'curl', weight: 0.1 },
      { label: 'Go-http-client/1.1', short: 'Go-http-client', family: 'Go scanner', weight: 0.07 },
      { label: 'Mozilla/5.0 (compatible; research)', short: 'Mozilla/5.0 research', family: 'Browser / bot', weight: 0.05 }
    ];
    var uas = uasRaw.map(function (u) {
      var count = Math.round(u.weight * targetProbes);
      return { label: u.short, short: u.short, family: u.family, count: count, share: Number((u.weight * 100).toFixed(1)) };
    });

    var ipPool = [
      { ip: '185.213.154.x', cc: 'NL', asn: 'AS9009' },
      { ip: '45.133.1.x', cc: 'SE', asn: 'AS209366' },
      { ip: '91.208.184.x', cc: 'DE', asn: 'AS60729' },
      { ip: '103.152.220.x', cc: 'SG', asn: 'AS135525' },
      { ip: '193.32.162.x', cc: 'FR', asn: 'AS9009' },
      { ip: '194.169.175.x', cc: 'RU', asn: 'AS44477' },
      { ip: '2001:db8::x', cc: 'DE', asn: 'AS3320' },
      { ip: '141.98.11.x', cc: 'LT', asn: 'AS44477' },
      { ip: '89.248.167.x', cc: 'NL', asn: 'AS200019' },
      { ip: '152.32.212.x', cc: 'HK', asn: 'AS135377' },
      { ip: '35.233.140.x', cc: 'US', asn: 'AS15169' },
      { ip: '159.203.44.x', cc: 'US', asn: 'AS14061' },
      { ip: '101.32.18.x', cc: 'CN', asn: 'AS132203' },
      { ip: '138.197.65.x', cc: 'CA', asn: 'AS14061' },
      { ip: '217.160.23.x', cc: 'DE', asn: 'AS8560' },
      { ip: '51.158.118.x', cc: 'FR', asn: 'AS12876' },
      { ip: '190.211.254.x', cc: 'BR', asn: 'AS262537' },
      { ip: '77.91.124.x', cc: 'FI', asn: 'AS834' },
      { ip: '168.144.84.x', cc: 'US', asn: 'AS46652' },
      { ip: '45.148.10.x', cc: 'NL', asn: 'AS48090' }
    ];

    var scenarios = [
      { path: '/.env', uas: [0, 2, 3], outcome: 'HONEYTOKEN', sMin: 62, sMax: 94, dwells: ['38s', '—', '7 req'] },
      { path: '/.git/config', uas: [0, 1, 4], outcome: 'SEÑUELO', sMin: 45, sMax: 86, dwells: ['24s', '—', '5 req'] },
      { path: '/v1.44/containers/json', uas: [3], outcome: 'EN MAZE', sMin: 68, sMax: 96, dwells: ['4m 12s', '19 req', '11 req'] },
      { path: '/credentials.json', uas: [1, 2], outcome: 'HONEYTOKEN', sMin: 75, sMax: 98, dwells: ['52s', '—'] },
      { path: '/admin/login', uas: [4, 6], outcome: 'SEÑUELO', sMin: 22, sMax: 48, dwells: ['—', '3 req'] },
      { path: '/zz_artx_bogus_9f21', uas: [0, 2], outcome: 'TARPIT', sMin: 28, sMax: 72, dwells: ['45s', '60s', '12 req'] },
      { path: '/maze/a/b/c/index.html', uas: [1, 7], outcome: 'EN MAZE', sMin: 55, sMax: 88, dwells: ['6m 03s', '14 req'] },
      { path: '/.env.production', uas: [0, 1, 4], outcome: 'HONEYTOKEN', sMin: 70, sMax: 96, dwells: ['41s', '—'] },
      { path: '/v1.41/images/json', uas: [3], outcome: 'EN MAZE', sMin: 61, sMax: 90, dwells: ['2m 30s', '9 req'] },
      { path: '/.git/HEAD', uas: [5, 6], outcome: 'REGISTRADO', sMin: 8, sMax: 24, dwells: ['—'] }
    ];

    function hex16() {
      var s = '';
      for (var i = 0; i < 16; i++) s += '0123456789abcdef'[Math.floor(rand() * 16)];
      return s;
    }
    var srcIds = ipPool.map(function () { return hex16(); });

    function makeRow(offsetSec) {
      var scIdx = between(0, scenarios.length - 1);
      var sc = scenarios[scIdx];
      var oIdx = between(0, ipPool.length - 1);
      var origin = ipPool[oIdx];
      var uIdx = sc.uas[between(0, sc.uas.length - 1)];
      var score = between(sc.sMin, sc.sMax);
      var ts = new Date(Date.now() - offsetSec * 1000);
      var canaryHit = rand() < 0.08;
      var outcome = canaryHit ? 'HONEYTOKEN' : sc.outcome;
      var finalScore = canaryHit ? Math.max(score, 80) : score;
      var path = sc.path;
      var isBaseline = path.indexOf('/zz_artx_bogus') === 0;
      var isSecretHit = /\.env|\.git|credentials\.json/.test(path);
      var isTarpit = outcome === 'TARPIT';
      var isMaze = outcome === 'EN MAZE' || path.indexOf('/maze/') === 0;
      var isBait = isSecretHit && (outcome === 'HONEYTOKEN' || outcome === 'SEÑUELO');
      var rawTrap = 'other';
      if (path.indexOf('.env') !== -1) rawTrap = 'env';
      else if (path.indexOf('.git') !== -1) rawTrap = 'git';
      else if (path.indexOf('/v1.') === 0) rawTrap = 'docker';
      else if (path.indexOf('credentials.json') !== -1) rawTrap = 'creds';
      else if (path.indexOf('/admin/') === 0) rawTrap = 'login';
      else if (isMaze) rawTrap = 'maze';
      var bucketTrap = outcome === 'HONEYTOKEN' ? 'canary' : (isMaze ? 'maze' : rawTrap);
      var id = hex16();
      var reasons = ['ua:' + uas[uIdx].short];
      if (isBaseline) reasons.push('baseline_probe');
      if (isSecretHit) reasons.push('secret_path_hit');
      if (canaryHit) reasons.push('canary_token_hit');
      return {
        id: id,
        eid: id,
        src: srcIds[oIdx],
        time: utcClock(ts).slice(0, 5),
        ip: origin.ip,
        cc: origin.cc,
        ua: uas[uIdx].short,
        ua_short: uas[uIdx].short,
        family: uas[uIdx].family,
        path: path,
        score: finalScore,
        outcome: outcome,
        dwell: sc.dwells[between(0, sc.dwells.length - 1)],
        trapId: bucketTrap,
        reasons: reasons,
        isCanary: canaryHit || outcome === 'HONEYTOKEN',
        isArtex: finalScore >= 60,
        tarpitMs: isTarpit ? between(20000, 60000) : 0,
        isBaseline: isBaseline,
        isSecretHit: isSecretHit,
        isBait: isBait,
        isMaze: isMaze,
        isTarpit: isTarpit
      };
    }

    function computeCountryStats(pool) {
      var map = Object.create(null);
      pool.forEach(function (ev) {
        var cc = String(ev.cc || '').toUpperCase();
        if (!/^[A-Z]{2}$/.test(cc)) return;
        if (!map[cc]) map[cc] = { cc: cc, count: 0, canaries: 0 };
        map[cc].count += 1;
        if (ev.isCanary || ev.outcome === 'HONEYTOKEN') map[cc].canaries += 1;
      });
      return Object.keys(map).map(function (k) { return map[k]; })
        .sort(function (a, b) { return b.count - a.count || b.canaries - a.canaries; })
        .slice(0, 48);
    }

    demoEventsPool = [];
    for (var k = 0; k < 240; k++) demoEventsPool.push(makeRow(k * 137 + between(0, 25)));
    var captures = demoEventsPool.slice(0, 12);

    var traps = [
      { id: 'env', label: '/.env', count: 14682 },
      { id: 'git', label: '/.git/config', count: 9314 },
      { id: 'docker', label: 'Docker API', count: 4106 },
      { id: 'creds', label: 'credentials.json', count: 2218 },
      { id: 'canary', label: 'canary callback', count: 87 },
      { id: 'maze', label: 'maze / tarpit', count: 14820 },
      { id: 'login', label: '/admin/login', count: 6125 }
    ];

    var funnelCounts = [targetProbes, 26110, 14820, 6410, 87];
    var funnel = FUNNEL_LABELS.es.map(function (label, idx) {
      return {
        label: label,
        count: funnelCounts[idx],
        pct: Number((funnelCounts[idx] / funnelCounts[0] * 100).toFixed(1))
      };
    });

    var summary = {
      sources: 1284,
      probes: targetProbes,
      artex_high: daily.reduce(function (a, d) { return a + d.artex; }, 0),
      canaries: 87,
      countries: 74,
      tarpit_hours: 82.4
    };

    var state = {
      summary: summary,
      deltas: { sources: '+12.4%', probes: '+8.7%', artex_high: '+21.9%', canaries: '+5.3%' },
      daily: daily,
      heatmap: heatmap,
      heatCounts: heatCounts,
      countryStats: computeCountryStats(demoEventsPool),
      funnel: funnel,
      uas: uas.map(function (u) {
        return { label: u.label, family: u.family, count: u.count, share: u.share };
      }),
      traps: traps,
      captures: captures,
      empty: false,
      generated_at: new Date().toISOString()
    };

    function tick() {
      var fresh = between(1, 2);
      for (var i = 0; i < fresh; i++) {
        demoEventsPool.unshift(makeRow(i * 2));
      }
      if (demoEventsPool.length > 300) demoEventsPool.length = 300;
      state.captures = demoEventsPool.slice(0, 12);
      state.countryStats = computeCountryStats(demoEventsPool);

      var extra = between(3, 14);
      state.summary.probes += extra;
      state.daily[state.daily.length - 1].probes += extra;
      state.summary.tarpit_hours = Number((state.summary.tarpit_hours + rand() * 0.02).toFixed(2));
      if (rand() < 0.35) state.summary.sources += 1;
      if (rand() < 0.25) {
        state.summary.artex_high += 1;
        state.daily[state.daily.length - 1].artex += 1;
      }
      state.traps[0].count += between(0, 3);
      state.traps[6].count += between(0, 1);
      state.traps[1].count += between(0, 2);
      state.generated_at = new Date().toISOString();
      renderFeed(state);
    }

    return {
      start: function () {
        renderFeed(state);
        window.setInterval(function () {
          if (document.hidden) return;
          tick();
        }, DEMO_POLL_MS);
      }
    };
  }

  function boot() {
    applyStaticStrings();
    renderSyncStatus();

    var btn = document.getElementById('langToggle');
    if (btn) {
      btn.addEventListener('click', function () {
        pinnedChartIdx = -1;
        setLang(lang === 'es' ? 'en' : 'es', true);
      });
    }

    var emptyBtn = document.getElementById('toggleEmptyCharts');
    if (emptyBtn) {
      emptyBtn.addEventListener('click', function () {
        emptyChartsExpanded = !emptyChartsExpanded;
        var emptyNow = Boolean(lastFeed && (lastFeed.empty || !(Number((lastFeed.summary || {}).probes) > 0)));
        renderEmptyState(emptyNow);
      });
    }

    var heatEl = document.getElementById('heatmap');
    if (heatEl) {
      heatEl.addEventListener('mouseover', function (e) {
        var cell = e.target && e.target.closest ? e.target.closest('.heat-cell') : null;
        if (cell) showHeatTipForCell(cell);
      });
      heatEl.addEventListener('mouseleave', hideHeatTip);
      heatEl.addEventListener('click', function (e) {
        var cell = e.target && e.target.closest ? e.target.closest('.heat-cell') : null;
        if (!cell) return;
        showHeatTipForCell(cell);
        clearTimeout(heatTipTimer);
        heatTipTimer = setTimeout(hideHeatTip, 4500);
      });
    }

    var chartSvg = document.getElementById('mainChart');
    if (chartSvg) {
      chartSvg.addEventListener('keydown', function (e) {
        if (!lastDaily.length) return;
        var next = chartCursorIdx;
        if (e.key === 'ArrowRight') next = Math.min(lastDaily.length - 1, chartCursorIdx + 1);
        else if (e.key === 'ArrowLeft') next = Math.max(0, chartCursorIdx - 1);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = lastDaily.length - 1;
        else if (e.key === 'Escape') {
          pinnedChartIdx = -1;
          var tip = document.getElementById('tooltip');
          if (tip) tip.hidden = true;
          return;
        } else return;
        e.preventDefault();
        chartCursorIdx = next;
        pinnedChartIdx = next;
        showChartAt(next);
      });
      document.addEventListener('click', function (e) {
        if (pinnedChartIdx >= 0 && e.target && !chartSvg.contains(e.target)) {
          pinnedChartIdx = -1;
          var tip = document.getElementById('tooltip');
          if (tip) tip.hidden = true;
        }
      });
    }

    if (isDemo) {
      var banner = document.getElementById('demoBanner');
      if (banner) banner.hidden = false;
      createDemoState().start();
      return;
    }

    var heatmapSkeleton = [];
    for (var hr = 0; hr < 7; hr++) heatmapSkeleton.push(Array(24).fill(0));
    renderFeed({
      summary: { sources: 0, probes: 0, artex_high: 0, canaries: 0, countries: 0, tarpit_hours: 0 },
      deltas: { sources: '—', probes: '—', artex_high: '—', canaries: '—' },
      daily: Array(30).fill({ label: '', probes: 0, artex: 0, canary: 0 }),
      funnel: [
        { label: '', count: 0, pct: 0 },
        { label: '', count: 0, pct: 0 },
        { label: '', count: 0, pct: 0 },
        { label: '', count: 0, pct: 0 },
        { label: '', count: 0, pct: 0 }
      ],
      heatmap: heatmapSkeleton,
      uas: [],
      traps: [
        { id: 'env', label: '/.env', count: 0 },
        { id: 'git', label: '/.git/config', count: 0 },
        { id: 'docker', label: 'Docker API', count: 0 },
        { id: 'creds', label: 'credentials.json', count: 0 },
        { id: 'canary', label: 'canary callback', count: 0 },
        { id: 'maze', label: 'maze / tarpit', count: 0 },
        { id: 'login', label: '/admin/login', count: 0 }
      ],
      captures: [],
      empty: true
    });

    fetchFeed();
    window.setInterval(function () {
      if (!document.hidden) fetchFeed();
      else renderSyncStatus();
    }, POLL_MS);
    window.setInterval(function () {
      if (lastSyncOk || !lastSyncAt) renderSyncStatus();
    }, 5000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - lastSyncAt > POLL_MS) fetchFeed();
    });
  }

  window.PizcaLedger = Object.freeze({
    render: renderFeed,
    escapeHtml: escapeHtml,
    getFeed: function () { return lastFeed; },
    isDemo: function () { return isDemo; },
    getDemoEvents: function () { return demoEventsPool; }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
