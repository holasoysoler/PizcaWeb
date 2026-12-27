(function () {
  'use strict';

  var LM = {
    es: {
      kicker: 'DETALLE TELEMETRÍA · DATOS EN VIVO · TLP:CLEAR',
      close: 'Cerrar detalle',
      back: '← Volver',
      tabEvents: 'Capturas', tabSources: 'Fuentes', tabCountries: 'Países', tabTraps: 'Señuelos',
      kpiSources: 'Fuentes únicas', kpiProbes: 'Sondas a señuelos', kpiAi: 'Agentes IA (score ≥ 60)', kpiCanaries: 'Honeytokens activados',
      statTarpit: 'Tiempo en tarpit', statCountries: 'Países de origen', statTraps: 'Señuelos activos',
      mBaseline: 'Sondas baseline', mSecrets: 'Escaneo de secretos', mMaze: 'Desvío a maze / tarpit', mBait: 'Descarga de señuelos con honeytoken', mCanaries: 'Callback canary / honeytoken',
      filterMetric: 'Indicador', filterTrap: 'Señuelo', filterUa: 'Cliente', filterCc: 'País', filterSrc: 'Origen',
      loading: 'Cargando registros enlazados…',
      errLoad: 'No se pudieron cargar los detalles ahora mismo. Reintenta en unos segundos.',
      retry: 'Reintentar',
      emptyEvents: 'No hay capturas que coincidan con este filtro en los últimos eventos conservados.',
      emptyDemoNote: 'Modo demo: mostrando capturas sintéticas en memoria de la vista demo.',
      thUtc: 'UTC', thIp: 'IP origen', thCountry: 'País', thClient: 'Cliente', thPath: 'Señuelo alcanzado',
      thScore: 'Score', thStatus: 'Estado', thChev: '', thProbes: 'Sondas', thCanary: 'Canary', thAi: 'IA',
      thMaxAvg: 'Score máx / med', thLast: 'Última vez', thUaMain: 'UA principal', thEvents: 'Eventos',
      thUniqSources: 'Fuentes únicas', thTrapGlobal: 'Total global', thTrapSel: 'En selección', thShareLabel: 'Señuelo',
      detailTitle: 'Detalle de captura',
      detailSub: 'Registro concreto y eventos relacionados con la misma fuente.',
      kvTime: 'Hora (UTC · minuto)', kvIp: 'IP enmascarada', kvCountry: 'País', kvUa: 'Cliente (User-Agent)',
      kvFamily: 'Familia de cliente', kvPath: 'Ruta alcanzada', kvTrap: 'Tipo de señuelo', kvScore: 'Puntuación',
      kvOutcome: 'Resultado', kvDwell: 'Bucle / tiempo', kvTarpit: 'Tarpit', kvCanary: 'Es honeytoken', kvAi: 'Perfil IA',
      yes: 'Sí', no: 'No', dash: '—', none: 'Ninguno', msUnit: 'ms',
      reasonsTitle: 'Señales que dispararon la puntuación',
      relatedTitle: function (ip) { return 'Otras capturas de la misma fuente (' + ip + ')'; },
      noRelated: 'No hay más capturas recientes de esta fuente en el registro conservado.',
      btnAllFromIp: function (ip) { return 'Ver todas las capturas de ' + ip; },
      btnAllTrap: function (label) { return 'Ver todo el señuelo «' + label + '»'; },
      trapLabels: { env: '/.env', git: '/.git/config', docker: 'Docker API', creds: 'credentials.json', canary: 'canary callback', maze: 'maze / tarpit', login: '/admin/login', other: 'Otras rutas' },
      metricLabels: {
        sources: 'Fuentes únicas', probes: 'Todas las sondas', ai: 'Agentes IA (score ≥ 60)', canaries: 'Honeytokens activados',
        tarpit: 'Eventos en tarpit', baseline: 'Baseline', secrets: 'Secretos', maze: 'Maze / tarpit', bait: 'Bait descargado', countries: 'Países',
      },
      chipSrcLabel: 'Origen',
      privacyFoot: 'Privacidad: IPs truncadas a.b.c.x, hora al minuto (HH:MM UTC), sin ASN, sin parámetros de consulta y sin cuerpos de petición. Las correlaciones usan IDs opacos unidireccionales.',
      summaryFootList: function (shown, matching, ringSize, globalVal, globalLabel) {
        var base = 'Mostrando ' + shown + ' de ' + matching + ' resultados en las últimas ' + ringSize + ' capturas conservadas.';
        if (globalVal !== null && typeof globalVal !== 'undefined') base += ' Acumulado de 30 días (' + globalLabel + '): ' + Number(globalVal).toLocaleString('es-ES') + '.';
        return base;
      },
      demoListFoot: function (shown, poolSize) {
        return 'MODO DEMO · pool local de ' + poolSize + ' capturas sintéticas; se muestran ' + shown + ' filas. La cifra grande de la tarjeta es un acumulado simulado de 30 días y la API real no se consulta. ';
      },
      demoDetailFoot: 'MODO DEMO · captura sintética generada localmente en este navegador, no es un atacante real. ',
      removeFilter: 'Quitar filtro',
      openRow: 'Ver detalle',
      viewsLabel: 'Vista de detalle',
      demoSub: 'MODO DEMO · capturas sintéticas de ejemplo en memoria (no consulta la API real)',
      statusRows: function (n) { return n + (n === 1 ? ' fila mostrada' : ' filas mostradas'); },
      viewSummary: function (view, n) {
        if (view === 'sources') return 'Fuentes únicas agrupadas en el registro reciente: ' + n + '.';
        if (view === 'countries') return 'Países con actividad en el registro reciente: ' + n + '.';
        if (view === 'traps') return 'Señuelos listados (selección y total global): ' + n + '.';
        return '';
      },
      statusDetail: 'Detalle de captura cargado',
      globalLabels: {
        sources: 'fuentes únicas', probes: 'sondas totales', ai: 'fuentes IA', canaries: 'honeytokens activados', countries: 'países',
      },
      outcomes: { HONEYTOKEN: 'HONEYTOKEN', TARPIT: 'TARPIT', 'EN MAZE': 'EN MAZE', 'SEÑUELO': 'SEÑUELO', REGISTRADO: 'REGISTRADO' },
    },
    en: {
      kicker: 'TELEMETRY DRILL-DOWN · LIVE DATA · TLP:CLEAR',
      close: 'Close detail',
      back: '← Back',
      tabEvents: 'Captures', tabSources: 'Sources', tabCountries: 'Countries', tabTraps: 'Decoys',
      kpiSources: 'Unique sources', kpiProbes: 'Decoy probes', kpiAi: 'AI agents (score ≥ 60)', kpiCanaries: 'Triggered honeytokens',
      statTarpit: 'Tarpit dwell time', statCountries: 'Origin countries', statTraps: 'Decoys online',
      mBaseline: 'Baseline probes', mSecrets: 'Secret scanning', mMaze: 'Diverted to maze / tarpit', mBait: 'Honeytoken decoy download', mCanaries: 'Canary callback / honeytoken',
      filterMetric: 'Metric', filterTrap: 'Decoy', filterUa: 'Client', filterCc: 'Country', filterSrc: 'Origin',
      loading: 'Loading linked records…',
      errLoad: 'Could not load details right now. Please retry in a few seconds.',
      retry: 'Retry',
      emptyEvents: 'No captures match this filter in the most recently retained events.',
      emptyDemoNote: 'Demo mode: showing in-memory synthetic demo captures.',
      thUtc: 'UTC', thIp: 'Source IP', thCountry: 'Country', thClient: 'Client', thPath: 'Decoy hit',
      thScore: 'Score', thStatus: 'Status', thChev: '', thProbes: 'Probes', thCanary: 'Canary', thAi: 'AI',
      thMaxAvg: 'Max / avg score', thLast: 'Last seen', thUaMain: 'Top UA', thEvents: 'Events',
      thUniqSources: 'Unique sources', thTrapGlobal: 'Global total', thTrapSel: 'In selection', thShareLabel: 'Decoy',
      detailTitle: 'Capture detail',
      detailSub: 'Single record and linked events from the same origin.',
      kvTime: 'Time (UTC · minute)', kvIp: 'Masked IP', kvCountry: 'Country', kvUa: 'Client (User-Agent)',
      kvFamily: 'Client family', kvPath: 'Path hit', kvTrap: 'Decoy type', kvScore: 'Score',
      kvOutcome: 'Outcome', kvDwell: 'Loop / dwell', kvTarpit: 'Tarpit', kvCanary: 'Honeytoken', kvAi: 'AI profile',
      yes: 'Yes', no: 'No', dash: '—', none: 'None', msUnit: 'ms',
      reasonsTitle: 'Signals that raised the score',
      relatedTitle: function (ip) { return 'Other captures from this source (' + ip + ')'; },
      noRelated: 'No other recent captures from this source in the retained window.',
      btnAllFromIp: function (ip) { return 'View all captures from ' + ip; },
      btnAllTrap: function (label) { return 'View all of decoy “' + label + '”'; },
      trapLabels: { env: '/.env', git: '/.git/config', docker: 'Docker API', creds: 'credentials.json', canary: 'canary callback', maze: 'maze / tarpit', login: '/admin/login', other: 'Other paths' },
      metricLabels: {
        sources: 'Unique sources', probes: 'All decoy probes', ai: 'AI agents (score ≥ 60)', canaries: 'Triggered honeytokens',
        tarpit: 'Tarpit events', baseline: 'Baseline', secrets: 'Secrets', maze: 'Maze / tarpit', bait: 'Bait downloads', countries: 'Countries',
      },
      chipSrcLabel: 'Origin',
      privacyFoot: 'Privacy: a.b.c.x masked IPs, minute-level time (HH:MM UTC), no ASN, no query strings and no request bodies. Cross-links use one-way opaque IDs.',
      summaryFootList: function (shown, matching, ringSize, globalVal, globalLabel) {
        var base = 'Showing ' + shown + ' of ' + matching + ' matching results in the last ' + ringSize + ' retained captures.';
        if (globalVal !== null && typeof globalVal !== 'undefined') base += ' 30-day total (' + globalLabel + '): ' + Number(globalVal).toLocaleString('en-GB') + '.';
        return base;
      },
      demoListFoot: function (shown, poolSize) {
        return 'DEMO MODE · local pool of ' + poolSize + ' synthetic captures; showing ' + shown + ' rows. The card figure is a simulated 30-day total and the live API is not queried. ';
      },
      demoDetailFoot: 'DEMO MODE · synthetic capture generated locally in this browser, not a real attacker record. ',
      removeFilter: 'Remove filter',
      openRow: 'View detail',
      viewsLabel: 'Detail view',
      demoSub: 'DEMO MODE · in-memory synthetic sample captures (live API not queried)',
      statusRows: function (n) { return n + (n === 1 ? ' row shown' : ' rows shown'); },
      viewSummary: function (view, n) {
        if (view === 'sources') return 'Unique sources grouped from recent retained captures: ' + n + '.';
        if (view === 'countries') return 'Countries with activity in recent retained captures: ' + n + '.';
        if (view === 'traps') return 'Decoys listed (selection vs global total): ' + n + '.';
        return '';
      },
      statusDetail: 'Capture detail loaded',
      globalLabels: { sources: 'unique sources', probes: 'total probes', ai: 'AI sources', canaries: 'honeytokens triggered', countries: 'countries' },
      outcomes: { HONEYTOKEN: 'HONEYTOKEN', TARPIT: 'TARPIT', 'EN MAZE': 'IN MAZE', 'SEÑUELO': 'DECOY', REGISTRADO: 'LOGGED' },
    },
  };

  function t() { return document.documentElement.lang === 'en' ? LM.en : LM.es; }

  function isDemo() {
    return Boolean(window.PizcaLedger && window.PizcaLedger.isDemo && window.PizcaLedger.isDemo());
  }

  function rowBtn(label) {
    var b = h('button', 'lm-row-btn', '›');
    b.type = 'button';
    b.setAttribute('aria-label', label || t().openRow);
    return b;
  }

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  var OUTCOME_CLS = { HONEYTOKEN: 'b-honey', TARPIT: 'b-tarpit', 'EN MAZE': 'b-tarpit', 'SEÑUELO': 'b-decoy', REGISTRADO: 'b-reg' };

  function badgeNode(outcome) {
    var key = String(outcome || 'REGISTRADO').toUpperCase();
    return h('span', 'badge ' + (OUTCOME_CLS[key] || 'b-reg'), t().outcomes[key] || outcome || '—');
  }

  var dialog, bodyEl, titleEl, subEl, footEl, chipsEl, tabsEl, barEl, backBtn, closeBtn;
  var state = {
    open: false,
    stack: [],
    current: null, // { kind: 'list', filters, view } | { kind: 'single', eid, fallbackRow }
    lastListData: null,
    lastSingleData: null,
    seq: 0,
    cacheByEid: Object.create(null),
    returnEl: null,
    returnSel: '',
  };
  var pendingReturnSel = '';

  function rememberReturnFocus() {
    var active = document.activeElement;
    state.returnEl = (active && active !== document.body && active !== document.documentElement) ? active : null;
    state.returnSel = pendingReturnSel || '';
    pendingReturnSel = '';
  }

  function selectorForTrigger(target) {
    if (!target || !target.closest) return '';
    var el = target.closest('[data-kpi], [data-hero-stat], .trap-chip[data-trap-id], tr[data-cap-idx]');
    if (!el) return '';
    if (el.hasAttribute('data-kpi')) return '[data-kpi="' + el.getAttribute('data-kpi') + '"]';
    if (el.hasAttribute('data-hero-stat')) return '[data-hero-stat="' + el.getAttribute('data-hero-stat') + '"]';
    if (el.hasAttribute('data-trap-id')) return '.trap-chip[data-trap-id="' + el.getAttribute('data-trap-id') + '"]';
    return '#captureRows tr[data-cap-idx="' + el.getAttribute('data-cap-idx') + '"] .row-open';
  }

  function currentDescriptor() {
    return JSON.parse(JSON.stringify(state.current));
  }

  function pushCurrent() {
    if (state.current && state.open) {
      state.stack.push(currentDescriptor());
      if (state.stack.length > 20) state.stack.shift();
    }
  }

  function metricLabel(key) {
    return t().metricLabels[key] || key || '';
  }

  function trapLabel(id) { return t().trapLabels[id] || id || '—'; }

  function filtersTitle(filters) {
    if (filters.srcLabel) return t().filterSrc + ' · ' + filters.srcLabel;
    if (filters.trapId) return t().filterTrap + ' · ' + trapLabel(filters.trapId);
    if (filters.ua) return t().filterUa + ' · ' + filters.ua;
    if (filters.cc) return t().filterCc + ' · ' + filters.cc;
    if (filters.metric) return metricLabel(filters.metric);
    return metricLabel('probes');
  }

  function filtersSub(filters) {
    var parts = [];
    if (filters.metric) parts.push(t().filterMetric + ': ' + metricLabel(filters.metric));
    if (filters.trapId) parts.push(t().filterTrap + ': ' + trapLabel(filters.trapId));
    if (filters.ua) parts.push(t().filterUa + ': ' + filters.ua);
    if (filters.cc) parts.push(t().filterCc + ': ' + filters.cc);
    if (filters.srcLabel || filters.src) parts.push(t().filterSrc + ': ' + (filters.srcLabel || 'ID ' + filters.src.slice(0, 6)));
    return parts.length > 1 ? parts.join('  ·  ') : '';
  }

  function applyChromeLabels() {
    var d = t();
    $('ledgerModalKicker').textContent = d.kicker;
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', d.close);
    backBtn.textContent = d.back;
    tabsEl.setAttribute('aria-label', d.viewsLabel);
    tabsEl.style.display = (state.current && state.current.kind === 'single') ? 'none' : '';
    var tabs = tabsEl.querySelectorAll('[data-lm-view]');
    var map = { events: d.tabEvents, sources: d.tabSources, countries: d.tabCountries, traps: d.tabTraps };
    for (var i = 0; i < tabs.length; i++) {
      var v = tabs[i].getAttribute('data-lm-view');
      var active = Boolean(state.current && state.current.kind === 'list' && state.current.view === v);
      tabs[i].textContent = map[v];
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
      tabs[i].tabIndex = active ? 0 : -1;
    }
  }

  function $(id) { return document.getElementById(id); }

  function showDialog() {
    if (!dialog.open) {
      rememberReturnFocus();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    state.open = true;
  }

  function buildListUrl(filters) {
    var p = new URLSearchParams();
    if (filters.metric) p.set('metric', filters.metric);
    if (filters.trapId) p.set('trapId', filters.trapId);
    if (filters.ua) p.set('ua', filters.ua);
    if (filters.cc) p.set('cc', filters.cc);
    if (filters.src) p.set('src', filters.src);
    return '/api/public-captures?' + p.toString();
  }

  function renderChips(filters) {
    chipsEl.textContent = '';
    var items = [];
    if (filters.metric) items.push({ key: 'metric', text: metricLabel(filters.metric) });
    if (filters.trapId) items.push({ key: 'trapId', text: trapLabel(filters.trapId) });
    if (filters.ua) items.push({ key: 'ua', text: filters.ua });
    if (filters.cc) items.push({ key: 'cc', text: filters.cc });
    if (filters.src) items.push({ key: 'src', text: filters.srcLabel || ('ID ' + filters.src.slice(0, 6)) });

    // A single root filter is already the dialog title; never offer removing it or repeat it in a chip.
    if (items.length <= 1) return;

    items.forEach(function (it) {
      var chip = h('span', 'lm-chip', it.text);
      var rm = h('button', '', '×');
      rm.type = 'button';
      rm.setAttribute('aria-label', t().removeFilter + ': ' + it.text);
      rm.setAttribute('data-rm-filter', it.key);
      chip.appendChild(rm);
      chipsEl.appendChild(chip);
    });
  }

  function renderTable(headers, rows, emptyText) {
    var card = h('div', 'tbl-card');
    if (!rows.length) {
      card.appendChild(h('p', 'lm-status', emptyText || t().emptyEvents));
      return card;
    }
    var wrap = h('div', 'tbl-wrap');
    var table = h('table', 'cap-table');
    var thead = h('thead'), htr = h('tr');
    headers.forEach(function (label) { var th = h('th', '', label); th.setAttribute('scope', 'col'); htr.appendChild(th); });
    thead.appendChild(htr);
    table.appendChild(thead);
    var tbody = h('tbody');
    rows.forEach(function (cells, rowIdx) {
      var tr = h('tr', 'is-clickable');
      if (cells._eid) tr.setAttribute('data-eid', cells._eid);
      if (cells._src) tr.setAttribute('data-src', cells._src);
      if (cells._cc) tr.setAttribute('data-cc', cells._cc);
      if (cells._trapId) tr.setAttribute('data-trap-id-modal', cells._trapId);
      if (cells._srcLabel) tr.setAttribute('data-src-label', cells._srcLabel);
      cells.forEach(function (c) {
        var td = h('td');
        if (c && typeof c === 'object' && c.nodeType === 1) {
          if (c.tagName === 'BUTTON') td.className = 'td-act';
          td.appendChild(c);
        } else td.textContent = c === undefined || c === null ? '—' : String(c);
        tr.appendChild(td);
      });
      tr.setAttribute('data-row-idx', String(rowIdx));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    return card;
  }

  var lastTableObjects = [];

  function renderEventsListView(list, emptyOverride) {
    lastTableObjects = list || [];
    var rows = (list || []).map(function (ev, i) {
      cacheByEidPut(ev);
      var codePath = h('span', 't-path', ev.path || '/');
      codePath.title = ev.path || '/';
      var rowCells = [
        h('span', 't-muted', ev.time || '—'), h('span', 't-ip', ev.ip || '—'), ev.cc || '--',
        ev.ua || '—', codePath, String(Number(ev.score || 0)), badgeNode(ev.outcome),
        rowBtn(t().openRow + ': ' + (ev.time || '') + ' ' + (ev.ip || '') + ' ' + (ev.path || '')),
      ];
      rowCells._eid = ev.eid || '';
      rowCells._rowIdx = i;
      return rowCells;
    });
    var card = renderTable(
      [t().thUtc, t().thIp, t().thCountry, t().thClient, t().thPath, t().thScore, t().thStatus, t().thChev],
      rows,
      emptyOverride || t().emptyEvents,
    );
    // Stash index on tr elements so handler resolves exact object
    var trs = card.querySelectorAll('tbody tr');
    for (var k = 0; k < trs.length; k++) trs[k].setAttribute('data-ev-idx', String(k));
    return card;
  }

  function renderSourcesListView(sources) {
    var rows = (sources || []).map(function (s) {
      var rowCells = [
        h('span', 't-ip', s.ip || '—'), s.cc || '--', String(s.probes), String(s.canaries), String(s.ai),
        s.maxScore + ' / ' + s.avgScore, h('span', 't-muted', (s.lastTime || '—') + ' UTC'), s.ua || '—',
        rowBtn(t().openRow + ' · ' + (s.ip || '')),
      ];
      rowCells._src = s.src;
      rowCells._srcLabel = s.ip;
      return rowCells;
    });
    return renderTable(
      [t().thIp, t().thCountry, t().thProbes, t().thCanary, t().thAi, t().thMaxAvg, t().thLast, t().thUaMain, t().thChev],
      rows,
      t().emptyEvents,
    );
  }

  function renderCountriesListView(countries) {
    var rows = (countries || []).map(function (c) {
      var rowCells = [c.cc || '--', String(c.count), String(c.canaries), String(c.sources), rowBtn(t().openRow + ' · ' + (c.cc || ''))];
      rowCells._cc = c.cc;
      return rowCells;
    });
    return renderTable([t().thCountry, t().thEvents, t().thCanary, t().thUniqSources, t().thChev], rows, t().emptyEvents);
  }

  function renderTrapsListView(traps) {
    var rows = (traps || []).map(function (tr) {
      var rowCells = [
        h('code', 't-path', tr.label), String(tr.globalCount), String(tr.count), rowBtn(t().openRow + ' · ' + (tr.label || '')),
      ];
      rowCells._trapId = tr.id;
      return rowCells;
    });
    return renderTable([t().thShareLabel, t().thTrapGlobal, t().thTrapSel, t().thChev], rows, t().emptyEvents);
  }

  function cacheByEidPut(ev) {
    if (ev && ev.eid) state.cacheByEid[ev.eid] = ev;
  }

  function globalValForMetric(metric, g) {
    if (!g) return null;
    var map = { sources: g.sources, probes: g.probes, ai: g.aiSources, canaries: g.canaries, countries: g.countries };
    return map.hasOwnProperty(metric) ? map[metric] : null;
  }

  var DEMO_METRICS = {
    probes: function () { return true; },
    sources: function () { return true; },
    countries: function () { return true; },
    ai: function (ev) { return Boolean(ev.isArtex); },
    canaries: function (ev) { return Boolean(ev.isCanary); },
    tarpit: function (ev) { return Number(ev.tarpitMs || 0) > 0 || Boolean(ev.isTarpit); },
    baseline: function (ev) { return Boolean(ev.isBaseline); },
    secrets: function (ev) { return Boolean(ev.isSecretHit); },
    maze: function (ev) { return Boolean(ev.isMaze || ev.isTarpit); },
    bait: function (ev) { return Boolean(ev.isBait); },
  };

  function getDemoPool() {
    return (window.PizcaLedger && window.PizcaLedger.getDemoEvents) ? window.PizcaLedger.getDemoEvents() : [];
  }

  function findDemoEvent(eid) {
    if (!eid) return null;
    var pool = getDemoPool();
    for (var i = 0; i < pool.length; i++) if (pool[i].eid === eid) return pool[i];
    return null;
  }

  function groupDemoSources(events) {
    var map = new Map();
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (!map.has(ev.src)) map.set(ev.src, { src: ev.src, ip: ev.ip, cc: ev.cc, probes: 0, canaries: 0, ai: 0, maxScore: 0, lastTime: ev.time, uas: Object.create(null), scoreSum: 0 });
      var g = map.get(ev.src);
      g.probes += 1;
      g.scoreSum += Number(ev.score || 0);
      if (ev.isCanary) g.canaries += 1;
      if (ev.isArtex) g.ai += 1;
      if (ev.score > g.maxScore) g.maxScore = ev.score;
      g.lastTime = ev.time;
      g.uas[ev.ua] = (g.uas[ev.ua] || 0) + 1;
    }
    return Array.from(map.values())
      .sort(function (a, b) { return b.probes - a.probes || b.maxScore - a.maxScore; })
      .slice(0, 50)
      .map(function (g) {
        var topUa = Object.keys(g.uas).sort(function (a, b) { return g.uas[b] - g.uas[a]; })[0] || 'other';
        return { src: g.src, ip: g.ip, cc: g.cc, probes: g.probes, canaries: g.canaries, ai: g.ai, maxScore: g.maxScore, avgScore: Math.round(g.scoreSum / g.probes), lastTime: g.lastTime, ua: topUa };
      });
  }

  function groupDemoCountries(events) {
    var map = new Map();
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      var cc = ev.cc || '--';
      if (!map.has(cc)) map.set(cc, { cc: cc, count: 0, canaries: 0, sources: new Set() });
      var g = map.get(cc);
      g.count += 1;
      if (ev.isCanary) g.canaries += 1;
      g.sources.add(ev.src);
    }
    return Array.from(map.values())
      .sort(function (a, b) { return b.count - a.count; })
      .map(function (g) { return { cc: g.cc, count: g.count, canaries: g.canaries, sources: g.sources.size }; });
  }

  function buildDemoListData(filters, view) {
    var pool = getDemoPool();
    var pred = DEMO_METRICS[filters.metric] || DEMO_METRICS.probes;
    var filtered = pool.filter(pred);
    if (filters.trapId) filtered = filtered.filter(function (ev) { return ev.trapId === filters.trapId; });
    if (filters.ua) filtered = filtered.filter(function (ev) { return ev.ua === filters.ua; });
    if (filters.cc) filtered = filtered.filter(function (ev) { return ev.cc === filters.cc; });
    if (filters.src) filtered = filtered.filter(function (ev) { return ev.src === filters.src; });

    var feed = (window.PizcaLedger && window.PizcaLedger.getFeed) ? window.PizcaLedger.getFeed() : {};
    var s = (feed && feed.summary) || {};
    var globalSummary = {
      sources: s.sources || 0, probes: s.probes || 0, aiSources: s.artex_high || 0,
      canaries: s.canaries || 0, countries: s.countries || 0,
    };
    var globalByTrap = Object.create(null);
    ((feed && feed.traps) || []).forEach(function (tr) { globalByTrap[tr.id] = Number(tr.count || 0); });
    var ids = ['env', 'git', 'docker', 'creds', 'canary', 'maze', 'login', 'other'];
    var traps = ids.map(function (id) {
      var selCount = filtered.filter(function (ev) { return ev.trapId === id; }).length;
      return { id: id, label: trapLabel(id), count: selCount, globalCount: Object.prototype.hasOwnProperty.call(globalByTrap, id) ? globalByTrap[id] : selCount };
    });

    return {
      ok: true, demo: true, view: view,
      globalSummary: globalSummary,
      ringSize: pool.length,
      matchingInRing: filtered.length,
      returned: Math.min(50, filtered.length),
      events: filtered.slice(0, 50),
      sources: groupDemoSources(filtered),
      countries: groupDemoCountries(filtered),
      traps: traps,
      related: [],
    };
  }

  function renderListFromData(data, filters, view) {
    state.lastListData = data;
    var d = t();
    titleEl.textContent = filtersTitle(filters);
    subEl.textContent = data && data.demo ? d.demoSub : filtersSub(filters);
    renderChips(filters);
    chipsEl.classList.remove('lm-hidden');
    barEl.classList.remove('lm-hidden');
    applyChromeLabels();

    var node;
    if (view === 'sources') node = renderSourcesListView(data.sources);
    else if (view === 'countries') node = renderCountriesListView(data.countries);
    else if (view === 'traps') node = renderTrapsListView(data.traps);
    else node = renderEventsListView(data.events || []);

    bodyEl.textContent = '';
    bodyEl.appendChild(node);

    var shownCount = view === 'sources' ? (data.sources || []).length
      : view === 'countries' ? (data.countries || []).length
      : view === 'traps' ? (data.traps || []).length
      : (data.events || []).length;
    var matchingCount = data.matchingInRing !== undefined ? data.matchingInRing : shownCount;
    if (data.demo) {
      footEl.textContent = d.demoListFoot(shownCount, data.ringSize) + d.privacyFoot;
    } else {
      var globalVal = (filters.metric && view === 'events') ? globalValForMetric(filters.metric, data.globalSummary) : null;
      var globalLabel = t().globalLabels[filters.metric] || t().globalLabels.probes;
      footEl.textContent = (data.ringSize !== undefined
        ? (view === 'events'
          ? d.summaryFootList(shownCount, matchingCount, data.ringSize, globalVal, globalLabel)
          : d.viewSummary(view, shownCount))
        : '') + '  ' + d.privacyFoot;
    }
    var liveEl = $('ledgerModalStatus');
    if (liveEl) liveEl.textContent = d.statusRows(shownCount);
  }

  function openList(filters, view, push) {
    if (push !== false) pushCurrent();
    state.current = { kind: 'list', filters: Object.assign({}, filters), view: view || 'events' };
    showDialog();
    backBtn.hidden = state.stack.length === 0;
    applyChromeLabels();
    renderChips(state.current.filters);
    bodyEl.textContent = '';
    bodyEl.appendChild(h('p', 'lm-status', t().loading));
    footEl.textContent = t().privacyFoot;
    titleEl.textContent = filtersTitle(state.current.filters);
    subEl.textContent = isDemo() ? t().demoSub : filtersSub(state.current.filters);

    if (isDemo()) {
      renderListFromData(buildDemoListData(state.current.filters, state.current.view), state.current.filters, state.current.view);
      return;
    }

    var seq = ++state.seq;
    fetch(buildListUrl(state.current.filters), { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (data) {
        if (seq !== state.seq || !state.current || state.current.kind !== 'list') return;
        renderListFromData(data, state.current.filters, state.current.view);
      })
      .catch(function () {
        if (seq !== state.seq || !state.current || state.current.kind !== 'list') return;
        bodyEl.textContent = '';
        bodyEl.appendChild(h('p', 'lm-status is-error', t().errLoad));
        var btn = h('button', 'lm-btn', t().retry);
        btn.type = 'button';
        btn.setAttribute('data-lm-retry', '1');
        bodyEl.appendChild(btn);
      });
  }

  function renderSingleView(ev, related, extraNote, relatedLoading) {
    var d = t();
    state.lastSingleData = { ev: ev, related: related || [] };
    if (ev && ev.eid) cacheByEidPut(ev);
    titleEl.textContent = d.detailTitle + (ev && ev.ip ? ' · ' + ev.ip : '');
    subEl.textContent = d.detailSub;
    chipsEl.textContent = '';
    chipsEl.classList.add('lm-hidden');
    barEl.classList.remove('lm-hidden');
    applyChromeLabels();

    bodyEl.textContent = '';

    var actions = h('div', 'lm-actions');
    if (ev && ev.src) {
      var bIp = h('button', 'lm-btn', d.btnAllFromIp(ev.ip || ''));
      bIp.type = 'button';
      bIp.setAttribute('data-lm-goto-src', ev.src || '');
      bIp.setAttribute('data-lm-goto-label', ev.ip || '');
      actions.appendChild(bIp);
    }
    if (ev && ev.trapId) {
      var bTr = h('button', 'lm-btn ghost', d.btnAllTrap(trapLabel(ev.trapId)));
      bTr.type = 'button';
      bTr.setAttribute('data-lm-goto-trap', ev.trapId);
      actions.appendChild(bTr);
    }
    bodyEl.appendChild(actions);

    var dl = h('dl', 'lm-kv');
    var pairs = [
      [d.kvTime, ev && ev.time ? ev.time + ' UTC' : d.dash],
      [d.kvIp, ev && ev.ip],
      [d.kvCountry, ev && ev.cc],
      [d.kvUa, ev && ev.ua],
      [d.kvFamily, ev && ev.family],
      [d.kvPath, ev && ev.path],
      [d.kvTrap, ev && ev.trapId ? trapLabel(ev.trapId) : null],
      [d.kvScore, ev ? String(ev.score) : d.dash],
      [d.kvOutcome, null],
      [d.kvDwell, ev && ev.dwell],
      [d.kvTarpit, ev && ev.tarpitMs ? ev.tarpitMs + ' ' + d.msUnit : d.dash],
      [d.kvCanary, ev && ev.isCanary ? d.yes : d.no],
      [d.kvAi, ev && ev.isArtex ? d.yes : d.no],
    ];
    pairs.forEach(function (p) {
      var row = h('div', 'lm-kv-row');
      row.appendChild(h('dt', '', p[0]));
      var dd = h('dd');
      if (p[0] === d.kvOutcome) dd.appendChild(badgeNode(ev && ev.outcome));
      else dd.textContent = p[1] || d.dash;
      row.appendChild(dd);
      dl.appendChild(row);
    });
    bodyEl.appendChild(dl);

    bodyEl.appendChild(h('h3', 'lm-subhead', d.reasonsTitle));
    var reasonsWrap = h('div', 'lm-reasons');
    var reasons = (ev && Array.isArray(ev.reasons)) ? ev.reasons : [];
    if (!reasons.length) reasonsWrap.appendChild(elSpanMuted(d.none));
    reasons.forEach(function (r) {
      reasonsWrap.appendChild(h('span', 'lm-reason', String(r).replace(/_/g, ' ')));
    });
    bodyEl.appendChild(reasonsWrap);

    bodyEl.appendChild(h('h3', 'lm-subhead', d.relatedTitle(ev && ev.ip ? ev.ip : '')));
    if (extraNote) bodyEl.appendChild(h('p', 't-muted', extraNote));
    bodyEl.appendChild(renderEventsListView(related || [], relatedLoading ? d.loading : d.noRelated));

    footEl.textContent = isDemo() ? (d.demoDetailFoot + d.privacyFoot) : d.privacyFoot;
    var liveEl = $('ledgerModalStatus');
    if (liveEl) liveEl.textContent = d.statusDetail;
  }

  function elSpanMuted(text) { return h('span', 't-muted', text); }

  function openSingle(eid, fallbackEv, push) {
    if (push !== false) pushCurrent();
    state.current = { kind: 'single', eid: eid || '', fallbackRow: fallbackEv || null };
    showDialog();
    backBtn.hidden = state.stack.length === 0;

    var cached = eid && state.cacheByEid[eid];
    var baseEv = cached || fallbackEv;
    if (baseEv) renderSingleView(baseEv, state.lastSingleData && state.lastSingleData.ev && state.lastSingleData.ev.eid === eid ? state.lastSingleData.related : [], '', Boolean(eid));
    else {
      barEl.classList.remove('lm-hidden');
      bodyEl.textContent = '';
      bodyEl.appendChild(h('p', 'lm-status', t().loading));
    }

    if (!eid) {
      // Demo / local row without backend id: derive related rows locally from current feed captures
      var relLocal = [];
      var feed = window.PizcaLedger && window.PizcaLedger.getFeed ? window.PizcaLedger.getFeed() : null;
      if (feed && Array.isArray(feed.captures) && baseEv) {
        relLocal = feed.captures.filter(function (r) {
          return r.ip === baseEv.ip && (r.time !== baseEv.time || r.path !== baseEv.path);
        }).slice(0, 12).map(fromFeedRow);
      }
      renderSingleView(baseEv, relLocal, '');
      return;
    }

    if (isDemo()) {
      var exactDemo = findDemoEvent(eid) || baseEv || fallbackEv;
      if (exactDemo) {
        var pool = getDemoPool();
        var relDemo = pool.filter(function (ev) { return ev.src === exactDemo.src && ev.eid !== exactDemo.eid; }).slice(0, 12);
        renderSingleView(exactDemo, relDemo, '');
      } else {
        bodyEl.textContent = '';
        bodyEl.appendChild(h('p', 'lm-status is-error', t().errLoad));
      }
      return;
    }

    var seq = ++state.seq;
    fetch('/api/public-captures?eid=' + encodeURIComponent(eid), { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (data) {
        if (seq !== state.seq || !state.current || state.current.kind !== 'single' || state.current.eid !== eid) return;
        var exact = (data.events && data.events[0]) || baseEv || fallbackEv;
        renderSingleView(exact, data.related || [], exact && !data.events[0] ? '' : '');
      })
      .catch(function () {
        if (seq !== state.seq || !state.current || state.current.kind !== 'single' || state.current.eid !== eid) return;
        if (!baseEv) {
          bodyEl.textContent = '';
          bodyEl.appendChild(h('p', 'lm-status is-error', t().errLoad));
        }
      });
  }

  function fromFeedRow(r) {
    var path = r.path || '/';
    var trapId = 'other';
    if (path.indexOf('.env') !== -1) trapId = 'env';
    else if (path.indexOf('.git') !== -1) trapId = 'git';
    else if (path.indexOf('canary:') !== -1) trapId = 'canary';
    return {
      eid: r.id || '', src: r.src || '', time: r.time || '—', ip: r.ip || '—', cc: r.cc || '--',
      ua: r.ua_short || '—', family: '', path: path, score: Number(r.score || 0), outcome: r.outcome || 'REGISTRADO',
      dwell: r.dwell || '—', trapId: trapId, reasons: [], isCanary: String(r.outcome).toUpperCase() === 'HONEYTOKEN',
      isArtex: Number(r.score) >= 60, tarpitMs: 0,
    };
  }

  function restoreDescriptor(desc, push) {
    if (!desc) return;
    if (desc.kind === 'single') openSingle(desc.eid, desc.fallbackRow, push);
    else openList(desc.filters, desc.view, push);
  }

  function openDescriptor(desc) { restoreDescriptor(desc, true); }

  function goBack() {
    if (!state.stack.length) { dialog.close(); return; }
    var prev = state.stack.pop();
    tabsEl.style.display = '';
    restoreDescriptor(prev, false);
  }

  // Delegated clicks and keyboard activation
  function activate(target, evt) {
    // Inside modal actions first
    if (dialog.contains(target)) {
      if (target.closest && target.closest('#ledgerModalClose')) { dialog.close(); return true; }
      if (target.closest && target.closest('#ledgerModalBack')) { goBack(); return true; }
      var tabBtn = target.closest ? target.closest('[data-lm-view]') : null;
      if (tabBtn && state.current && state.current.kind === 'list') {
        state.current.view = tabBtn.getAttribute('data-lm-view');
        if (state.lastListData) renderListFromData(state.lastListData, state.current.filters, state.current.view);
        return true;
      }
      var rmBtn = target.closest ? target.closest('[data-rm-filter]') : null;
      if (rmBtn && state.current && state.current.kind === 'list') {
        var key = rmBtn.getAttribute('data-rm-filter');
        var nextFilters = Object.assign({}, state.current.filters);
        delete nextFilters[key];
        if (key === 'src') delete nextFilters.srcLabel;
        pushCurrent();
        openList(nextFilters, state.current.view, false);
        return true;
      }
      if (target.closest && target.closest('[data-lm-retry]') && state.current) {
        restoreDescriptor(state.current, false);
        return true;
      }
      var gotoSrc = target.closest ? target.closest('[data-lm-goto-src]') : null;
      if (gotoSrc) {
        var f1 = {};
        f1.src = gotoSrc.getAttribute('data-lm-goto-src');
        f1.srcLabel = gotoSrc.getAttribute('data-lm-goto-label');
        openList(f1, 'events');
        return true;
      }
      var gotoTr = target.closest ? target.closest('[data-lm-goto-trap]') : null;
      if (gotoTr) {
        var f2 = {};
        f2.trapId = gotoTr.getAttribute('data-lm-goto-trap');
        openList(f2, 'events');
        return true;
      }
      // Rows inside modal
      var mEvRow = target.closest ? target.closest('tr[data-eid]') : null;
      if (mEvRow) {
        var idx = parseInt(mEvRow.getAttribute('data-ev-idx'), 10);
        var obj = state.cacheByEid[mEvRow.getAttribute('data-eid')] || (!isNaN(idx) ? lastTableObjects[idx] : null) || null;
        openSingle(mEvRow.getAttribute('data-eid'), obj);
        return true;
      }
      var mSrcRow = target.closest ? target.closest('tr[data-src]') : null;
      if (mSrcRow && state.current && state.current.kind === 'list') {
        var nf = Object.assign({}, state.current.filters);
        nf.src = mSrcRow.getAttribute('data-src');
        nf.srcLabel = mSrcRow.getAttribute('data-src-label') || '';
        openList(nf, 'events');
        return true;
      }
      var mCcRow = target.closest ? target.closest('tr[data-cc]') : null;
      if (mCcRow && state.current && state.current.kind === 'list') {
        var nf2 = Object.assign({}, state.current.filters);
        nf2.cc = mCcRow.getAttribute('data-cc');
        openList(nf2, 'events');
        return true;
      }
      var mTrRow = target.closest ? target.closest('tr[data-trap-id-modal]') : null;
      if (mTrRow && state.current && state.current.kind === 'list') {
        var nf3 = Object.assign({}, state.current.filters);
        nf3.trapId = mTrRow.getAttribute('data-trap-id-modal');
        openList(nf3, 'events');
        return true;
      }
      return false;
    }

    // Outside modal: KPI cards
    var kpi = target.closest ? target.closest('[data-kpi]') : null;
    if (kpi) {
      var k = kpi.getAttribute('data-kpi');
      state.stack = [];
      if (k === 'sources') openList({ metric: 'sources' }, 'sources');
      else if (k === 'ai') openList({ metric: 'ai' }, 'sources');
      else if (k === 'canaries') openList({ metric: 'canaries' }, 'events');
      else openList({ metric: 'probes' }, 'events');
      return true;
    }
    // Hero stat boxes
    var hs = target.closest ? target.closest('[data-hero-stat]') : null;
    if (hs) {
      var hKey = hs.getAttribute('data-hero-stat');
      state.stack = [];
      if (hKey === 'tarpit') openList({ metric: 'tarpit' }, 'events');
      else if (hKey === 'countries') openList({ metric: 'countries' }, 'countries');
      else openList({ metric: 'probes' }, 'traps');
      return true;
    }
    // Live capture rows on landing
    var capRow = target.closest ? target.closest('#captureRows tr[data-cap-idx]') : null;
    if (capRow) {
      var rIdx = parseInt(capRow.getAttribute('data-cap-idx'), 10);
      var feed = window.PizcaLedger && window.PizcaLedger.getFeed ? window.PizcaLedger.getFeed() : null;
      var r = feed && Array.isArray(feed.captures) ? feed.captures[rIdx] : null;
      if (r) {
        var fullDemo = isDemo() ? findDemoEvent(r.id) : null;
        var pub = fullDemo || fromFeedRow(r);
        state.cacheByEid[pub.eid] = pub;
        state.stack = [];
        openSingle(pub.eid, pub, false);
      }
      return true;
    }
    // UA list rows
    var uaRow = target.closest ? target.closest('[data-ua-label]') : null;
    if (uaRow) {
      var ua = uaRow.getAttribute('data-ua-label') || '';
      state.stack = [];
      if (ua) openList({ ua: ua }, 'events');
      return true;
    }
    // Trap chips
    var tChip = target.closest ? target.closest('.trap-chip[data-trap-id]') : null;
    if (tChip) {
      var tid = tChip.getAttribute('data-trap-id');
      state.stack = [];
      if (tid) openList({ trapId: tid }, 'events');
      return true;
    }
    // Funnel rows
    var fRow = target.closest ? target.closest('[data-funnel-idx]') : null;
    if (fRow) {
      var fi = parseInt(fRow.getAttribute('data-funnel-idx'), 10);
      var metrics = ['baseline', 'secrets', 'maze', 'bait', 'canaries'];
      var m = metrics[fi] || 'probes';
      state.stack = [];
      openList({ metric: m }, 'events');
      return true;
    }
    return false;
  }

  function bootDrill() {
    dialog = $('ledgerModal');
    if (!dialog) return;
    bodyEl = $('ledgerModalBody');
    titleEl = $('ledgerModalTitle');
    subEl = $('ledgerModalSub');
    footEl = $('ledgerModalFoot');
    chipsEl = $('ledgerModalChips');
    tabsEl = $('ledgerModalTabs');
    barEl = $('ledgerModalBar');
    backBtn = $('ledgerModalBack');
    closeBtn = $('ledgerModalClose');

    applyChromeLabels();
    tabsEl.style.display = '';

    document.addEventListener('click', function (e) {
      if (!state.open) pendingReturnSel = selectorForTrigger(e.target);
      activate(e.target, e);
    });
    tabsEl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      var tabs = Array.prototype.slice.call(tabsEl.querySelectorAll('[data-lm-view]'));
      var idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      e.preventDefault();
      var next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else next = tabs.length - 1;
      tabs[next].focus();
      tabs[next].click();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var target = e.target;
      if (!target || !target.closest) return;
      // Only activate on role=button rows/cards (avoid hijacking normal buttons/links/inputs)
      if (target.getAttribute('role') === 'button' && !target.matches('button')) {
        e.preventDefault();
        activate(target, e);
      }
    });

    dialog.addEventListener('close', function () {
      state.open = false;
      state.stack = [];
      state.current = null;
      state.seq++;
      tabsEl.style.display = '';
      var retEl = state.returnEl, retSel = state.returnSel;
      state.returnEl = null;
      state.returnSel = '';
      // Run after native dialog close focus steps, which otherwise can overwrite focus to a detached node.
      setTimeout(function () {
        if (state.open) return;
        var focusEl = (retEl && retEl !== document.body && retEl !== document.documentElement && document.contains(retEl)) ? retEl : null;
        if (!focusEl && retSel) focusEl = document.querySelector(retSel);
        if (!focusEl) focusEl = document.querySelector('[data-kpi="probes"]');
        if (focusEl && typeof focusEl.focus === 'function') focusEl.focus();
      }, 0);
    });

    dialog.addEventListener('click', function (e) {
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dialog.close();
    });

    var langBtn = $('langToggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        setTimeout(function () {
          if (!state.current) { applyChromeLabels(); return; }
          applyChromeLabels();
          if (state.current.kind === 'list' && state.lastListData) {
            renderListFromData(state.lastListData, state.current.filters, state.current.view);
          } else if (state.current.kind === 'single' && state.lastSingleData) {
            renderSingleView(state.lastSingleData.ev, state.lastSingleData.related, '');
          }
        }, 60);
      });
    }

    window.PizcaDrill = Object.freeze({
      openList: function (filters, view) { openList(filters || {}, view || 'events', false); },
      openSingle: function (eid) { openSingle(eid, null, false); },
      close: function () { if (dialog.open) dialog.close(); },
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootDrill);
  else bootDrill();
})();
