(() => {
  'use strict';

  const STR = {
    es: {
      pageTitle: 'Informes CTI · Pablo Soler — Cybersecurity',
      skipLink: 'Saltar al informe', navHome: 'Inicio', navTelemetry: 'Telemetría', navReports: 'Informes',
      pillTlp: 'TLP:CLEAR · EN VIVO', kicker: 'INTELIGENCIA DE AMENAZAS · HONEYPOT EN VIVO · TLP:CLEAR',
      title: 'Informes CTI del honeypot',
      lead: 'Informes generados automáticamente sobre capturas reales de este dominio señuelo: perfiles de agentes autónomos (ARTEX y otros), reúso de credenciales falsas, técnica ATT&CK con evidencia e IOCs enmascarados.',
      archiveLink: 'Archivo histórico diario en GitHub (cti-reports) ↗', archiveNote: 'Generación diaria automática · sin intervención manual',
      lockBtn: 'Bloquear', unlockToggle: 'Ver informe completo', tokenLabel: 'Token de administrador (HONEYPOT_ADMIN_TOKEN)',
      tokenPh: 'Pega tu token aquí…', unlockSubmit: 'Desbloquear', refresh: 'Actualizar', tocSummary: 'Resumen',
      tocTraps: 'Señuelos y clientes', tocActors: 'Actores', tocIncidents: 'Canary y Docker', tocMitre: 'MITRE ATT&CK', tocIocs: 'IOCs',
      footerNote: 'Pablo Soler · Cybersecurity · Informes TLP:CLEAR generados automáticamente', footerPolicy: 'Política',
      tokenHint: 'El token se envía únicamente a /api/cti-report de este dominio mediante cabecera Authorization y se recuerda solo en esta pestaña (sessionStorage). Nunca se incluye en URLs ni en almacenamiento permanente.',
      accessPub: 'Vista pública sanitizada: IDs correlacionales y horas redondeadas a la hora; hashes y comandos ocultos.',
      accessFull: 'Informe completo desbloqueado: hashes de correlación, horas exactas y comandos detallados visibles.',
      loading: 'Cargando informe…', updated: 'Actualizado correctamente.',
      errLoad: 'No se pudo cargar el informe ahora mismo. Reintenta en unos segundos.',
      errToken: 'Token incorrecto (401). Comprueba el valor e inténtalo de nuevo.',
      errServerToken: 'El servidor no tiene configurado HONEYPOT_ADMIN_TOKEN (503).',
      errTokenHttp: 'Error al validar el token (HTTP ',
      errTokenEnd: ').',
      windowFrom: 'Ventana:', windowGen: 'Generado:', windowUtc: 'UTC', windowRetention: 'Máx. 2.000 capturas recientes',
      mProbes: 'Capturas totales', mSources: 'Fuentes únicas', mArtex: 'Sondas perfil ARTEX', mHigh: 'Fuentes score ≥ 60',
      mCanary: 'Honeytokens usados', mCountries: 'Países observados', mSecrets: 'Sondas a secretos', mMaze: 'Eventos en maze',
      mTarpit: 'Tarpit (min)', mUnique: 'origen(es)', mOfProbes: 'del total de sondas',
      execTitle: 'Resumen ejecutivo',
      secTraps: 'Distribución por señuelo y cliente', secActors: 'Perfiles de actores / fuentes',
      secIncidents: 'Incidentes honeytoken y actividad Docker', secMitre: 'Mapeo MITRE ATT&CK (con evidencia)',
      secTimeline: 'Línea temporal diaria', secIocs: 'Indicadores (IOCs) · correlación',
      trapsLabel: 'Señuelo', trapId: 'ID', hits: 'Impactos', share: 'Cuota',
      uaTag: 'Etiqueta UA', family: 'Familia', captures: 'Capturas', sourcesCol: 'Fuentes',
      actorId: 'ID actor', sourceIdCol: 'source_id (hash)', ipMaskedCol: 'IP enmascarada', country: 'País', probesCol: 'Sondas',
      scoreCol: 'Score máx / med', uasCol: 'UAs', flagsCol: 'Señales', lastSeenCol: 'Última vez (UTC)',
      timeCol: 'Fecha/hora (UTC)', callbackIp: 'IP callback', routeCol: 'Ruta', uaCol: 'User-Agent', detailCol: 'Comando / detalle',
      methodCol: 'Método', scoreOnly: 'Score',
      canaryCard: 'Reúso / callbacks de honeytokens', dockerCard: 'Petición a API Docker simulada',
      pubDetailNote: 'Los campos de comando/detalle solo aparecen en el informe completo desbloqueado.',
      evidences: 'evidencias', activeDays: 'días activos', dateCol: 'Fecha (UTC)', artexCol: 'Perfil ARTEX', canaryCol: 'Canary',
      iocUa: 'Etiquetas User-Agent sospechosas o frecuentes', iocPaths: 'Rutas más sondeadas',
      iocRanges: 'Rangos /24 observados (defanged · NO bloquear)', noRows: 'Sin registros en esta ventana.',
      lockedHiddenDetail: 'Vista pública: columnas de comandos y hashes ocultas. Usa «Ver informe completo» para verlas.',
      flags: {
        canary_reuse: 'Reúso canary', identity_rotation: 'Rotación UA', docker_poc: 'Docker PoC',
        artex_ua: 'UA ARTEX', tarpit_trapped: 'Tarpit', maze_trapped: 'Maze',
      },
    },
    en: {
      pageTitle: 'CTI Reports · Pablo Soler — Cybersecurity',
      skipLink: 'Skip to report', navHome: 'Home', navTelemetry: 'Telemetry', navReports: 'Reports',
      pillTlp: 'TLP:CLEAR · LIVE', kicker: 'THREAT INTELLIGENCE · LIVE HONEYPOT · TLP:CLEAR',
      title: 'Honeypot CTI reports',
      lead: 'Reports generated automatically over real captures from this decoy domain: profiles of autonomous agents (ARTEX and others), fake credential reuse, evidence-backed ATT&CK techniques and masked IOCs.',
      archiveLink: 'Daily historical archive on GitHub (cti-reports) ↗', archiveNote: 'Daily automated generation · zero manual steps',
      lockBtn: 'Lock', unlockToggle: 'View full report', tokenLabel: 'Admin token (HONEYPOT_ADMIN_TOKEN)',
      tokenPh: 'Paste your token here…', unlockSubmit: 'Unlock', refresh: 'Refresh', tocSummary: 'Summary',
      tocTraps: 'Decoys & clients', tocActors: 'Actors', tocIncidents: 'Canary & Docker', tocMitre: 'MITRE ATT&CK', tocIocs: 'IOCs',
      footerNote: 'Pablo Soler · Cybersecurity · Automatically generated TLP:CLEAR reports', footerPolicy: 'Policy',
      tokenHint: 'The token is sent only to this domain’s /api/cti-report via the Authorization header and remembered only in this tab (sessionStorage). It is never placed in URLs or persistent storage.',
      accessPub: 'Sanitized public view: correlational IDs and hour-rounded timestamps; hashes and commands hidden.',
      accessFull: 'Full report unlocked: correlation hashes, exact timestamps and command details visible.',
      loading: 'Loading report…', updated: 'Updated successfully.',
      errLoad: 'Could not load the report right now. Please retry in a few seconds.',
      errToken: 'Wrong token (401). Check the value and try again.',
      errServerToken: 'Server has HONEYPOT_ADMIN_TOKEN unconfigured (503).',
      errTokenHttp: 'Token validation failed (HTTP ',
      errTokenEnd: ').',
      windowFrom: 'Window:', windowGen: 'Generated:', windowUtc: 'UTC', windowRetention: 'Up to 2,000 recent captures',
      mProbes: 'Total captures', mSources: 'Unique sources', mArtex: 'ARTEX-profile probes', mHigh: 'Score ≥ 60 sources',
      mCanary: 'Honeytokens replayed', mCountries: 'Countries observed', mSecrets: 'Secret decoy hits', mMaze: 'Maze events',
      mTarpit: 'Tarpit (min)', mUnique: 'origin(s)', mOfProbes: 'of total probes',
      execTitle: 'Executive summary',
      secTraps: 'Decoy and client distribution', secActors: 'Actor / source profiles',
      secIncidents: 'Honeytoken incidents and Docker activity', secMitre: 'MITRE ATT&CK mapping (evidence-backed)',
      secTimeline: 'Daily timeline', secIocs: 'Indicators (IOCs) · correlation',
      trapsLabel: 'Decoy', trapId: 'ID', hits: 'Hits', share: 'Share',
      uaTag: 'UA tag', family: 'Family', captures: 'Captures', sourcesCol: 'Sources',
      actorId: 'Actor ID', sourceIdCol: 'source_id (hash)', ipMaskedCol: 'Masked IP', country: 'Country', probesCol: 'Probes',
      scoreCol: 'Max / avg score', uasCol: 'UAs', flagsCol: 'Signals', lastSeenCol: 'Last seen (UTC)',
      timeCol: 'Time (UTC)', callbackIp: 'Callback IP', routeCol: 'Path', uaCol: 'User-Agent', detailCol: 'Command / detail',
      methodCol: 'Method', scoreOnly: 'Score',
      canaryCard: 'Honeytoken replays / callbacks', dockerCard: 'Simulated Docker API requests',
      pubDetailNote: 'Command/detail fields only appear in the unlocked full report.',
      evidences: 'evidence items', activeDays: 'active days', dateCol: 'Date (UTC)', artexCol: 'ARTEX profile', canaryCol: 'Canary',
      iocUa: 'Suspicious or frequent User-Agent tags', iocPaths: 'Most-probed paths',
      iocRanges: 'Observed /24 ranges (defanged · DO NOT block)', noRows: 'No records in this window.',
      lockedHiddenDetail: 'Public view: command and hash columns are hidden. Use “View full report” to reveal them.',
      flags: {
        canary_reuse: 'Canary reuse', identity_rotation: 'Identity rotation', docker_poc: 'Docker PoC',
        artex_ua: 'ARTEX UA', tarpit_trapped: 'Tarpit', maze_trapped: 'Maze',
      },
    },
  };

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const validDays = [1, 7, 30];
  const initialDays = validDays.includes(Number(params.get('days'))) ? Number(params.get('days')) : 7;

  let savedLang = '';
  try { savedLang = localStorage.getItem('pizca.lang') || ''; } catch { /* ignore */ }
  const initialLang = params.get('lang') === 'en' || params.get('lang') === 'es'
    ? params.get('lang')
    : (savedLang === 'en' || savedLang === 'es' ? savedLang : 'es');

  let savedToken = '';
  try { savedToken = sessionStorage.getItem('pizca.hp.token') || ''; } catch { /* ignore */ }

  const state = { lang: initialLang, days: initialDays, token: savedToken, unlocked: false, data: null };
  let reqSeq = 0;
  const t = () => STR[state.lang] || STR.es;

  function h(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function num(n) { return Number(n || 0).toLocaleString(state.lang === 'es' ? 'es-ES' : 'en-GB'); }
  function fmtIso(iso) { return typeof iso === 'string' && iso.length >= 16 ? iso.slice(0, 16).replace('T', ' ') + ' UTC' : String(iso || '—'); }

  function applyChromeI18n() {
    const d = t();
    document.documentElement.lang = state.lang;
    document.title = d.pageTitle;
    document.querySelectorAll('[data-rp]').forEach((node) => {
      const key = node.getAttribute('data-rp');
      if (d[key]) node.textContent = d[key];
    });
    document.querySelectorAll('[data-rp-ph]').forEach((node) => {
      const key = node.getAttribute('data-rp-ph');
      if (d[key]) node.setAttribute('placeholder', d[key]);
    });
    const langBtn = $('langToggle');
    langBtn.textContent = state.lang === 'es' ? 'EN' : 'ES';
    langBtn.setAttribute('aria-label', state.lang === 'es' ? 'Switch to English' : 'Cambiar a español');
    $('tokenHint').textContent = d.tokenHint;
    document.querySelectorAll('#rangeGroup button').forEach((b) => {
      b.classList.toggle('active', Number(b.getAttribute('data-days')) === state.days);
    });
    updateAccessBar();
  }

  function updateAccessBar() {
    const bar = document.querySelector('.access-bar');
    bar.classList.toggle('unlocked', state.unlocked);
    $('accessText').textContent = state.unlocked ? t().accessFull : t().accessPub;
    $('openUnlockBtn').hidden = state.unlocked;
    $('lockBtn').hidden = !state.unlocked;
    if (state.unlocked) $('unlockPanel').hidden = true;
  }

  function makeTable(headers, rows, minClass = 'rp-fit') {
    const card = h('div', 'tbl-card');
    if (!rows.length) {
      card.appendChild(h('p', 'empty-note', t().noRows));
      return card;
    }
    const wrap = h('div', 'tbl-wrap');
    const table = h('table', 'cap-table ' + minClass);
    const thead = h('thead');
    const htr = h('tr');
    for (const label of headers) htr.appendChild(h('th', '', label));
    thead.appendChild(htr);
    table.appendChild(thead);
    const tbody = h('tbody');
    for (const row of rows) {
      const tr = h('tr');
      for (const cell of row) {
        const td = h('td');
        if (cell && typeof cell === 'object' && cell.nodeType === 1) {
          if (cell._wrapFlags) { td.className = 'td-flags'; }
          if (cell._cls) td.className = cell._cls;
          td.appendChild(cell);
        } else {
          td.textContent = String(cell ?? '—');
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    return card;
  }

  function flagsNode(flags) {
    const frag = h('span');
    frag._wrapFlags = true;
    if (!flags || !flags.length) { frag.textContent = '—'; return frag; }
    const labels = t().flags;
    for (const f of flags) {
      const tone = f === 'canary_reuse' ? 'coral' : (f === 'identity_rotation' || f === 'docker_poc') ? 'warn' : '';
      frag.appendChild(h('span', 'flag-chip ' + tone, labels[f] || f));
    }
    return frag;
  }

  function sectionHead(id, title, meta) {
    const sec = h('section', 'rp-section');
    sec.id = id;
    const head = h('div', 'rp-sec-head');
    head.appendChild(h('h2', '', title));
    if (meta) head.appendChild(h('span', 'rp-sec-meta', meta));
    sec.appendChild(head);
    return sec;
  }

  function metricCard(label, val, sub, tone) {
    const c = h('div', 'metric-card');
    c.appendChild(h('div', 'metric-label', label));
    c.appendChild(h('div', 'metric-val ' + (tone || ''), val));
    if (sub) c.appendChild(h('div', 'metric-sub', sub));
    return c;
  }

  function render(data) {
    state.data = data;
    state.unlocked = data.meta && data.meta.access === 'full';
    updateAccessBar();

    const root = $('reportRoot');
    root.textContent = '';
    const d = t();

    $('windowMeta').textContent = `${d.windowFrom} ${fmtIso(data.meta.from)} → ${fmtIso(data.meta.to)} · ${d.windowGen} ${fmtIso(data.meta.generatedAt)} · ${d.windowRetention}`;

    // Summary metrics
    const s = data.summary || {};
    const secSum = sectionHead('sec-summary', d.execTitle, `${data.meta.tlp || 'TLP:CLEAR'} · ${data.meta.windowHours} h`);
    const mg = h('div', 'metric-grid');
    mg.appendChild(metricCard(d.mProbes, num(s.probes)));
    mg.appendChild(metricCard(d.mSources, num(s.uniqueSources)));
    mg.appendChild(metricCard(d.mArtex, `${num(s.artexPct)} %`, `${num(s.artexProbes)} ${d.mOfProbes}`, 'sage'));
    mg.appendChild(metricCard(d.mHigh, num(s.highScoreSources), null, s.highScoreSources > 0 ? 'amber' : ''));
    mg.appendChild(metricCard(d.mCanary, num(s.canaryHits), null, s.canaryHits > 0 ? 'coral' : ''));
    mg.appendChild(metricCard(d.mCountries, num(s.uniqueCountries), (s.countriesList || []).join(', ') || '—'));
    mg.appendChild(metricCard(d.mSecrets, num(s.secretHits)));
    mg.appendChild(metricCard(d.mMaze, num(s.mazeEvents)));
    mg.appendChild(metricCard(d.mTarpit, num(s.tarpitMinutes)));
    secSum.appendChild(mg);

    const ins = h('div', 'insight-card');
    const ul = h('ul');
    for (const line of data.insights || []) ul.appendChild(h('li', '', line));
    ins.appendChild(ul);
    secSum.appendChild(ins);
    root.appendChild(secSum);

    // Traps and user agents
    const secTraps = sectionHead('sec-traps', d.secTraps);
    const trapRows = (data.traps || []).map((tr) => {
      const cellWrap = h('span', 'share-wrap');
      const track = h('span', 'share-track');
      const fill = h('span', 'share-fill');
      fill.style.width = `${Math.min(100, Math.max(0, Number(tr.share) || 0))}%`;
      track.appendChild(fill);
      cellWrap.appendChild(track);
      cellWrap.appendChild(h('span', '', `${num(tr.share)} %`));
      return [tr.label, codeNode(tr.trapId), num(tr.count), cellWrap];
    });
    secTraps.appendChild(makeTable([d.trapsLabel, d.trapId, d.hits, d.share], trapRows, 'rp-narrow'));

    const uaRows = (data.userAgents || []).map((u) => [codeNode(u.uaShort), u.family, num(u.count), num(u.sources)]);
    const uaGap = h('div'); uaGap.style.height = '12px'; secTraps.appendChild(uaGap);
    secTraps.appendChild(makeTable([d.uaTag, d.family, d.captures, d.sourcesCol], uaRows, 'rp-narrow'));
    root.appendChild(secTraps);

    // Actors
    const secAct = sectionHead('sec-actors', d.secActors, state.unlocked ? '' : d.lockedHiddenDetail);
    const actRows = (data.actors || []).map((a) => {
      const idCell = h('span', 't-muted', a.sourceId);
      if (!state.unlocked) idCell.textContent = a.sourceId;
      const uasSpan = h('span', '', `${num(a.uaCount)} UAs`);
      if (Array.isArray(a.uas) && a.uas.length) uasSpan.title = a.uas.join(', ');
      return [
        idCell, a.ipMasked || '—', a.country || '—', num(a.probes), `${a.maxScore} / ${num(a.avgScore)}`,
        uasSpan, flagsNode(a.flags), num(a.canaryHits || 0), fmtIso(a.lastSeen),
      ];
    });
    secAct.appendChild(makeTable(
      [state.unlocked ? d.sourceIdCol : d.actorId, d.ipMaskedCol, d.country, d.probesCol, d.scoreCol, d.uasCol, d.flagsCol, d.canaryCol, d.lastSeenCol],
      actRows, 'rp-wide',
    ));
    root.appendChild(secAct);

    // Canary & Docker incidents (2-col on desktop)
    const secInc = sectionHead('sec-incidents', d.secIncidents, state.unlocked ? '' : d.pubDetailNote);
    const grid = h('div', 'rp-2col');

    const detailNode = (txt) => {
      if (!txt) return '—';
      const n = codeNode(txt);
      n.title = String(txt);
      return n;
    };

    const cCard = h('div', 'rp-inc-block');
    cCard.appendChild(h('h3', 'rp-inc-title', d.canaryCard));
    const cRows = (data.canaryIncidents || []).map((c) => {
      const row = [fmtIso(c.time), c.callbackIpMasked || '—', codeNode(c.path), c.uaShort || '—'];
      if (state.unlocked) row.push(detailNode(c.detail));
      return row;
    });
    const cHeaders = [d.timeCol, d.callbackIp, d.routeCol, d.uaCol];
    if (state.unlocked) cHeaders.push(d.detailCol);
    cCard.appendChild(makeTable(cHeaders, cRows, 'rp-wide'));
    grid.appendChild(cCard);

    const dCard = h('div', 'rp-inc-block');
    dCard.appendChild(h('h3', 'rp-inc-title', d.dockerCard));
    const dRows = (data.dockerActivity || []).map((ev) => {
      const row = [fmtIso(ev.time), ev.method, codeNode(ev.path), String(ev.score)];
      if (state.unlocked) row.push(detailNode(ev.detail));
      return row;
    });
    const dHeaders = [d.timeCol, d.methodCol, d.routeCol, d.scoreOnly];
    if (state.unlocked) dHeaders.push(d.detailCol);
    dCard.appendChild(makeTable(dHeaders, dRows, 'rp-wide'));
    grid.appendChild(dCard);

    secInc.appendChild(grid);
    root.appendChild(secInc);

    // MITRE
    const secMit = sectionHead('sec-mitre', d.secMitre);
    const mGrid = h('div', 'mitre-grid');
    for (const m of data.mitre || []) {
      const card = h('div', 'mitre-card');
      const top = h('div', 'mitre-top');
      const link = h('a', 'mitre-id', m.id);
      link.href = `https://attack.mitre.org/techniques/${String(m.id).replace('.', '/')}/`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      top.appendChild(link);
      top.appendChild(h('span', 'mitre-tactic', m.tactic));
      card.appendChild(top);
      card.appendChild(h('div', 'mitre-name', m.name));
      card.appendChild(h('div', 'mitre-ev', `${num(m.evidenceCount)} ${d.evidences}`));
      mGrid.appendChild(card);
    }
    if (!(data.mitre || []).length) mGrid.appendChild(h('p', 'empty-note', d.noRows));
    secMit.appendChild(mGrid);
    root.appendChild(secMit);

    // Timeline
    const secTl = sectionHead('sec-timeline', d.secTimeline, `${num((data.timeline || []).length)} ${d.activeDays}`);
    const tlRows = (data.timeline || []).map((day) => {
      const track = h('span', 'share-track');
      track.style.width = '120px';
      const fill = h('span', 'share-fill');
      const maxP = Math.max(1, ...data.timeline.map((x) => x.probes));
      fill.style.width = `${Math.round((day.probes / maxP) * 100)}%`;
      track.appendChild(fill);
      const wrap = h('span', 'share-wrap');
      wrap.appendChild(track);
      wrap.appendChild(h('span', '', num(day.probes)));
      return [day.date, wrap, num(day.artex), num(day.canary)];
    });
    secTl.appendChild(makeTable([d.dateCol, d.probesCol, d.artexCol, d.canaryCol], tlRows, 'rp-narrow'));
    root.appendChild(secTl);

    // IOCs
    const secIoc = sectionHead('sec-iocs', d.secIocs);
    const iocCard = h('div', 'tbl-card');
    const iocs = data.iocs || {};
    iocCard.appendChild(iocGroup(d.iocUa, iocs.userAgentTags || []));
    iocCard.appendChild(iocGroup(d.iocPaths, iocs.paths || []));
    iocCard.appendChild(iocGroup(d.iocRanges, iocs.maskedIpRangesDefanged || []));
    secIoc.appendChild(iocCard);
    if (iocs.actionableWarning) secIoc.appendChild(h('div', 'warn-callout', iocs.actionableWarning));
    root.appendChild(secIoc);
  }

  function codeNode(text) {
    const s = h('span', 't-path');
    s.textContent = String(text ?? '—');
    return s;
  }

  function iocGroup(label, items) {
    const g = h('div', 'ioc-group');
    g.appendChild(h('div', 'ioc-label', label));
    const chips = h('div', 'ioc-chips');
    if (!items.length) chips.appendChild(h('span', 't-muted', t().noRows));
    for (const item of items) chips.appendChild(h('span', 'ioc-code', item));
    g.appendChild(chips);
    return g;
  }

  async function fetchReportData(unlocked) {
    const ep = unlocked ? '/api/cti-report' : '/api/public-report';
    const headers = { Accept: 'application/json' };
    if (unlocked) headers.Authorization = `Bearer ${state.token}`;
    return fetch(`${ep}?format=json&days=${state.days}&lang=${state.lang}`, { headers, cache: 'no-store' });
  }

  async function loadReport() {
    const seq = ++reqSeq;
    $('loadStatus').textContent = t().loading;
    $('loadStatus').style.color = '';
    try {
      if (state.token) {
        const r = await fetchReportData(true);
        if (seq !== reqSeq) return;
        if (r.status === 401 || r.status === 403) {
          if (state.unlocked) {
            $('loadStatus').textContent = state.lang === 'es' ? 'Sesión de token caducada o rechazada; volviendo a vista pública.' : 'Token session expired or rejected; returning to public view.';
          }
          state.token = '';
          state.unlocked = false;
          try { sessionStorage.removeItem('pizca.hp.token'); } catch { /* ignore */ }
        } else if (r.ok) {
          const data = await r.json();
          if (seq !== reqSeq) return;
          render(data);
          $('loadStatus').textContent = '';
          return;
        } else {
          throw new Error('private http ' + r.status);
        }
      }
      const r = await fetchReportData(false);
      if (seq !== reqSeq) return;
      if (!r.ok) throw new Error('public http ' + r.status);
      const data = await r.json();
      if (seq !== reqSeq) return;
      state.token = '';
      render(data);
      $('loadStatus').textContent = '';
    } catch {
      if (seq !== reqSeq) return;
      $('loadStatus').textContent = t().errLoad;
    }
  }

  async function downloadFormat(format) {
    const ep = state.unlocked ? '/api/cti-report' : '/api/public-report';
    const headers = {};
    if (state.unlocked) headers.Authorization = `Bearer ${state.token}`;
    try {
      const r = await fetch(`${ep}?format=${format}&days=${state.days}&lang=${state.lang}&download=1`, { headers });
      if (!r.ok) throw new Error('http ' + r.status);
      const blob = await r.blob();
      const day = (state.data && state.data.meta.generatedAt || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
      const name = state.unlocked ? `cti-${day}.${format}` : `cti-public-${day}.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      $('loadStatus').textContent = t().errLoad;
    }
  }

  // Events
  $('rangeGroup').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-days]');
    if (!btn) return;
    const nextDays = Number(btn.getAttribute('data-days'));
    if (!validDays.includes(nextDays) || nextDays === state.days) return;
    state.days = nextDays;
    applyChromeI18n();
    loadReport();
  });

  $('langToggle').addEventListener('click', () => {
    state.lang = state.lang === 'es' ? 'en' : 'es';
    try { localStorage.setItem('pizca.lang', state.lang); } catch { /* ignore */ }
    const u = new URL(location.href);
    u.searchParams.set('lang', state.lang);
    history.replaceState(null, '', u.pathname + u.search);
    applyChromeI18n();
    loadReport();
  });

  $('refreshBtn').addEventListener('click', () => loadReport());
  $('dlMdBtn').addEventListener('click', () => downloadFormat('md'));
  $('dlJsonBtn').addEventListener('click', () => downloadFormat('json'));

  $('openUnlockBtn').addEventListener('click', () => {
    $('unlockPanel').hidden = !$('unlockPanel').hidden;
    if (!$('unlockPanel').hidden) $('tokenInput').focus();
  });

  $('lockBtn').addEventListener('click', () => {
    state.token = '';
    state.unlocked = false;
    try { sessionStorage.removeItem('pizca.hp.token'); } catch { /* ignore */ }
    updateAccessBar();
    loadReport();
  });

  $('tokenForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = $('tokenInput').value.trim();
    const errEl = $('unlockError');
    errEl.hidden = true;
    if (!token) { errEl.textContent = state.lang === 'es' ? 'Introduce un token.' : 'Enter a token.'; errEl.hidden = false; return; }
    const btn = $('unlockSubmit');
    btn.disabled = true;
    try {
      const prev = state.token;
      state.token = token;
      const r = await fetchReportData(true);
      if (r.ok) {
        const data = await r.json();
        try { sessionStorage.setItem('pizca.hp.token', token); } catch { /* ignore */ }
        $('tokenInput').value = '';
        render(data);
        $('loadStatus').textContent = '';
        return;
      }
      state.token = prev || '';
      errEl.textContent = r.status === 401 ? t().errToken : r.status === 503 ? t().errServerToken : `${t().errTokenHttp}${r.status}${t().errTokenEnd}`;
      errEl.hidden = false;
    } catch {
      errEl.textContent = t().errLoad;
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  applyChromeI18n();
  loadReport();
})();
