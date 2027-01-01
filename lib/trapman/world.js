// The fictional company: hosts, credentials, people and records.
import { THEMES as SUBJECTS, THEME_KEYS, ROLE_THEME } from './themes.js';
import { PROFILES } from './profiles.js';
import { LANGUAGES } from './languages.js';
import { makeCompany, FAN } from './company.js';
import { makeTokens, permutation } from './tokens.js';
import { makeVariety, TOWNS } from './variety.js';

export const ROLES = ['api', 'git', 'ci', 'store', 'metrics', 'config', 'vault'];
// Added later. The first list decides where existing clues lead, so it stays as
// it is; these are reached through the inventory, the intranet and each other.
export const WIDE_ROLES = ['net', 'idp', 'mail', 'pay', 'vpn', 'db'];
export const NET_ROLES = [...ROLES, ...WIDE_ROLES.filter((r) => r !== 'net')];
export const SITES = [['gdn', 'Gdansk'], ['mma', 'Malmo'], ['ham', 'Hamburg'], ['rtm', 'Rotterdam'], ['rix', 'Riga'], ['tku', 'Turku'], ['aar', 'Aarhus'], ['anr', 'Antwerp'], ['bio', 'Bilbao'], ['trs', 'Trieste'], ['got', 'Gothenburg'], ['hel', 'Helsinki'], ['tll', 'Tallinn'], ['klj', 'Klaipeda'], ['szz', 'Szczecin'], ['kel', 'Kiel'], ['osl', 'Oslo'], ['bgo', 'Bergen'], ['leh', 'Le Havre'], ['gvn', 'Genoa'], ['kop', 'Koper'], ['cnd', 'Constanta'], ['prg', 'Prague'], ['waw', 'Warsaw']];
const ENVS = ['stg', 'dev', 'int', 'dr', 'legacy', 'eu1', 'eu2', 'ops'];
const ALIASES = {
  '': 'portal', www: 'portal', portal: 'portal',
  api: 'api', git: 'git', gitlab: 'git', ci: 'ci', jenkins: 'ci', build: 'ci',
  store: 'store', s3: 'store', backup: 'store', files: 'store',
  metrics: 'metrics', grafana: 'metrics', config: 'config', consul: 'config',
  netbox: 'net', inventory: 'net', sso: 'idp', idp: 'idp', auth: 'idp', ldap: 'idp', mail: 'mail', webmail: 'mail',
  pay: 'pay', payments: 'pay', banking: 'pay', vpn: 'vpn', remote: 'vpn', db: 'db', sql: 'db',
};
const CANON = { portal: 'www', api: 'api', git: 'git', ci: 'ci', store: 'store', metrics: 'metrics', config: 'config', net: 'netbox', idp: 'sso', mail: 'mail', pay: 'pay', vpn: 'vpn', db: 'db' };

const FIRST = ['Anna', 'Erik', 'Mira', 'Jonas', 'Lena', 'Oskar', 'Petra', 'Tomas', 'Ines', 'Viktor', 'Sofia', 'Marek', 'Hanna', 'Leo', 'Nadia', 'Felix', 'Greta', 'Ivan', 'Klara', 'Milan'];
const LAST = ['Berg', 'Novak', 'Lindqvist', 'Haas', 'Moreau', 'Kovac', 'Sandell', 'Weiss', 'Dahl', 'Petrov', 'Rossi', 'Falk', 'Brandt', 'Nyberg', 'Keller', 'Horvat', 'Strand', 'Vogel', 'Ek', 'Marin'];
const PARTS = ['sync', 'gateway', 'worker', 'export', 'bridge', 'loader', 'relay', 'batch'];
const CITIES = ['Gdansk', 'Malmo', 'Hamburg', 'Rotterdam', 'Riga', 'Turku', 'Aarhus', 'Antwerp', 'Bilbao', 'Trieste'];

export function makeWorld(seed, cfg) {
  // Filled in by adapt.js: names that came to life, and what a host leans to.
  const hooks = { opened: new Map(), lean: () => null };
  const { hex, int, pick, chance, same } = seed;
  const profile = PROFILES[cfg.profile];
  const THEMES = Object.fromEntries(Object.entries(SUBJECTS).map(([k, t]) => [k, { ...t, ...profile.themes[k] }]));
  const base = cfg.domain;
  // Off by default, since it gives every host another name: see company.js.
  const company = cfg.compact ? makeCompany(seed, THEME_KEYS, TOWNS, cfg.languages.map((l) => LANGUAGES[l])) : null;
  // The website can live on a name of its own, when another one is at the root.
  const front = cfg.portal ? `${cfg.portal}.${base}` : base;
  const epoch = Date.parse(cfg.epoch);
  const portPart = cfg.publicPort && !['80', '443'].includes(String(cfg.publicPort)) ? `:${cfg.publicPort}` : '';

  const hostName = (label) => (label === 'www' ? front : `${label}.${base}`);
  const url = (label, path = '') => `${cfg.scheme}://${hostName(label)}${portPart}${path}`;

  // role-env-nnnmmm: mmm authenticates the rest, so a label is checked without
  // a table and a guessed one is almost never valid.
  const makeLabel = (role, env, nonce) => `${role}-${env}-${nonce}${hex(3, 'label', role, env, nonce)}`;

  function resolve(hostHeader) {
    const host = String(hostHeader || '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
    if (host !== base && !host.endsWith(`.${base}`)) return null;
    const label = host === base ? '' : host.slice(0, -base.length - 1);
    if (cfg.portal && label === cfg.portal) return { label: 'www', role: 'portal', entry: true };
    if (Object.hasOwn(ALIASES, label)) {
      const role = ALIASES[label];
      return { label: CANON[role], role, entry: true };
    }
    if (hooks.opened.has(label)) return { label, role: hooks.opened.get(label).role, entry: true, opened: true };
    if (company) { const p = company.parse(label); return p ? { label, role: p.role, env: label.split('-')[1], entry: false } : null; }
    const m = /^([a-z]+)-([a-z0-9]+)-([0-9a-f]{3})([0-9a-f]{3})$/.exec(label);
    if (!m || !(ROLES.includes(m[1]) || WIDE_ROLES.includes(m[1])) || !(ENVS.includes(m[2]) || SITES.some(([c]) => c === m[2]))) return null;
    return label === makeLabel(m[1], m[2], m[3]) ? { label, role: m[1], env: m[2], entry: false } : null;
  }

  // What a host is about. A pure function of its name, like everything else.
  const kind = (label) => hooks.opened.get(label)?.role ?? label.split('-')[0];
  const theme = (label) => hooks.opened.get(label)?.theme || ROLE_THEME[kind(label)] || company?.subject(label) || pick(THEME_KEYS, 'theme', label);

  // The next host behind a clue. Always another kind of service, so that the
  // knowledge gained on this one does not shorten the next. A hunt keeps its
  // theme for some three hosts, then a clue turns to a fresh one.
  // Hosts named after a site came later, and half of their clues lead on through
  // the wider network. The older hosts keep every clue they ever gave.
  const isSite = (label) => (company ? label.includes('-') : SITES.some(([c]) => c === label.split('-')[1]));
  // In a company of real size a host has few neighbours, and its lists repeat them.
  const few = (kind, label, slot) => (company ? [int(FAN, 'few', kind, label, ...slot)] : slot);
  function child(label, ...slots) {
    const slot = few('child', label, slots);
    const leaning = leanChild(label, ...slot);
    if (leaning) return leaning;
    if (isSite(label) && chance(0.5, 'child-wide', label, ...slot)) return childWide(label, ...slot);
    const own = kind(label);
    const role = own !== 'vault' && chance(0.3, 'child-vault', label, ...slot) ? 'vault' : pick(ROLES.filter((r) => r !== own && r !== 'vault'), 'child-role', label, ...slot);
    return childAs(label, role, chance(0.7, 'child-stay', label, ...slot) ? theme(label) : otherTheme(label, ...slot), ...slot);
  }
  const otherTheme = (label, ...slot) => pick(THEME_KEYS.filter((t) => t !== theme(label)), 'child-theme', label, ...slot);
  function childAs(label, role, want, ...slot) {
    if (company) return company.near(label, role, want, int(4, 'as', label, role, want, ...slot));
    const env = pick(isSite(label) ? SITES.map(([c]) => c) : ENVS, 'child-env', label, ...slot);
    let next;
    for (let i = 0; i < 60; i++) {
      next = makeLabel(role, env, hex(3, 'child-nonce', label, i, ...slot));
      if (theme(next) === want && next !== label) break;
    }
    return next;
  }

  // The same for the systems added later, which lead everywhere.
  function childWide(label, ...slots) {
    const slot = few('wide', label, slots);
    const leaning = leanChild(label, ...slot);
    if (leaning) return leaning;
    const own = kind(label), list = chance(0.6, 'wide', label, ...slot) ? WIDE_ROLES : ROLES;
    const role = pick(list.filter((r) => r !== own && CANON[r] !== own), 'wide-role', label, ...slot);
    if (company) return company.near(label, role, ROLE_THEME[role] || pick(THEME_KEYS, 'wide-theme', label, ...slot), ...slot);
    return makeLabel(role, pick(SITES, 'wide-site', label, ...slot)[0], hex(3, 'wide-nonce', label, ...slot));
  }

  // Where a host leans, some of its clues go to the subject or the kind of service
  // that visitors take to. The others stay, or a hunt would never change.
  // It may name the website or a front door such as sso: what counts is what they are.
  const kindOf = (role) => { const r = ALIASES[role] ?? role; return ROLES.includes(r) || WIDE_ROLES.includes(r) ? r : null; };
  function leanChild(label, ...slot) {
    const leaned = hooks.lean(label), lean = leaned && { theme: leaned.theme, role: kindOf(leaned.role) };
    if (!lean) return null;
    const own = kind(label), free = (r) => r && r !== own && CANON[r] !== own;
    const byRole = free(lean.role) && chance(0.4, 'lean-role', label, ...slot) ? lean.role : null;
    const byTheme = lean.theme && chance(0.4, 'lean-theme', label, ...slot) ? lean.theme : null;
    if (!byRole && !byTheme) return null;
    const themed = byTheme && !THEME_KEYS.includes(byTheme) ? WIDE_ROLES.find((r) => ROLE_THEME[r] === byTheme) : null;
    const role = byRole || (themed ? (free(themed) ? themed : null) : pick(ROLES.filter((r) => r !== own), 'lean-any', label, ...slot));
    if (!role) return null;
    const want = ROLE_THEME[role] || (THEME_KEYS.includes(byTheme) ? byTheme : THEME_KEYS.includes(theme(label)) ? theme(label) : pick(THEME_KEYS, 'lean-subject', label, ...slot));
    return childAs(label, role, want, 'lean', ...slot);
  }
  // A host that no page has named yet.
  function freshHost(n, lean) {
    const role = kindOf(lean?.role) || pick(ROLES, 'fresh-role', n), want = ROLE_THEME[kindOf(lean?.role)] || (THEME_KEYS.includes(lean?.theme) ? lean.theme : pick(THEME_KEYS, 'fresh-theme', n));
    return company ? company.fresh(n, role, want) : childAs('www', role, want, 'fresh', n);
  }

  // A credential names the session it was handed to, so its use from another
  // address ties the two together.
  const prefix = cfg.tokenPrefix, credForm = new RegExp(`^${prefix}_([0-9a-f]{8})([0-9a-f]{28})$`);
  const oldCred = (label, sid) => `${prefix}_${sid}${hex(28, 'cred', label, sid)}`;
  const oldCheck = (label, token) => { const m = credForm.exec(token || ''); return m && same(m[2], hex(28, 'cred', label, m[1])) ? m[1] : null; };
  // In a company of real size every system has tokens of its own make, and every
  // mention brings another one, as accounts do.
  const roleOf = (label) => ALIASES[kind(label)] ?? kind(label);
  const tokens = company ? makeTokens(seed, company.unit, roleOf) : null;
  const cred = tokens ? (label, sid, ...key) => tokens.write(label, sid, key) : oldCred, checkCred = tokens ? tokens.read : oldCheck;
  const isToken = tokens ? tokens.ours : (v) => credForm.test(v);

  // Dates count back from a fixed day: they must not move between two reads.
  const date = (daysBack, ...key) =>
    new Date(epoch - int(Math.max(1, Math.floor(daysBack * 86400)), 'date', ...key) * 1000).toISOString().replace('.000', '');
  const daysAgo = (days, ...key) =>
    new Date(epoch - days * 86400e3 - int(86400, 'time', ...key) * 1000).toISOString().replace('.000', '');

  // Number i of a list that is kept in order of time, some days apart. In the
  // ordinary maze two neighbours can change places.
  const nth = (i, days, ...key) => (company ? new Date(epoch - Math.floor((i + int(1e6, 'nth', ...key, i) / 1e6) * days * 86400) * 1000).toISOString().replace('.000', '') : daysAgo(i * days, ...key));

  // Time goes on in a company of real size: a list with an entry every so many days
  // has this many more than on the first day. They get the numbers -1, -2 and so on, so
  // that all older ones stay what they were.
  // With the time of each entry, a new one is there from that very second on.
  // It can also be less than none: what is dated later on the first day is not there yet.
  // An entry can lie that many days away from its place in an even row.
  function grown(ctx, days, at, slack = 8) {
    if (!company) return 0;
    const now = Math.max(ctx.now ?? epoch, epoch), k = Math.floor((now - epoch) / (days * 86400e3));
    if (!at) return k;
    let low = k - Math.ceil(slack / days) - 1, high = k + Math.ceil(slack / days) + 1;
    while (low < high) { const mid = Math.ceil((low + high) / 2); if (Date.parse(at(-mid)) <= now) low = mid; else high = mid - 1; }
    return low;
  }
  // People work on weekdays and by day. Moves a time within its week, in the same order.
  const WEEK = 7 * 86400e3, MONDAY = Date.UTC(2024, 0, 1);
  const load = Array.from({ length: 168 }, (_, h) => (h >= 120 ? (h % 24 > 8 && h % 24 < 20 ? 0.05 : 0.01) : [0.01, 0.01, 0.01, 0.01, 0.02, 0.1, 0.5, 1, 1, 1, 0.7, 0.7, 1, 1, 0.9, 0.6, 0.25, 0.12, 0.1, 0.1, 0.08, 0.05, 0.02, 0.01][h % 24]));
  const worked = (iso) => warp(load, sums, iso), sums = load.reduce((a, x) => [...a, a.at(-1) + x], [0]);
  // What customers do, at any hour but more by day, and what banks do. No two days are
  // alike: there are weekends, holidays, the end of the month, and good and bad days.
  // Moves a time within thirteen weeks, in the same order.
  const QUARTER = 91, quarters = new Map(), DAY = 86400e3;
  const hours = [0.35, 0.25, 0.2, 0.2, 0.25, 0.4, 0.7, 1, 1.2, 1.3, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.5, 1.6, 1.6, 1.4, 1.1, 0.8, 0.5], CLOCK = { shop: hours, bank: load.slice(0, 24), code: load.slice(0, 24) }, clocks = Object.fromEntries(Object.entries(CLOCK).map(([k, l]) => [k, l.reduce((a, x) => [...a, a.at(-1) + x], [0])]));
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7, f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114; return Date.UTC(y, Math.floor(f / 31) - 1, (f % 31) + 1); }
  const holiday = (t) => { const d = new Date(t), day = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), off = (t - easter(d.getUTCFullYear())) / DAY; return [101, 501, 1225, 1226].includes(day) || off === -2 || off === 1; };
  function weight(kind, n, ...key) {
    const t = MONDAY + n * DAY, d = new Date(t).getUTCDate(), odd = int(150, 'odd day', kind, n, ...key), usual = (0.78 + int(440, 'day', kind, n, ...key) / 1000) * (0.85 + int(300, 'week', kind, Math.floor(n / 7), ...key) / 1000) * (odd === 0 ? 0.35 : odd < 3 ? 1.7 : 1);
    // Work on code comes in bouts, with weeks in between when nothing happens.
    if (kind === 'code') return (((n % 7) + 7) % 7 > 4 || holiday(t) ? 0.02 : 1) * (int(10, 'week off', Math.floor(n / 7), ...key) < 4 ? 0.06 : 1) * (int(10, 'day off', n, ...key) < 6 ? 0.03 : 0.3 + 5 * (int(1000, 'day', kind, n, ...key) / 1000) ** 3);
    if (kind === 'bank') return usual * (((n % 7) + 7) % 7 > 4 ? 0.05 : holiday(t) ? 0.06 : 1) * (d >= 28 || d <= 2 ? 1.5 : 1);
    return usual * (((n % 7) + 7) % 7 > 4 ? 0.75 : 1) * (holiday(t) ? 0.7 : 1);
  }
  function season(kind, iso, ...key) {
    const t = Date.parse(iso) - MONDAY, q = Math.floor(t / DAY / QUARTER), id = `${kind} ${q} ${key.join(' ')}`;
    let days = quarters.get(id);
    if (!days) {
      if (quarters.size >= 2000) quarters.delete(quarters.keys().next().value);
      days = [0]; for (let i = 0; i < QUARTER; i++) days.push(days[i] + weight(kind, q * QUARTER + i, ...key));
      quarters.set(id, days);
    }
    const into = (list, x) => { let low = 0, high = list.length - 2; while (low < high) { const mid = Math.ceil((low + high) / 2); if (list[mid] <= x) low = mid; else high = mid - 1; } return [low, (x - list[low]) / (list[low + 1] - list[low])]; };
    const [d, part] = into(days, (t / DAY / QUARTER - q) * days[QUARTER]), [h, rest] = into(clocks[kind], part * clocks[kind][24]);
    return new Date(MONDAY + (q * QUARTER + d) * DAY + Math.floor((h + Math.min(rest, 0.9999)) * 3600) * 1000).toISOString().replace('.000', '');
  }
  const daily = (iso, ...key) => season('shop', iso, ...key), banked = (iso, ...key) => season('bank', iso, ...key), coded = (iso, ...key) => season('code', iso, ...key);
  // Number i of n entries in so many days, of which there are more and more: today they
  // come faster than on average. Between two of the newest lie this many days:
  const pace = (n, days) => (0.6 * days) / n;
  function rising(i, n, days, ...key) {
    const x = (i + int(1e6, 'nth', ...key, i) / 1e6) / n, age = x < 0 ? 0.6 * days * x : days * (1 - (1 - Math.min(x, 1 - 1e-9)) ** 0.6);
    return new Date(epoch - Math.floor(age * 86400) * 1000).toISOString().replace('.000', '');
  }
  function warp(load, sums, iso) {
    const whole = sums.at(-1);
    const t = Date.parse(iso) - MONDAY, week = Math.floor(t / WEEK), x = ((t - week * WEEK) / WEEK) * whole;
    let h = 0; while (h < 167 && sums[h + 1] <= x) h++;
    return new Date(MONDAY + week * WEEK + Math.floor((h + (x - sums[h]) / load[h]) * 3600) * 1000).toISOString().replace('.000', '');
  }
  // The last time that something happened which happens again and again: often for
  // some, rarely for others.
  const latest = (ctx, days, ...key) => (company ? lastAt(Math.max(ctx.now ?? epoch, epoch), days, ...key) : date(days, ...key));
  // When somebody was here last, in working hours and never ahead of now.
  const seen = (ctx, days, ...key) => lastOf(Math.max(ctx.now ?? epoch, epoch), worked, days, ...key);
  // The same, as it was known at some other time.
  const lastAt = (t, days, ...key) => lastOf(t, null, days, ...key);
  // Machines are patched in the evening and at night, mostly in the middle of the week.
  const quiet = Array.from({ length: 168 }, (_, h) => { const d = Math.floor(h / 24); return [0.5, 0.35, 0.3, 0.25, 0.2, 0.1, 0.05, 0.03, 0.05, 0.08, 0.1, 0.08, 0.05, 0.06, 0.08, 0.06, 0.08, 0.2, 0.5, 0.8, 1, 1, 0.9, 0.7][h % 24] * [0.6, 1.3, 1.4, 1.2, 0.15, 0.3, 0.5][d]; }), quietSums = quiet.reduce((a, x) => [...a, a.at(-1) + x], [0]);
  const patchedAt = (t, days, ...key) => lastOf(t, (iso) => warp(quiet, quietSums, iso), days, ...key);
  // The newest that is not ahead: what is told once stays true when it is read later.
  function lastOf(t, moved, days, ...key) {
    const every = Math.max(0.5, days * 1.2 * (int(1000, 'often', ...key) / 1000) ** 2) * 86400e3, first = int(1e6, 'phase', ...key) / 1e6;
    let k = Math.floor((t + (moved ? WEEK : 0) - epoch) / every + first) + 1;
    const at = () => { const plain = Math.floor((epoch + (k - first - (int(900, 'last', ...key, k) / 1000)) * every) / 1000) * 1000; return moved ? Date.parse(moved(new Date(plain).toISOString())) : plain; };
    while (at() > t) k--;
    return new Date(at()).toISOString().replace('.000', '');
  }
  // A job that runs every night, some minutes earlier or later.
  const nightly = (age, ...key) => new Date(epoch - (age + 1) * 86400e3 + (3600 * int(5, 'night', ...key) + int(1500, 'night', ...key, age)) * 1000).toISOString().replace('.000', '');

  function person(n) {
    const first = pick(FIRST, 'first', n), last = pick(LAST, 'last', n);
    return { name: `${first} ${last}`, login: `${first[0]}${last}${n}`.toLowerCase(), email: `${first}.${last}${n}@${base}`.toLowerCase(), team: pick(profile.teams, 'team', n) };
  }
  // The first part of the key is the host: half of its systems carry its theme.
  const system = (...key) => `${chance(0.5, 'themed', ...key) ? pick(THEMES[theme(key[0])].words, 'tw', ...key) : pick(profile.systems, 'sys', ...key)}-${pick(PARTS, 'part', ...key)}`;
  const city = (...key) => pick(company ? TOWNS : CITIES, 'city', ...key);

  // Reversible ids: the index can be read back, and a made-up id fails. In a company
  // of real size the ids of neighbours have nothing in common either.
  const mixed = company ? permutation(seed, 12) : null;
  function sealId(n, ...key) {
    const mask = parseInt(hex(6, 'mask', ...key), 16);
    const head = (mixed ? mixed.on(n, ...key) : (n ^ mask) >>> 0).toString(16).padStart(6, '0');
    return head + hex(34, 'seal', head, ...key);
  }
  function openId(id, ...key) {
    if (!/^[0-9a-f]{8,40}$/.test(id)) return null;
    const head = id.slice(0, 6);
    if (id !== (head + hex(34, 'seal', head, ...key)).slice(0, id.length)) return null;
    return mixed ? mixed.back(parseInt(head, 16), ...key) : parseInt(head, 16) ^ parseInt(hex(6, 'mask', ...key), 16);
  }

  // The defaults are the ordinary maze, and must not change.
  const world = { compact: company, tokens, isToken, epoch, roleOf, one: (...key) => person(int(9000, ...key)), member: (label, n, ...key) => person(int(9000, ...key)), heads: (label, usual) => usual,
    bank: (last) => `**** **** **** ${last}`, address: (asset, a, b) => `${asset === 'BTC' ? 'bc1q' : '0x'}${a}...${b}`, print: (...key) => hex(40, ...key), crypt: (h) => h,
    size: (usual) => usual, every: (k, n, ...key) => n % k === int(k, ...key), sites: (label) => company?.sites(label) ?? SITES, hooks, kind, freshHost, profile, themes: THEMES, company: cfg.company, brand: tokens ? tokens.brand : () => prefix.slice(0, 2), base, seed, hex, int, pick, chance, same, hostName, url, resolve, theme, otherTheme, child, childAs, childWide, isSite, makeLabel, cred, checkCred, date, daysAgo, nth, grown, latest, nightly, worked, patchedAt, daily, banked, coded, rising, pace, seen, lastAt, person, system, city, sealId, openId };
  if (!company) return world;
  const own = makeVariety(world, tokens, company);
  return Object.assign(world, { vary: own, bank: own.bank, address: own.address, print: own.print, crypt: own.crypt, one: own.one, heads: own.heads, member: (label, n) => own.member(label, n), size: (usual, scale, ...key) => own.size(scale, ...key), every: (k, n, ...key) => chance(1 / k, 'every', ...key, n) });
}
