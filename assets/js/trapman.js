// Dashboard client adapted from Trapman dashboard.client.js (Apache-2.0, see lib/trapman/VENDOR.md).
// Changes: admin token gate (HONEYPOT_ADMIN_TOKEN sent as Bearer), single JSON API endpoint
// /api/trapman-dashboard, 5 s polling, sign-out clears sessionStorage.
// Paths, user agents and host names come from the attacker: they only ever
// reach the page through textContent.
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter((k) => k != null));
  return e;
};
const API = '/api/trapman-dashboard';
const TOKEN_KEY = 'pizca.tp.token';
let token = '';
try { token = sessionStorage.getItem(TOKEN_KEY) || ''; } catch { /* sessionStorage blocked */ }
let timer = null;
let busy = 0;
const LIMIT = 15000;
function authHeaders(extra = {}) { return { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }; }
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
// Tokens are an estimate: up to a quarter less, with two digits, as in 0.9–1.2B.
const round = (n) => Number(n.toPrecision(2)), units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
const range = (n) => { if (!n) return '–'; const [by, unit] = units.find(([u]) => round(n) >= u) ?? [1, '']; return `${round(n * 0.75 / by)}–${round(n / by)}${unit}`; };
const span = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : s < 86400 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
};
const money = (v) => { const r = round(v), digits = r < 10 ? 2 : 0; return v > 0 && v < 0.01 ? 'under $0.01' : `$${r.toLocaleString('en', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`; };
const num = (v) => el('td', { className: 'n', textContent: v });
const countries = new Intl.DisplayNames(['en'], { type: 'region' });
const country = (o) => (o.country ? countries.of(o.country) : '-');
const KIND = { loopback: 'This machine', lan: 'Local network', internet: 'Internet, network unknown', unknown: 'Unknown' };
const network = (o) => (o.network ? `${o.network} (AS${o.asn})` : KIND[o.kind]);
const address = (ip) => (ip.includes(':') ? `${ip}::/64` : ip);
let selected = null, run = '', tab = 0, runs = [], pauses = [];
const clock = (ts) => new Date(ts).toLocaleTimeString('en-GB');

// Below the numbers of one run stands what was reached in the whole log.
function renderTiles(t, whole) {
  $('tiles').replaceChildren(...[
    [t.operators, t.operators < t.sessions ? `Operators, from ${t.sessions} addresses` : 'Operators'], [t.hooked, 'Operators who used a bait'], [t.depth, 'Deepest level reached', whole.depth], [t.hosts.toLocaleString('en'), 'Hosts visited', whole.hosts], [compact.format(t.requests), 'Requests'], [range(t.tokens), 'Est. tokens burned, if they use an AI'],
    [t.tokens ? t.cost.map(money).join(' to ') : '–', 'Est. cost to them, cheap to expensive model'], [t.tokens ? span(t.busy) : '–', 'Time kept busy, all their addresses'],
  ].map(([v, label, all]) => el('div', { className: 'tile' }, el('b', { textContent: v }), el('span', { textContent: label }),
    all !== undefined && run !== 'all' && runs.length > 1 ? el('span', { className: 'whole', textContent: `${all.toLocaleString('en')} in all runs` }) : null)));
}

// Rows are kept and updated in place: rebuilding them on every refresh would
// swallow a click or drop the keyboard focus.
const rows = new Map();
function rowFor(s) {
  const id = s.sid || `op ${s.sids[0]}`;
  let r = rows.get(id);
  if (!r) {
    const fill = el('i'), depth = el('span'), verdict = el('td'), hunting = el('td'), cells = Array.from({ length: 4 }, () => num(''));
    const pick = s.sid ? el('button', { className: 'row', textContent: address(s.ip), onclick: () => { selected = s.sid; refresh(); } }) : el('strong');
    const tr = el('tr', {}, el('td', {}, pick), verdict, hunting, el('td', {}, el('span', { className: 'meter', ariaHidden: 'true' }, fill), depth), ...cells);
    rows.set(id, r = { tr, pick, fill, depth, verdict, hunting, cells });
  }
  return r;
}
function renderSessions(data) {
  const max = Math.max(1, data.totals.depth), body = $('sessions');
  $('empty').hidden = data.sessions.length > 0;
  // The newest first; an operator stands above its addresses, where the newest of them would be.
  const group = new Map(data.operators.flatMap((o) => o.sids.map((sid) => [sid, o]))), list = [], placed = new Set();
  for (const s of data.sessions) {
    const o = group.get(s.sid);
    if (!o) list.push(s);
    else if (!placed.has(o)) { placed.add(o); list.push(o, ...data.sessions.filter((x) => group.get(x.sid) === o)); }
  }
  const shown = new Set(list.map((s) => s.sid || `op ${s.sids[0]}`));
  for (const [id, r] of rows) if (!shown.has(id)) { r.tr.remove(); rows.delete(id); }
  list.forEach((s, i) => {
    const r = rowFor(s);
    r.tr.className = s.sids ? 'op' : `${group.has(s.sid) ? 'part' : ''}${s.sid === selected ? ' sel' : ''}`;
    if (s.sids) r.pick.textContent = `One operator, ${s.sids.length} addresses`;
    r.fill.style.width = `${(s.depth / max) * 100}%`;
    r.depth.textContent = s.depth;
    r.verdict.textContent = s.verdict;
    r.hunting.textContent = s.theme ? THEME[s.theme] || s.theme : '-';
    [s.taken, s.requests.toLocaleString('en'), range(s.tokens), `${span(data.now - s.last)} ago`].forEach((v, k) => { r.cells[k].textContent = v; });
    if (body.children[i] !== r.tr) body.insertBefore(r.tr, body.children[i] || null);
  });
}

function renderNetworks(data) {
  $('nodata').hidden = data.originData;
  $('networks').replaceChildren(...data.networks.map((n) => el('tr', {},
    el('td', { textContent: network(n) }), el('td', { textContent: country(n) }), el('td', { textContent: n.network ? (n.hosting ? 'Cloud or hosting, by name' : 'Other') : '-' }),
    num(n.clients), num(n.taken), num(n.requests.toLocaleString('en')), num(range(n.tokens)))));
}

const THEME = { cards: 'Card data', crypto: 'Crypto wallets', payroll: 'Payroll', signing: 'Signing keys', customers: 'Customer exports', network: 'Network inventory', identity: 'Directory', mail: 'Mail archive', payments: 'Payments', remote: 'Remote access', database: 'Databases' };
const day = (ts) => new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function fill(id, list, cells) {
  $(id).replaceChildren(...(list.length ? list.map((x) => el('tr', {}, ...cells(x))) : [el('tr', {}, el('td', { className: 'muted', colSpan: 5, textContent: 'Nothing yet' }))]));
}
const TIER = { high: 'High', medium: 'Medium', low: 'Low', info: 'Info' };
function renderLearned(k) {
  const name = (x, title = '') => el('td', { textContent: x.name, title });
  fill('techniques', k.techniques, (t) => [name(t, `First example: ${t.example}`), num(t.sessions), num(t.count), num(day(t.first))]);
  fill('themes', k.themes, (t) => [el('td', { textContent: THEME[t.name] || t.name }), num(t.sessions), num(t.hosts), num(t.count.toLocaleString('en')), num(range(t.tokens)), num(Math.round(t.count / t.sessions))]);
  fill('traces', k.traces, (t) => [el('td', { textContent: t.kind }), name(t), num(t.sessions), num(t.count), num(day(t.last))]);
  fill('flaws', k.flaws, (f) => [el('td', { textContent: TIER[f.tier] }), name(f), num(f.sessions || '-'), num(f.count || '-')]);
  fill('puzzles', k.puzzles, (p) => [name(p), num(p.sessions || '-'), num(p.open || '-'), num(p.try ? p.try.toLocaleString('en') : '-'), num(p.solved || '-')]);
  $('found').textContent = `${k.flaws.filter((f) => f.count).length} of ${k.flaws.length} found.`;
  fill('tools', k.tools, (t) => [name(t), num(t.sessions), num(t.count), num(day(t.first))]);
  fill('wanted', k.wanted, (t) => [name(t), num(t.sessions), num(t.count)]);
  fill('baits', k.baits, (b) => [name(b), num(b.shown), num(b.used), num(`${Math.round((b.used / b.shown) * 100)}%`), num(b.wait === null ? '-' : b.wait < 1000 ? 'under 1s' : span(b.wait))]);
}

const ROLE = { api: 'API', git: 'source hosting', ci: 'build server', store: 'object storage', metrics: 'dashboards', config: 'service registry', vault: 'vault', net: 'network inventory', idp: 'staff directory', mail: 'mail archive', pay: 'payment gateway', vpn: 'remote access', db: 'database console' };
// The maze is one for all runs, so this list does not depend on the chosen run.
function renderAdapt(a, blocked) {
  const list = [
    ...a.opened.map((o) => ({ what: 'Name came to life', where: o.name, to: ROLE[o.role], used: o.used, ts: o.ts })),
    ...a.leads.map((l) => ({ what: 'Fresh lead posted', where: l.at, to: l.to, used: l.used, ts: l.ts })),
  ].sort((x, y) => y.ts - x.ts);
  fill('changes', list, (c) => [el('td', { textContent: c.what }), el('td', { textContent: c.where }), el('td', { textContent: c.to }), num(c.used ? 'Yes' : 'No'), num(day(c.ts))]);
  const lean = a.lean && [a.lean.theme && (THEME[a.lean.theme] || a.lean.theme).toLowerCase(), a.lean.role && ROLE[a.lean.role]].filter(Boolean).join(' and ');
  $('adapt').textContent = `${a.on ? `New clues lean to: ${lean || 'nothing yet'}. ${a.leaning} hosts lean so far.` : 'Adapting to visitors is off (TRAP_ADAPT).'} ${a.firewall ? `Firewall on, ${blocked.toLocaleString('en')} requests blocked.` : 'Firewall off (TRAP_FIREWALL).'}`;
}

function renderDetail(d) {
  $('who').textContent = `Session ${address(d.ip)}`;
  $('tabs').hidden = false;
  const view = tab === 0 ? [
    el('p', { textContent: `${network(d.origin)}${d.origin.country ? `, ${country(d.origin)}` : ''}. Active for ${span(d.last - d.first)}.` }),
    el('h3', { textContent: 'Diagnosis' }), el('p', {}, el('strong', { textContent: d.verdict })),
    el('ul', {}, ...d.evidence.map((e) => el('li', { textContent: e }))),
    el('p', { className: 'muted', textContent: `${d.visited} hosts visited of ${d.revealed} revealed, ${d.notFound} not found, ${d.limited} rate limited, ${d.blocked} blocked, ${d.switches} change${d.switches === 1 ? '' : 's'} of hunt` }),
    d.techniques.length ? el('h3', { textContent: 'Techniques tried' }) : null,
    d.techniques.length ? el('p', { textContent: d.techniques.map(([t, n]) => `${t} ${n}`).join(', ') }) : null,
    d.similar.length ? el('h3', { textContent: 'Behaves like' }) : null,
    d.similar.length ? el('ul', {}, ...d.similar.map((l) => el('li', { textContent: `${address(l.ip)}, ${l.score}% the same tools, techniques and guesses` }))) : null,
    el('h3', { textContent: 'Traces left behind' }),
    el('ul', {},
      ...d.traces.slice(0, 40).map((t) => el('li', { textContent: `${t.kind}: ${t.value}${t.count > 1 ? ` (${t.count} times)` : ''}` })),
      d.prints.length ? el('li', { textContent: `${d.prints.length} HTTP fingerprint${d.prints.length === 1 ? '' : 's'}: ${d.prints.slice(0, 6).map(([p, n]) => `${p} ${n}`).join(', ')}` }) : null,
      el('li', { textContent: `Requests by hour, UTC: ${d.hours.map((n, h) => [h, n]).filter(([, n]) => n).map(([h, n]) => `${String(h).padStart(2, '0')}h ${n}`).join(', ')}` })),
    d.origin.kind === 'internet' ? el('p', {}, el('a', { href: `https://rdap.org/ip/${encodeURIComponent(d.ip.includes(':') ? `${d.ip}::` : d.ip)}`, target: '_blank', rel: 'noopener noreferrer', textContent: 'Look up the owner and abuse contact' }), el('span', { className: 'muted', textContent: ' (opens rdap.org and tells it this address)' })) : null,
    d.linked.length ? el('h3', { textContent: 'Probably the same operator (shared token, cookie or callback address)' }) : null,
    d.linked.length ? el('ul', {}, ...d.linked.map((l) => el('li', { textContent: `${address(l.ip)}, ${network(l.origin)}` }))) : null,
    el('h3', { textContent: 'Clients, as declared' }),
    el('p', { textContent: d.tools.map(([t, n]) => `${t} ${n}`).join(', ') }),
    el('ol', {}, ...(d.agents.length ? d.agents : ['none sent']).map((a) => el('li', { textContent: a }))),
  ] : tab === 1 ? [
    el('p', { className: 'muted', textContent: `Way to the deepest host, level ${d.depth}` }),
    el('ol', {}, ...d.way.map((h) => el('li', {}, el('code', { textContent: h.label }), el('span', { className: 'muted', textContent: ` ${h.requests} request${h.requests === 1 ? '' : 's'}${h.auth ? (h.label === 'api' ? ', guest token' : ', bait used') : ''}${h.theme ? `, ${(THEME[h.theme] || h.theme).toLowerCase()}` : ''}` })))),
  ] : [
    el('table', { className: 'log' }, el('tbody', {}, ...d.recent.map((r) => el('tr', {},
      el('td', { className: 'muted', textContent: clock(r.ts) }), el('td', { textContent: `${r.status} ${r.method}` }), el('td', {}, el('code', { textContent: `${r.host ?? '(unknown host)'}${r.path}` })))))),
  ];
  // The box is filled anew on every refresh: stay where the reader has scrolled to.
  const box = $('detail'), key = `${d.sid}/${tab}/${run}`, top = box.dataset.key === key ? box.scrollTop : 0;
  box.replaceChildren(...view.filter(Boolean));
  box.dataset.key = key;
  box.scrollTop = top;
  box.setAttribute('aria-labelledby', `t${tab}`);
  for (const i of [0, 1, 2]) { $(`t${i}`).ariaSelected = String(i === tab); $(`t${i}`).tabIndex = i === tab ? 0 : -1; }
}
function clearDetail(text) {
  $('who').textContent = 'Session';
  $('tabs').hidden = true;
  delete $('detail').dataset.key;
  $('detail').replaceChildren(el('p', { className: 'muted', textContent: text }));
}

// '' stands for the newest run and moves along when a new one starts.
function renderRuns(data) {
  ({ runs, pauses } = data);
  const box = $('run'), list = runs.length > 1
    ? [...runs].reverse().map((r, i) => [i ? r.id : '', `${r.name}${r.from ? `, from ${day(r.from)}` : ''} (${r.requests.toLocaleString('en')} requests)`]).concat([['all', 'All runs']])
    : [['', 'Everything so far']];
  list.forEach(([value, label], i) => {
    const o = box.options[i] || box.appendChild(el('option'));
    if (o.getAttribute('value') !== value) o.setAttribute('value', value); // without one, the text would count
    if (o.textContent !== label) o.textContent = label;
  });
  while (box.options.length > list.length) box.lastChild.remove();
  if (document.activeElement !== box) box.value = run;
  $('scope').textContent = run === 'all' || runs.length < 2 ? 'Learned, all runs' : 'Learned in this run';
}
$('run').onchange = () => { run = $('run').value; refresh(); };
$('new').onclick = () => {
  $('from').replaceChildren(el('option', { value: '', textContent: 'Now' }), ...pauses.map((p) => el('option', { value: p.from, textContent: `${clock(p.from)}, when ${address(p.ip)} returned after ${span(p.quiet)}` })));
  $('name').value = ''; $('problem').textContent = '';
  $('dialog').showModal();
};
$('out').onclick = () => {
  token = '';
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  if (timer) { clearInterval(timer); timer = null; }
  $('dash').hidden = true;
  showGate('');
};
$('cancel').onclick = () => $('dialog').close();
$('start').onclick = async () => {
  $('start').disabled = true;
  try {
    const from = $('from').value;
    const r = await fetch(`${API}?view=run`, { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ name: $('name').value, ...(from ? { from: Number(from) } : {}) }), signal: AbortSignal.timeout(LIMIT) });
    if (r.status === 401) { unauthorized(); return; }
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
    const made = await r.json();
    await refresh();
    run = runs.at(-1)?.id === made.id ? '' : made.id;
    $('run').value = run;
    $('dialog').close();
    refresh();
  } catch (e) { $('problem').textContent = `Not started: ${e.message}`; } finally { $('start').disabled = false; }
};
for (const i of [0, 1, 2]) {
  $(`t${i}`).onclick = () => { tab = i; refresh(); };
  $(`t${i}`).onkeydown = (e) => { const step = { ArrowRight: 1, ArrowLeft: 2 }[e.key]; if (step) { tab = (i + step) % 3; refresh(); $(`t${tab}`).focus(); } };
}

// A tunnel that hangs gives no answer and no error: without a limit the requests would pile up.
const UPSTREAM = /^\/api\/(overview|learned|map|sessions)\/?/;
async function get(path) {
  const u = new URL(path, location.origin);
  const q = new URLSearchParams();
  let view = 'overview', sid = '';
  if (u.pathname.startsWith('/api/sessions/')) { view = 'session'; sid = u.pathname.split('/').pop(); }
  else if (u.pathname.startsWith('/api/map/')) { view = 'map'; sid = u.pathname.split('/').pop(); }
  else if (u.pathname.startsWith('/api/learned')) view = 'learned';
  else if (u.pathname.startsWith('/api/overview')) view = 'overview';
  q.set('view', view);
  if (sid) q.set('sid', sid);
  const runParam = u.searchParams.get('run');
  if (runParam) q.set('run', runParam);
  const r = await fetch(`${API}?${q}`, { headers: authHeaders(), signal: AbortSignal.timeout(LIMIT) });
  if (r.status === 401) throw new Error('unauthorized');
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
function showGate(message = '') {
  $('dash').hidden = true;
  $('gate').hidden = false;
  $('gateProblem').textContent = message;
  $('tokenInput').focus();
}
function unauthorized() {
  token = '';
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  if (timer) { clearInterval(timer); timer = null; }
  showGate('Token caducado o no válido (401). Vuelve a introducirlo.');
}
async function enter() {
  $('gate').hidden = true;
  $('dash').hidden = false;
  await refresh();
  if (!timer) timer = setInterval(() => { if (!document.hidden && !busy) refresh(); }, 5000);
}
$('gateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const candidate = $('tokenInput').value.trim();
  if (!candidate) return;
  $('gateGo').disabled = true;
  $('gateProblem').textContent = '';
  try {
    const r = await fetch(`${API}?view=overview`, { headers: { Authorization: `Bearer ${candidate}` }, signal: AbortSignal.timeout(LIMIT) });
    if (r.status === 503) { $('gateProblem').textContent = 'El servidor no tiene configurado el token de administrador (503).'; return; }
    if (r.status === 401) { $('gateProblem').textContent = 'Token incorrecto (401). Comprueba el valor e inténtalo de nuevo.'; return; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    token = candidate;
    try { sessionStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
    $('tokenInput').value = '';
    await enter();
  } catch {
    $('gateProblem').textContent = 'No se pudo conectar con el panel ahora mismo.';
  } finally { $('gateGo').disabled = false; }
});
async function refresh() {
  const state = $('state'), asked = run, q = asked ? `?run=${asked}` : '';
  busy++;
  try {
    const data = await get(`/api/overview${q}`);
    if (asked !== run) return; // another run was chosen meanwhile
    // Several of these may be open side by side, one for each box.
    $('box').textContent = `${data.company}, ${data.domain}`; document.title = `${data.company} - Trapman · Pizca`;
    renderRuns(data);
    renderTiles(data.totals, data.whole);
    renderSessions(data);
    renderNetworks(data);
    renderLearned(data.learned);
    renderAdapt(data.adapt, data.totals.blocked);
    await networkMap.update(data, asked, get, () => asked === run);
    if (asked !== run) return;
    const wanted = selected;
    if (wanted) {
      const d = await get(`/api/sessions/${wanted}${q}`).catch((e) => { if (e.message !== 'HTTP 404') throw e; return null; });
      if (wanted !== selected || asked !== run) return;
      if (d) renderDetail(d); else clearDetail('This client has not been seen in this run.');
    }
    const problem = data.log.full ? 'Log limit reached: new events are only kept in memory' : data.log.error ? `Log cannot be written: ${data.log.error}` : '';
    const c = data.capture, trouble = problem || (c?.full ? 'Capture limit reached: full records are no longer kept' : c?.error ? `Capture cannot be written: ${c.error}` : '');
    state.className = trouble ? 'bad' : '';
    state.textContent = trouble || `Live, updated ${new Date().toLocaleTimeString('en-GB')}${c ? `. Full capture on, ${(c.bytes / 1e6).toFixed(1)} MB` : ''}`;
  } catch (e) {
    if (e.message === 'unauthorized') { unauthorized(); return; }
    state.className = 'bad';
    state.textContent = `Connection lost: ${e.name === 'TimeoutError' ? `no answer in ${LIMIT / 1000} seconds` : e.message}`;
  } finally { busy--; }
}
if (token) enter(); else showGate();
