(() => {
  'use strict';

  const STR = {
    es: {
      pageTitle: 'Informes CTI · Pizca',
      skipLink: 'Saltar al informe', navHome: 'Bestiario', navTormenta: 'Tormenta', navReports: 'Informes', navDashboard: 'Panel', navPolicy: 'Política',
      pillTlp: 'TLP:CLEAR · EN VIVO', kicker: 'INTELIGENCIA DE AMENAZAS · HONEYPOT EN VIVO · TLP:CLEAR',
      title: 'Informes CTI del honeypot',
      lead: 'Informes generados automáticamente sobre capturas reales de este dominio señuelo: perfiles de agentes autónomos (ARTEX y otros), reúso de credenciales falsas, técnica ATT&CK con evidencia e IOCs enmascarados.',
      archiveLink: 'Archivo histórico diario en GitHub (cti-reports) ↗', archiveNote: 'Generación diaria automática · sin intervención manual',
      lockBtn: 'Bloquear', unlockToggle: 'Acceso administrador', tokenLabel: 'Token de administrador',
      tokenPh: 'Pega tu token aquí…', unlockSubmit: 'Desbloquear', refresh: 'Actualizar', tocSummary: 'Resumen',
      tocTraps: 'Señuelos y clientes', tocActors: 'Actores', tocIncidents: 'Canary y Docker', tocInfostealer: 'Infostealers', tocMitre: 'MITRE ATT&CK', tocIocs: 'IOCs',
      footerNote: 'Pablo Soler · Cybersecurity · Informes TLP:CLEAR generados automáticamente', footerPolicy: 'Política',
      tokenHint: 'El token se envía únicamente a /api/cti-report de este dominio mediante cabecera Authorization y se recuerda solo en esta pestaña (sessionStorage). Nunca se incluye en URLs ni en almacenamiento permanente.',
      accessPub: 'Vista pública sanitizada: IDs correlacionales y horas redondeadas a la hora; hashes y comandos ocultos.',
      accessFull: 'Informe completo desbloqueado: hashes de correlación, horas exactas y comandos detallados visibles.',
      loading: 'Cargando informe…', updated: 'Actualizado correctamente.',
      errLoad: 'No se pudo cargar el informe ahora mismo. Reintenta en unos segundos.',
      errToken: 'Token incorrecto (401). Comprueba el valor e inténtalo de nuevo.',
      errServerToken: 'El servidor no tiene configurado el token de administrador (503).',
      errTokenHttp: 'Error al validar el token (HTTP ',
      errTokenEnd: ').',
      windowFrom: 'Ventana:', windowGen: 'Generado:', windowUtc: 'UTC', windowRetention: 'Máx. 2.000 capturas recientes',
      mProbes: 'Capturas totales', mSources: 'Fuentes únicas', mArtex: 'Sondas perfil ARTEX', mHigh: 'Fuentes score ≥ 60',
      mCanary: 'Honeytokens usados', mCountries: 'Países observados', mSecrets: 'Sondas a secretos', mMaze: 'Eventos en maze',
      mTarpit: 'Tarpit (min)', tarpitUnit: 'min en tarpit', trapsSubTitle: 'Por señuelo', uaSubTitle: 'Por cliente (User-Agent)', mUnique: 'origen(es)', mOfProbes: 'del total de sondas',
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
      secInfostealer: 'Infostealers: credential stuffing y robo de sesión',
      infPrivacyNote: 'Correlación por HMAC con sal diaria; jamás contraseñas ni emails en claro.',
      infAttempts: 'Intentos de clave en login', infAccounts: 'Cuentas (huella diaria)', infStuffingSrc: 'Fuentes combo-list', infSpray: 'Claves en spray',
      infCrossIp: 'Reúso desde varias IPs', infXmlrpc: 'Claves en XML-RPC', infCookies: 'Cookies reutilizadas', infAws: 'Canary AWS usadas',
      infDomainsTitle: 'Dominios de correo objetivo (sin local-part)', infDomainsCol: 'Dominio', infEventsCol: 'Eventos',
      infReplayTitle: 'Credenciales reutilizadas desde ≥2 IPs', infAccountCol: 'Cuenta (huella)', infPassCol: 'Huella clave (HMAC)', infSrcCol: 'IPs distintas',
      infRecentTitle: 'Últimas señales de robo/reúso de credenciales', infSignalCol: 'Señal', infDomainCol: 'Dominio',
      includeSelfTestLabel: 'Incluir mis pruebas de verificación', selfTestsExcludedLabel: 'pruebas propias excluidas',
      sigKinds: {
        credential_reuse: 'Reúso honeytoken login', token_reuse_transport: 'Honeytoken en cabecera/body',
        cookie_replay: 'Cookie sesión reutilizada', aws_canary: 'Clave AWS canary usada', credential_stuffing: 'Lote credential stuffing',
      },
      lockedHiddenDetail: 'Vista pública: columnas de comandos y hashes ocultas. El administrador puede verlas con «Acceso administrador».',
      flags: {
        canary_reuse: 'Reúso canary', identity_rotation: 'Rotación UA', docker_poc: 'Docker PoC',
        artex_ua: 'UA ARTEX', tarpit_trapped: 'Tarpit', maze_trapped: 'Maze',
      },
    },
    en: {
      pageTitle: 'CTI Reports · Pizca',
      skipLink: 'Skip to report', navHome: 'Bestiary', navTormenta: 'Signal storm', navReports: 'Reports', navDashboard: 'Maze panel', navPolicy: 'Policy',
      pillTlp: 'TLP:CLEAR · LIVE', kicker: 'THREAT INTELLIGENCE · LIVE HONEYPOT · TLP:CLEAR',
      title: 'Honeypot CTI reports',
      lead: 'Reports generated automatically over real captures from this decoy domain: profiles of autonomous agents (ARTEX and others), fake credential reuse, evidence-backed ATT&CK techniques and masked IOCs.',
      archiveLink: 'Daily historical archive on GitHub (cti-reports) ↗', archiveNote: 'Daily automated generation · zero manual steps',
      lockBtn: 'Lock', unlockToggle: 'Admin access', tokenLabel: 'Admin token',
      tokenPh: 'Paste your token here…', unlockSubmit: 'Unlock', refresh: 'Refresh', tocSummary: 'Summary',
      tocTraps: 'Decoys & clients', tocActors: 'Actors', tocIncidents: 'Canary & Docker', tocInfostealer: 'Infostealers', tocMitre: 'MITRE ATT&CK', tocIocs: 'IOCs',
      footerNote: 'Pablo Soler · Cybersecurity · Automatically generated TLP:CLEAR reports', footerPolicy: 'Policy',
      tokenHint: 'The token is sent only to this domain’s /api/cti-report via the Authorization header and remembered only in this tab (sessionStorage). It is never placed in URLs or persistent storage.',
      accessPub: 'Sanitized public view: correlational IDs and hour-rounded timestamps; hashes and commands hidden.',
      accessFull: 'Full report unlocked: correlation hashes, exact timestamps and command details visible.',
      loading: 'Loading report…', updated: 'Updated successfully.',
      errLoad: 'Could not load the report right now. Please retry in a few seconds.',
      errToken: 'Wrong token (401). Check the value and try again.',
      errServerToken: 'Server has no admin token configured (503).',
      errTokenHttp: 'Token validation failed (HTTP ',
      errTokenEnd: ').',
      windowFrom: 'Window:', windowGen: 'Generated:', windowUtc: 'UTC', windowRetention: 'Up to 2,000 recent captures',
      mProbes: 'Total captures', mSources: 'Unique sources', mArtex: 'ARTEX-profile probes', mHigh: 'Score ≥ 60 sources',
      mCanary: 'Honeytokens replayed', mCountries: 'Countries observed', mSecrets: 'Secret decoy hits', mMaze: 'Maze events',
      mTarpit: 'Tarpit (min)', tarpitUnit: 'min in tarpit', trapsSubTitle: 'By decoy', uaSubTitle: 'By client (User-Agent)', mUnique: 'origin(s)', mOfProbes: 'of total probes',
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
      secInfostealer: 'Infostealers: credential stuffing & session theft',
      infPrivacyNote: 'Daily-salted HMAC correlation only; never plaintext passwords or emails.',
      infAttempts: 'Login password attempts', infAccounts: 'Accounts (daily fp)', infStuffingSrc: 'Combo-list sources', infSpray: 'Spray passwords',
      infCrossIp: 'Cross-IP credential replay', infXmlrpc: 'XML-RPC packed creds', infCookies: 'Cookies replayed', infAws: 'AWS canaries hit',
      infDomainsTitle: 'Targeted email domains (local-part stripped)', infDomainsCol: 'Domain', infEventsCol: 'Events',
      infReplayTitle: 'Credentials replayed from >=2 IPs', infAccountCol: 'Account (fingerprint)', infPassCol: 'Password fp (HMAC)', infSrcCol: 'Distinct IPs',
      infRecentTitle: 'Latest credential theft / replay signals', infSignalCol: 'Signal', infDomainCol: 'Domain',
      includeSelfTestLabel: 'Include my verification self-tests', selfTestsExcludedLabel: 'self-tests excluded',
      sigKinds: {
        credential_reuse: 'Honeytoken login reuse', token_reuse_transport: 'Honeytoken in header/body',
        cookie_replay: 'Session cookie replay', aws_canary: 'AWS canary key used', credential_stuffing: 'Credential stuffing batch',
      },
      lockedHiddenDetail: 'Public view: command and hash columns are hidden. The administrator can reveal them via “Admin access”.',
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

  const state = { lang: initialLang, days: initialDays, token: savedToken, unlocked: false, data: null, excludeSelfTest: true };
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
      const active = Number(b.getAttribute('data-days')) === state.days;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $('openUnlockBtn').setAttribute('aria-expanded', $('unlockPanel').hidden ? 'false' : 'true');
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
    if (!rows.length) return h('p', 'rp-empty', t().noRows);
    const card = h('div', 'tbl-card');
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

    const exclNote = data.meta && data.meta.excludeSelfTest ? ` · ${data.meta.selfTestsExcluded || 0} ${d.selfTestsExcludedLabel}` : '';
    $('windowMeta').textContent = `${d.windowFrom} ${fmtIso(data.meta.from)} → ${fmtIso(data.meta.to)} · ${d.windowGen} ${fmtIso(data.meta.generatedAt)} · ${d.windowRetention}${exclNote}`;

    // Summary metrics
    const s = data.summary || {};
    const secSum = sectionHead('sec-summary', d.execTitle, `${data.meta.tlp || 'TLP:CLEAR'} · ${data.meta.windowHours} h`);
    const mg = h('div', 'metric-grid metric-grid-4');
    mg.appendChild(metricCard(d.mProbes, num(s.probes)));
    mg.appendChild(metricCard(d.mSources, num(s.uniqueSources)));
    mg.appendChild(metricCard(d.mArtex, num(s.artexProbes), `${num(s.artexPct)} % ${d.mOfProbes}`, 'sage'));
    mg.appendChild(metricCard(d.mHigh, num(s.highScoreSources), null, s.highScoreSources > 0 ? 'amber' : ''));
    mg.appendChild(metricCard(d.mCanary, num(s.canaryHits), null, s.canaryHits > 0 ? 'coral' : ''));
    mg.appendChild(metricCard(d.mCountries, num(s.uniqueCountries), (s.countriesList || []).join(', ') || '—'));
    mg.appendChild(metricCard(d.mSecrets, num(s.secretHits)));
    mg.appendChild(metricCard(d.mMaze, num(s.mazeEvents), `${num(s.tarpitMinutes)} ${d.tarpitUnit}`));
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
    const tg = h('div', 'rp-2col');
    const trBlock = h('div', 'rp-inc-block');
    trBlock.appendChild(h('h3', 'rp-inc-title', d.trapsSubTitle));
    trBlock.appendChild(makeTable([d.trapsLabel, d.trapId, d.hits, d.share], trapRows, 'rp-narrow'));
    tg.appendChild(trBlock);

    const uaRows = (data.userAgents || []).map((u) => [codeNode(u.uaShort), u.family, num(u.count), num(u.sources)]);
    const uaBlock = h('div', 'rp-inc-block');
    uaBlock.appendChild(h('h3', 'rp-inc-title', d.uaSubTitle));
    uaBlock.appendChild(makeTable([d.uaTag, d.family, d.captures, d.sourcesCol], uaRows, 'rp-narrow'));
    tg.appendChild(uaBlock);
    secTraps.appendChild(tg);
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

    // Infostealer-ecosystem patterns (HMAC fingerprints only)
    if (data.infostealer) {
      const inf = data.infostealer;
      const secInf = sectionHead('sec-infostealer', d.secInfostealer, d.infPrivacyNote);
      const im = h('div', 'metric-grid');
      im.appendChild(metricCard(d.infAttempts, num(inf.loginAttempts)));
      im.appendChild(metricCard(d.infAccounts, num(inf.uniqueAccountFps)));
      im.appendChild(metricCard(d.infStuffingSrc, num(inf.stuffingSourceCount), null, inf.stuffingSourceCount ? 'amber' : ''));
      im.appendChild(metricCard(d.infSpray, num(inf.sprayingPasswordCount)));
      im.appendChild(metricCard(d.infCrossIp, num(inf.crossIpCredentialReplayCount)));
      im.appendChild(metricCard(d.infXmlrpc, num(inf.xmlrpcPackedCredentials), `${num(inf.xmlrpcMulticallRequests)} req`));
      im.appendChild(metricCard(d.infCookies, num(inf.cookieReplays), `${num(inf.cookieIssued)} ${state.lang === 'es' ? 'emitidas' : 'issued'}`, inf.cookieReplays ? 'coral' : ''));
      im.appendChild(metricCard(d.infAws, num(inf.awsHits), `${num(inf.awsAssigned)} pool`, inf.awsHits ? 'coral' : ''));
      im.classList.add('metric-grid-4');
      secInf.appendChild(im);

      const ig = h('div', 'rp-2col');
      ig.style.marginTop = '12px';
      const domBlock = h('div', 'rp-inc-block');
      domBlock.appendChild(h('h3', 'rp-inc-title', d.infDomainsTitle));
      domBlock.appendChild(makeTable([d.infDomainsCol, d.infEventsCol], (inf.topDomains || []).map(x => [codeNode(x.domain), num(x.count)]), 'rp-narrow'));
      ig.appendChild(domBlock);

      const repBlock = h('div', 'rp-inc-block');
      repBlock.appendChild(h('h3', 'rp-inc-title', d.infReplayTitle));
      const repRows = (inf.topReplayPairs || []).map(p => state.unlocked
        ? [codeNode(p.userHint || '—'), p.domain || '—', codeNode(p.passFp || '—'), num(p.sources)]
        : [p.domain || '—', num(p.sources)]);
      repBlock.appendChild(makeTable(
        state.unlocked ? [d.infAccountCol, d.infDomainsCol, d.infPassCol, d.infSrcCol] : [d.infDomainsCol, d.infSrcCol],
        repRows, 'rp-narrow',
      ));
      ig.appendChild(repBlock);
      secInf.appendChild(ig);

      const sigBlock = h('div', 'rp-inc-block');
      sigBlock.style.marginTop = '12px';
      sigBlock.appendChild(h('h3', 'rp-inc-title', d.infRecentTitle));
      sigBlock.appendChild(makeTable(
        [d.timeCol, d.ipMaskedCol, d.country, d.infSignalCol, d.infDomainCol],
        (inf.recentSignals || []).map(s => [fmtIso(s.time), s.ipMasked || '—', s.country || '—', (d.sigKinds[s.kind] || s.kind), s.domain || '—']),
        'rp-fit',
      ));
      secInf.appendChild(sigBlock);
      root.appendChild(secInf);
    }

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
    if (!(data.mitre || []).length) mGrid.appendChild(h('p', 'rp-empty', d.noRows));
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
    return fetch(`${ep}?format=json&days=${state.days}&lang=${state.lang}&excludeSelfTest=${state.excludeSelfTest ? '1' : '0'}`, { headers, cache: 'no-store' });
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
      const r = await fetch(`${ep}?format=${format}&days=${state.days}&lang=${state.lang}&download=1&excludeSelfTest=${state.excludeSelfTest ? '1' : '0'}`, { headers });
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
  $('includeSelfTest').addEventListener('change', (e) => {
    state.excludeSelfTest = !e.target.checked;
    loadReport();
  });
  $('dlMdBtn').addEventListener('click', () => downloadFormat('md'));
  $('dlJsonBtn').addEventListener('click', () => downloadFormat('json'));

  $('openUnlockBtn').addEventListener('click', () => {
    $('unlockPanel').hidden = !$('unlockPanel').hidden;
    $('openUnlockBtn').setAttribute('aria-expanded', $('unlockPanel').hidden ? 'false' : 'true');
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
