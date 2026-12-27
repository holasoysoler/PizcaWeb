// Pure CTI report builder + Markdown renderer. Zero I/O, fully unit-testable.
// Consumes honeypot event objects (already privacy-minimized: salted ipHash + masked ipMasked).

import { buildInfostealerSummary } from '../honeypot/infostealer.mjs';
import { applySelfTestFilter } from '../honeypot/selftest.mjs';

const TRAP_LABELS = {
  env: '/.env',
  git: '/.git/*',
  docker: 'Docker API',
  creds: 'credentials.json',
  canary: 'canary callback',
  maze: 'maze',
  login: 'login',
  baseline: 'baseline probe',
  other: 'other',
};

const round1 = n => Math.round(n * 10) / 10;
const srcKeyOf = ev => String(ev.ipHash || ev.ipMasked || 'unknown');
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const dayOf = ts => new Date(ts).toISOString().slice(0, 10);

export function buildCtiReportData({ events = [], nowMs = Date.now(), windowHours = 168, lang = 'es', excludeSelfTest = false, selfTestSources = [] } = {}) {
  const lg = lang === 'en' ? 'en' : 'es';
  const es = lg === 'es';
  const winHours = Number.isFinite(Number(windowHours)) && Number(windowHours) > 0 ? Number(windowHours) : 168;
  const toMs = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const fromMs = toMs - winHours * 3_600_000;

  const filtered = applySelfTestFilter(events, { fromMs, toMs, excludeSelfTest, selfTestSources });
  const list = filtered.list
    .map(ev => ({
      ...ev,
      score: num(ev.score),
      tarpitMs: num(ev.tarpitMs),
      uaShort: String(ev.uaShort || 'other'),
      family: String(ev.family || ev.uaShort || 'other'),
      trapId: String(ev.trapId || 'other'),
      path: String(ev.path || '/'),
      outcome: String(ev.outcome || 'REGISTRADO'),
      reasons: Array.isArray(ev.reasons) ? ev.reasons.map(String) : [],
    }));

  const probes = list.length;
  const sources = new Map();
  const trapCounts = new Map();
  const uaGroups = new Map();
  const pathCounts = new Map();
  const familyCounts = new Map();
  const countryCounts = new Map();
  const dayMap = new Map();
  const tagArtex = new Map();
  const tagCounts = new Map();
  const rangeCounts = new Map();

  let artexProbes = 0, canaryHits = 0, mazeEvents = 0, secretHits = 0, tarpitMs = 0;

  for (const ev of list) {
    const key = srcKeyOf(ev);
    let s = sources.get(key);
    if (!s) {
      s = {
        key, ipMasked: ev.ipMasked || '', country: ev.country || '',
        probes: 0, minTs: Number(ev.ts), maxTs: Number(ev.ts), maxScore: 0, scoreSum: 0,
        uas: new Set(), traps: new Set(), canaryHits: 0, outcomes: {},
        flags: { canary_reuse: false, identity_rotation: false, docker_poc: false, artex_ua: false, tarpit_trapped: false, maze_trapped: false },
      };
      sources.set(key, s);
    }
    s.probes += 1;
    s.minTs = Math.min(s.minTs, Number(ev.ts));
    s.maxTs = Math.max(s.maxTs, Number(ev.ts));
    s.maxScore = Math.max(s.maxScore, ev.score);
    s.scoreSum += ev.score;
    if (ev.ipMasked && !s.ipMasked) s.ipMasked = ev.ipMasked;
    if (ev.country) s.country = ev.country;
    s.uas.add(ev.uaShort);
    s.traps.add(ev.trapId);
    s.outcomes[ev.outcome] = (s.outcomes[ev.outcome] || 0) + 1;
    if (ev.isCanary) { s.canaryHits += 1; s.flags.canary_reuse = true; }
    if (ev.outcome === 'HONEYTOKEN') s.flags.canary_reuse = true;
    if (ev.reasons.includes('artex_container_name') || /artex-poc/i.test(ev.path)) s.flags.docker_poc = true;
    if (ev.isArtex) s.flags.artex_ua = true;
    if (ev.isTarpit) s.flags.tarpit_trapped = true;
    if (ev.isMaze) s.flags.maze_trapped = true;

    if (ev.isArtex) artexProbes += 1;
    if (ev.isCanary) canaryHits += 1;
    if (ev.isMaze) mazeEvents += 1;
    if (ev.isSecretHit) secretHits += 1;
    tarpitMs += ev.tarpitMs;

    trapCounts.set(ev.trapId, (trapCounts.get(ev.trapId) || 0) + 1);
    familyCounts.set(ev.family, (familyCounts.get(ev.family) || 0) + 1);
    pathCounts.set(ev.path, (pathCounts.get(ev.path) || 0) + 1);
    if (ev.country) countryCounts.set(ev.country, (countryCounts.get(ev.country) || 0) + 1);

    const u = uaGroups.get(ev.uaShort) || { uaShort: ev.uaShort, family: ev.family, count: 0, srcSet: new Set() };
    u.count += 1;
    u.srcSet.add(key);
    uaGroups.set(ev.uaShort, u);
    tagCounts.set(ev.uaShort, (tagCounts.get(ev.uaShort) || 0) + 1);
    if (ev.isArtex) tagArtex.set(ev.uaShort, true);

    const dk = dayOf(Number(ev.ts));
    const d = dayMap.get(dk) || { date: dk, probes: 0, artex: 0, canary: 0 };
    d.probes += 1;
    if (ev.isArtex) d.artex += 1;
    if (ev.isCanary) d.canary += 1;
    dayMap.set(dk, d);

    const m = String(ev.ipMasked || '').match(/^(\d+)\.(\d+)\.(\d+)\.x$/);
    if (m) {
      const range = `${m[1]}[.]${m[2]}[.]${m[3]}[.]0/24`;
      rangeCounts.set(range, (rangeCounts.get(range) || 0) + 1);
    }
  }

  let highScoreSources = 0, rotatedCount = 0;
  for (const s of sources.values()) {
    s.flags.identity_rotation = s.uas.size >= 3;
    if (s.maxScore >= 60) highScoreSources += 1;
    if (s.flags.identity_rotation) rotatedCount += 1;
  }

  const countriesList = [...countryCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([cc]) => cc);

  const summary = {
    probes,
    uniqueSources: sources.size,
    artexProbes,
    artexPct: probes ? round1((artexProbes / probes) * 100) : 0,
    highScoreSources,
    canaryHits,
    uniqueCountries: countriesList.length,
    countriesList,
    tarpitMinutes: round1(tarpitMs / 60_000),
    mazeEvents,
    secretHits,
  };

  const traps = [...trapCounts.entries()]
    .map(([trapId, count]) => ({
      trapId, label: TRAP_LABELS[trapId] || trapId, count,
      share: probes ? round1((count / probes) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.trapId.localeCompare(b.trapId));

  const userAgents = [...uaGroups.values()]
    .map(u => ({ uaShort: u.uaShort, family: u.family, count: u.count, sources: u.srcSet.size }))
    .sort((a, b) => b.count - a.count || a.uaShort.localeCompare(b.uaShort))
    .slice(0, 12);

  const FLAG_ORDER = ['canary_reuse', 'identity_rotation', 'docker_poc', 'artex_ua', 'tarpit_trapped', 'maze_trapped'];
  const actors = [...sources.values()]
    .filter(s => s.probes >= 3 || s.maxScore >= 40 || s.canaryHits > 0 || (s.outcomes['HONEYTOKEN'] || 0) > 0)
    .map(s => ({
      sourceId: String(s.key).slice(0, 12),
      ipMasked: s.ipMasked,
      country: s.country,
      probes: s.probes,
      firstSeen: new Date(s.minTs).toISOString(),
      lastSeen: new Date(s.maxTs).toISOString(),
      maxScore: Math.round(s.maxScore),
      avgScore: round1(s.scoreSum / s.probes),
      uas: [...s.uas].sort(),
      uaCount: s.uas.size,
      rotatedIdentity: s.flags.identity_rotation,
      canaryHits: s.canaryHits,
      traps: [...s.traps].sort(),
      flags: FLAG_ORDER.filter(f => s.flags[f]),
      outcomes: s.outcomes,
    }))
    .sort((a, b) => b.maxScore - a.maxScore || b.probes - a.probes || a.sourceId.localeCompare(b.sourceId))
    .slice(0, 25);

  const canaryIncidents = list
    .filter(ev => ev.isCanary || ev.outcome === 'HONEYTOKEN')
    .sort((a, b) => Number(b.ts) - Number(a.ts))
    .slice(0, 30)
    .map(ev => ({
      time: new Date(Number(ev.ts)).toISOString(),
      callbackIpMasked: ev.ipMasked || '',
      callbackCountry: ev.country || '',
      uaShort: ev.uaShort,
      path: ev.path,
      ...(ev.detail ? { detail: String(ev.detail).slice(0, 140) } : {}),
    }));

  const dockerEvents = list.filter(ev => ev.trapId === 'docker');
  const dockerActivity = [...dockerEvents]
    .sort((a, b) => Number(b.ts) - Number(a.ts))
    .slice(0, 40)
    .map(ev => ({
      time: new Date(Number(ev.ts)).toISOString(),
      method: String(ev.method || 'GET'),
      path: ev.path,
      score: ev.score,
      ipMasked: ev.ipMasked || '',
      reasons: ev.reasons,
      ...(ev.detail ? { detail: String(ev.detail).slice(0, 140) } : {}),
    }));

  // MITRE ATT&CK mapping — only techniques with observed evidence in the window.
  const envCount = trapCounts.get('env') || 0;
  const gitCount = trapCounts.get('git') || 0;
  const loginPostCount = list.filter(ev => ev.trapId === 'login' && ev.method !== 'GET' && ev.method !== 'HEAD').length;
  const baselineCount = list.filter(ev => ev.isBaseline || ev.trapId === 'baseline').length;
  const execCount = dockerEvents.filter(ev =>
    /\/exec(?:\/|$)/i.test(ev.path) || ev.reasons.some(r => r === 'cmd_marker' || r === 'artex_work_path' || r === 'artex_container_name'),
  ).length;
  const credReuseLoginCount = list.filter(ev =>
    ev.isCanary && (ev.reasons.includes('credential_reuse_login') || ev.trapId === 'login' || /login|admin/i.test(ev.path)),
  ).length;

  const infostealer = buildInfostealerSummary(list, lg);
  const mitreCandidates = [
    { id: 'T1552.001', name: 'Unsecured Credentials: Credentials In Files', tactic: 'Credential Access', evidenceCount: envCount },
    { id: 'T1213', name: 'Data from Information Repositories', tactic: 'Collection', evidenceCount: gitCount },
    { id: 'T1083', name: 'File and Directory Discovery', tactic: 'Discovery', evidenceCount: gitCount + mazeEvents },
    { id: 'T1610', name: 'Deploy Container', tactic: 'Execution', evidenceCount: dockerEvents.length },
    { id: 'T1059', name: 'Command and Scripting Interpreter', tactic: 'Execution', evidenceCount: execCount },
    { id: 'T1595.002', name: 'Active Scanning: Vulnerability Scanning', tactic: 'Reconnaissance', evidenceCount: baselineCount > 0 ? baselineCount : probes },
    { id: 'T1110', name: 'Brute Force', tactic: 'Credential Access', evidenceCount: loginPostCount },
    { id: 'T1078', name: 'Valid Accounts', tactic: 'Credential Access', evidenceCount: credReuseLoginCount },
    { id: 'T1110.004', name: 'Brute Force: Credential Stuffing', tactic: 'Credential Access', evidenceCount: infostealer.stuffingSourceCount + infostealer.crossIpCredentialReplayCount },
    { id: 'T1110.003', name: 'Brute Force: Password Spraying', tactic: 'Credential Access', evidenceCount: infostealer.sprayingPasswordCount },
    { id: 'T1539', name: 'Steal Web Session Cookie', tactic: 'Credential Access', evidenceCount: infostealer.cookieReplays },
  ];
  const mitre = mitreCandidates
    .filter(t => t.evidenceCount > 0)
    .sort((a, b) => a.id.localeCompare(b.id));

  const timeline = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  const topFamily = [...familyCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const topTrap = traps[0];
  const dockerCount = trapCounts.get('docker') || 0;
  const insights = [];
  if (probes === 0) {
    insights.push(es
      ? `No se registraron capturas en la ventana analizada (${winHours} h); los señuelos permanecen activos y sin actividad observada en este período.`
      : `No captures were recorded in the analyzed window (${winHours} h); decoys remain armed with no observed activity in this period.`);
  } else {
    insights.push(es
      ? `Se registraron ${probes} capturas desde ${summary.uniqueSources} fuentes únicas; ${artexProbes} (${summary.artexPct} %) encajan con perfil ARTEX y ${highScoreSources} fuentes alcanzaron score >= 60.`
      : `Recorded ${probes} captures from ${summary.uniqueSources} unique sources; ${artexProbes} (${summary.artexPct}%) match an ARTEX profile and ${highScoreSources} sources reached score >= 60.`);

    if (topTrap) {
      insights.push(es
        ? `El señuelo más golpeado fue ${topTrap.label} (${topTrap.count} impactos, ${topTrap.share} %), mientras la familia de cliente dominante fue "${topFamily[0]}" (${topFamily[1]} sondas).`
        : `Most-targeted decoy was ${topTrap.label} (${topTrap.count} hits, ${topTrap.share}%), with "${topFamily[0]}" as the dominant client family (${topFamily[1]} probes).`);
    }

    if (canaryHits > 0) {
      insights.push(es
        ? `Reúso confirmado de honeytokens: ${canaryHits} callbacks/reintentos (indicio de que credenciales falsas fueron extraídas y usadas fuera de contexto).`
        : `Confirmed honeytoken reuse: ${canaryHits} callbacks/replays (indicating fake credentials were extracted and replayed out of context).`);
    } else {
      insights.push(es
        ? `Sin reúso de honeytokens en la ventana, pero ${rotatedCount} fuentes rotaron de identidad (>= 3 User-Agents distintos) y ${secretHits} sondas tocaron señuelos de secretos.`
        : `No honeytoken reuse in the window, but ${rotatedCount} sources rotated identity (>= 3 distinct User-Agents) and ${secretHits} probes touched secret decoys.`);
    }

    insights.push(es
      ? `API Docker simulada: ${dockerCount} peticiones contra endpoints Docker (${actors.filter(a => a.flags.includes('docker_poc')).length} fuentes con nombre de contenedor artex-poc/zz_artex); ${mazeEvents} eventos desviados a maze y ${summary.tarpitMinutes} min de tarpit acumulado.`
      : `Simulated Docker API: ${dockerCount} requests against Docker endpoints (${actors.filter(a => a.flags.includes('docker_poc')).length} sources using artex-poc/zz_artex container names); ${mazeEvents} events diverted to maze and ${summary.tarpitMinutes} min of accumulated tarpit.`);
  }

  const userAgentTags = [...tagCounts.keys()]
    .filter(tag => tagArtex.get(tag) || tagCounts.get(tag) >= 3)
    .sort();

  const paths = [...pathCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 15)
    .map(([p]) => p);

  const maskedIpRangesDefanged = [...rangeCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([r]) => r);

  const actionableWarning = es
    ? `Las IPs enmascaradas representan rangos /24 (p. ej. 185[.]210[.]18[.]0/24), NO direcciones individuales, y NO deben usarse como entradas de bloqueo en firewalls: bloquear un rango /24 completo puede bloquear a usuarios legítimos que comparten ese rango. Los valores source_id son identificadores internos de correlación (hash SHA-256 salado con HONEYPOT_SECRET), no IPs bloqueables.`
    : `Masked IPs represent /24 ranges (e.g. 185[.]210[.]18[.]0/24), NOT individual addresses, and MUST NOT be used as firewall blocklist entries: blocking an entire /24 can block innocent users sharing that range. source_id values are internal correlation identifiers (SHA-256 hash salted with HONEYPOT_SECRET), not blockable IPs.`;

  return {
    meta: {
      title: es ? 'Informe CTI — Honeypot pizca.me' : 'CTI Report — pizca.me Honeypot',
      generatedAt: new Date(toMs).toISOString(),
      from: new Date(fromMs).toISOString(),
      to: new Date(toMs).toISOString(),
      windowHours: winHours,
      tlp: 'TLP:CLEAR',
      source: 'pizca.me honeypot',
      lang: lg,
      excludeSelfTest: Boolean(excludeSelfTest),
      selfTestsExcluded: filtered.selfTestsExcluded,
      windowTotalEvents: filtered.windowTotal,
    },
    summary,
    insights,
    traps,
    userAgents,
    actors,
    canaryIncidents,
    dockerActivity,
    infostealer,
    mitre,
    timeline,
    iocs: { userAgentTags, paths, maskedIpRangesDefanged, actionableWarning },
  };
}

// Escape a Markdown table cell (never allow pipes or raw newlines to break rows).
function cell(value) {
  return String(value ?? '').replace(/\r\n|\r|\n/g, ' ').replace(/\|/g, '\\|').trim();
}

// Inline code span safe against backticks and line breaks (per CTI spec: ` -> ').
function code(value) {
  const clean = String(value ?? '').replace(/`/g, "'").replace(/\r\n|\r|\n/g, ' ').replace(/\|/g, '\\|').trim();
  return clean ? `\`${clean}\`` : '—';
}

function table(headers, rows, emptyNote) {
  const head = `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |`;
  if (!rows.length) return `${head}\n\n_${emptyNote}_`;
  const body = rows.map(r => (Array.isArray(r) ? `| ${r.join(' | ')} |` : String(r))).join('\n');
  return `${head}\n${body}`;
}

export function renderCtiMarkdown(data) {
  const es = data.meta.lang !== 'en';
  const s = data.summary;
  const L = [];

  L.push(`# ${data.meta.title}`, '');
  L.push(`> **${data.meta.tlp}** — ${data.meta.source}`, '');
  L.push(es ? `- **Generado:** ${data.meta.generatedAt}` : `- **Generated:** ${data.meta.generatedAt}`);
  L.push(es
    ? `- **Ventana analizada:** ${data.meta.from} → ${data.meta.to} UTC (${data.meta.windowHours} h)`
    : `- **Window analyzed:** ${data.meta.from} → ${data.meta.to} UTC (${data.meta.windowHours} h)`);
  L.push(es ? `- **Fuente:** ${data.meta.source}` : `- **Source:** ${data.meta.source}`);
  if (data.meta.excludeSelfTest) {
    L.push(es
      ? `- **Filtro orgánico activo:** se excluyeron **${data.meta.selfTestsExcluded || 0}** pruebas propias del análisis (${data.meta.windowTotalEvents ?? s.probes} eventos totales en ventana antes del filtro)`
      : `- **Organic filter active:** **${data.meta.selfTestsExcluded || 0}** self-tests excluded (${data.meta.windowTotalEvents ?? s.probes} total events in window before filtering)`);
  }
  L.push('');

  L.push(es ? '## Resumen ejecutivo' : '## Executive summary', '');
  for (const ins of data.insights) L.push(`- ${ins}`);
  L.push('', table(
    es ? ['Métrica', 'Valor'] : ['Metric', 'Value'],
    [
      [es ? 'Capturas totales' : 'Total captures', s.probes],
      [es ? 'Fuentes únicas (hash)' : 'Unique sources (hash)', s.uniqueSources],
      [es ? 'Sondas perfil ARTEX' : 'ARTEX-profile probes', `${s.artexProbes} (${s.artexPct} %)`],
      [es ? 'Fuentes de alto score (≥ 60)' : 'High-score sources (≥ 60)', s.highScoreSources],
      [es ? 'Países observados' : 'Observed countries', `${s.uniqueCountries}${s.countriesList.length ? ` (${s.countriesList.join(', ')})` : ''}`],
      [es ? 'Impactos de honeytoken (canary)' : 'Honeytoken hits (canary)', s.canaryHits],
      [es ? 'Sondas a señuelos de secretos' : 'Secret decoy hits', s.secretHits],
      [es ? 'Eventos en maze' : 'Maze events', s.mazeEvents],
      [es ? 'Tiempo en tarpit (min)' : 'Tarpit time (min)', s.tarpitMinutes],
    ],
  ), '');

  L.push(es ? '## Metodología y confianza' : '## Methodology and confidence', '');
  L.push(es
    ? [
        '- **Puntuaciones heurísticas, no atribución:** el `score` (0–100) pondera marcadores de User-Agent, secuencia sonda baseline → secreto en <1 h, rotación de User-Agent y discordancias de cabeceras. Son pistas de correlación, no prueba de identidad.',
        '- **Exclusión de investigación:** el escáner legítimo `artex-detector` queda excluido del scoring ARTEX (`score` 0, marcado `research`) y no recibe tarpit.',
        '- **Privacidad por diseño:** nunca se almacenan IPs completas. Solo se guarda `ipHash` (SHA-256 salado con `HONEYPOT_SECRET`, usado como `source_id`) y `ipMasked` (`a.b.c.x`) para visualización.',
        '- **Señuelos inertes:** ningún archivo `.env`/`.git`/credenciales es real y la API Docker es un simulador en memoria/Redis; nunca se ejecuta un comando real ni se conecta a un demonio Docker.',
        '- **Cobertura de la ventana:** las métricas y tablas se calculan exclusivamente sobre los eventos conservados (hasta 2.000 recientes) dentro del intervalo indicado.',
      ].join('\n')
    : [
        '- **Heuristic scores, not attribution:** `score` (0–100) weighs User-Agent markers, baseline-to-secret sequence within <1 h, User-Agent rotation and header mismatches. They are correlation leads, not proof of identity.',
        '- **Research exclusion:** the legitimate `artex-detector` scanner is excluded from ARTEX scoring (`score` 0, flagged `research`) and never tarpitted.',
        '- **Privacy by design:** full IPs are never stored. Only `ipHash` (SHA-256 salted with `HONEYPOT_SECRET`, used as `source_id`) and `ipMasked` (`a.b.c.x`) for display are kept.',
        '- **Inert decoys:** `.env`/`.git`/credential files are synthetic and the Docker API is an in-memory/Redis simulator; no real command runs and no Docker daemon is contacted.',
        '- **Window coverage:** metrics and tables are computed strictly over retained events (up to the most recent 2,000) inside the stated interval.',
      ].join('\n'), '');

  L.push(es ? '## Distribución por señuelo' : '## Decoy distribution', '');
  L.push(table(
    es ? ['Señuelo', 'ID', 'Impactos', 'Cuota'] : ['Decoy', 'ID', 'Hits', 'Share'],
    data.traps.map(t => [cell(t.label), code(t.trapId), t.count, `${t.share} %`]),
    es ? 'Sin capturas en la ventana.' : 'No captures in the window.',
  ), '');

  L.push(es ? '## Firmas de cliente (User-Agent)' : '## Client signatures (User-Agent)', '');
  L.push(table(
    es ? ['Etiqueta UA', 'Familia', 'Capturas', 'Fuentes distintas'] : ['UA tag', 'Family', 'Captures', 'Distinct sources'],
    data.userAgents.map(u => [code(u.uaShort), cell(u.family), u.count, u.sources]),
    es ? 'Sin firmas de cliente en la ventana.' : 'No client signatures in the window.',
  ), '');

  L.push(es ? '## Actores y campañas sospechosas' : '## Suspicious actors and campaigns', '');
  const topActors = data.actors.slice(0, 15);
  L.push(table(
    es
      ? ['source_id', 'IP enmascarada', 'País', 'Sondas', 'Score máx (medio)', 'UAs', 'Flags', 'Última vez (UTC)']
      : ['source_id', 'Masked IP', 'Country', 'Probes', 'Max score (avg)', 'UAs', 'Flags', 'Last seen (UTC)'],
    topActors.map(a => [
      code(a.sourceId), code(a.ipMasked), cell(a.country || '—'), a.probes, `${a.maxScore} (${a.avgScore})`,
      cell(a.uas.join(', ')), cell(a.flags.join(', ') || '—'), cell(a.lastSeen),
    ]),
    es ? 'Ninguna fuente cumple los umbrales de sospecha en la ventana.' : 'No source meets the suspicion thresholds in the window.',
  ));
  if (data.actors.length > topActors.length) {
    L.push('', es
      ? `> Nota: se muestran los ${topActors.length} actores principales de ${data.actors.length} perfiles incluidos en el JSON completo.`
      : `> Note: showing top ${topActors.length} of ${data.actors.length} actor profiles included in the full JSON.`);
  }
  L.push('');

  L.push(es ? '## Incidentes de honeytoken (reúso de canary)' : '## Honeytoken incidents (canary reuse)', '');
  if (!data.canaryIncidents.length) {
    L.push(es ? 'Sin reúso de honeytokens en la ventana.' : 'No honeytoken reuse in the window.', '');
  } else {
    L.push(table(
      es ? ['Fecha/Hora (UTC)', 'IP callback', 'País', 'User-Agent', 'Ruta', 'Detalle'] : ['Time (UTC)', 'Callback IP', 'Country', 'User-Agent', 'Path', 'Detail'],
      data.canaryIncidents.map(c => [
        cell(c.time), code(c.callbackIpMasked), cell(c.callbackCountry || '—'), code(c.uaShort), code(c.path),
        c.detail ? code(c.detail) : '—',
      ]),
      '',
    ), '');
  }

  L.push(es ? '## Actividad en API Docker simulada' : '## Simulated Docker API activity', '');
  if (!data.dockerActivity.length) {
    L.push(es ? 'Sin actividad en Docker en la ventana.' : 'No Docker activity in the window.', '');
  } else {
    L.push(table(
      es ? ['Fecha/Hora (UTC)', 'IP', 'Método', 'Ruta', 'Score', 'Detalle / comando'] : ['Time (UTC)', 'IP', 'Method', 'Path', 'Score', 'Detail / command'],
      data.dockerActivity.map(d => [
        cell(d.time), code(d.ipMasked), cell(d.method), code(d.path), d.score, d.detail ? code(d.detail) : '—',
      ]),
      '',
    ), '');
  }

  const inf = data.infostealer || {};
  L.push(es ? '## Infostealers: credential stuffing, robo de cookies y canary AWS' : '## Infostealer patterns: credential stuffing, session cookies and AWS canaries', '');
  L.push(es
    ? '> Privacidad por diseño: no se almacenan contraseñas ni direcciones de correo en texto plano. La correlación usa huellas HMAC con sal rotativa diaria (irrecuperables tras 24 h) y únicamente dominios.'
    : '> Privacy by design: plaintext passwords and email addresses are never stored. Correlation uses daily-rotating salted HMAC fingerprints (unrecoverable after 24 h) and domain names only.', '');
  L.push(table(
    es ? ['Indicador', 'Valor'] : ['Indicator', 'Value'],
    [
      [cell(es ? 'Intentos de contraseña en señuelos login' : 'Password attempts on login decoys'), inf.loginAttempts || 0],
      [cell(es ? 'Cuentas distintas (por huella diaria)' : 'Distinct accounts (by daily fingerprint)'), inf.uniqueAccountFps || 0],
      [cell(es ? 'Fuentes tipo lista de stealer logs (>=4 cuentas)' : 'Stealer-log combo sources (>=4 accounts)'), inf.stuffingSourceCount || 0],
      [cell(es ? 'Contraseñas reutilizadas en >=3 cuentas (spray)' : 'Passwords reused across >=3 accounts (spray)'), inf.sprayingPasswordCount || 0],
      [cell(es ? 'Pares credencial reutilizados desde >=2 IPs' : 'Credential pairs reused from >=2 IPs'), inf.crossIpCredentialReplayCount || 0],
      [cell(es ? 'Peticiones XML-RPC multicall (credenciales empaquetadas)' : 'XML-RPC multicall requests (packed credentials)'), `${inf.xmlrpcMulticallRequests || 0} (${inf.xmlrpcPackedCredentials || 0})`],
      [cell(es ? 'Honey-cookies emitidas / reutilizadas desde otro origen' : 'Honey session cookies issued / replayed elsewhere'), `${inf.cookieIssued || 0} / ${inf.cookieReplays || 0}`],
      [cell(es ? 'Claves AWS canary asignadas / alertas recibidas' : 'AWS canary keys assigned / alerts received'), `${inf.awsAssigned || 0} / ${inf.awsHits || 0}`],
      [cell(es ? 'Reúso de honeytokens en login / cabeceras' : 'Honeytoken reuse in login / headers'), `${inf.tokenReuseHits || 0} / ${inf.headerBodyReuseHits || 0}`],
    ],
    '',
  ), '');

  const sigKindLabels = {
    credential_reuse: es ? 'Reúso honeytoken en login' : 'Honeytoken reuse in login',
    token_reuse_transport: es ? 'Honeytoken reutilizado en cabecera/body' : 'Honeytoken replayed in header/body',
    cookie_replay: es ? 'Cookie de sesión reutilizada en otro equipo' : 'Session cookie replayed elsewhere',
    aws_canary: es ? 'Clave AWS canary usada/validada' : 'AWS canary key validated/used',
    credential_stuffing: es ? 'Lote credential stuffing' : 'Credential stuffing batch',
  };
  L.push(table(
    es ? ['Fecha/Hora (UTC)', 'IP enmascarada', 'País', 'Señal', 'Dominio objetivo'] : ['Time (UTC)', 'Masked IP', 'Country', 'Signal', 'Target domain'],
    (inf.recentSignals || []).map(s => [cell(s.time), code(s.ipMasked || '—'), cell(s.country || '—'), cell(sigKindLabels[s.kind] || s.kind), code(s.domain || '—')]),
    es ? 'Sin señales de credential stuffing, robo de sesión o validación de canary en la ventana.' : 'No credential stuffing, session replay or AWS canary signals in the window.',
  ), '');

  L.push(es ? '## Tácticas y técnicas MITRE ATT&CK' : '## MITRE ATT&CK tactics and techniques', '');
  L.push(table(
    es ? ['ID', 'Técnica', 'Táctica', 'Observaciones'] : ['ID', 'Technique', 'Tactic', 'Observations'],
    data.mitre.map(m => [code(m.id), cell(m.name), cell(m.tactic), es ? `${m.evidenceCount} eventos` : `${m.evidenceCount} events`]),
    es ? 'Sin técnicas con evidencia suficiente en la ventana.' : 'No techniques with sufficient evidence in the window.',
  ), '');

  L.push(es ? '## Línea temporal diaria' : '## Daily timeline', '');
  const maxDay = Math.max(0, ...data.timeline.map(d => d.probes));
  L.push(table(
    es ? ['Fecha (UTC)', 'Sondas', 'ARTEX', 'Canary', 'Actividad'] : ['Date (UTC)', 'Probes', 'ARTEX', 'Canary', 'Activity'],
    data.timeline.map(d => {
      const width = maxDay > 0 && d.probes > 0 ? Math.max(1, Math.round((d.probes / maxDay) * 24)) : 0;
      return [cell(d.date), d.probes, d.artex, d.canary, width ? `\`${'█'.repeat(width)}\`` : '—'];
    }),
    es ? 'Sin actividad diaria en la ventana.' : 'No daily activity in the window.',
  ), '');

  L.push(es ? '## Indicadores (IOCs) para correlación' : '## Indicators (IOCs) for correlation', '');
  L.push(es ? '**Etiquetas User-Agent observadas:**' : '**Observed User-Agent tags:**', '');
  L.push(data.iocs.userAgentTags.length ? data.iocs.userAgentTags.map(code).join(' · ') : (es ? '_Sin etiquetas repetidas o ARTEX en la ventana._' : '_No repeated or ARTEX tags in the window._'), '');
  L.push(es ? '**Rutas objetivo más sondeadas:**' : '**Most-probed target paths:**', '');
  L.push(data.iocs.paths.length ? data.iocs.paths.map(code).join(' · ') : (es ? '_Sin rutas en la ventana._' : '_No paths in the window._'), '');
  if (data.iocs.maskedIpRangesDefanged.length) {
    L.push(es ? '**Rangos /24 referenciales (defanged, NO bloqueables):**' : '**Reference /24 ranges (defanged, NOT blockable):**', '');
    L.push(data.iocs.maskedIpRangesDefanged.map(code).join(' · '), '');
  }
  L.push(`> **${es ? 'AVISO — NO USAR COMO LISTA DE BLOQUEO' : 'WARNING — DO NOT USE AS BLOCKLIST'}:** ${data.iocs.actionableWarning}`, '');

  return L.join('\n');
}
