// Host names as a real company has them, with TRAP_COMPACT=1. The company is a group:
// each part of it, such as a subsidiary or a supplier, has up to some sixty services and
// three hundred ordinary machines. Six parts belong together and know each other, and
// two ways lead on from them to the next six. Names are numbered, db-gdn-03, and every
// list of a host keeps coming back to the same few neighbours. The maze goes on through
// new parts, not through ever more hosts in one.
export const HOME = [['gdn', 'Gdansk'], ['ham', 'Hamburg'], ['rtm', 'Rotterdam'], ['got', 'Gothenburg'], ['rix', 'Riga'], ['osl', 'Oslo']];
const SERVICES = { api: 12, git: 3, ci: 4, store: 6, metrics: 3, config: 3, vault: 5, net: 1, idp: 2, mail: 2, pay: 3, vpn: 2, db: 14 };
// Ordinary machines: applications answer a little, the rest only turns people away.
export const GEAR = { sw: 'Network switch', ap: 'Wireless access point', prn: 'Printer' };
export const PLAIN = { app: 140, sw: 60, ap: 70, prn: 30 };
const ALL = { ...SERVICES, ...PLAIN }, FEW = 5; // up to five stand at the two main sites
export const FAN = 20;

const HEAD = ['nor', 'vel', 'kar', 'tol', 'mar', 'bre', 'hav', 'lin', 'sol', 'dra', 'fen', 'gal', 'hel', 'jor', 'kal', 'lun', 'mel', 'nav', 'ost', 'pol', 'ros', 'sal', 'tar', 'ulv', 'var', 'wes', 'bal', 'cor', 'dal', 'ern', 'fal', 'gri'];
const MIDDLE = ['da', 'de', 'di', 'do', 'ga', 'ka', 'ke', 'la', 'li', 'ma', 'mo', 'na', 'ri', 'sa', 'ta', 'vi'];
const TAIL = ['vik', 'berg', 'dal', 'fors', 'gard', 'hem', 'holm', 'lund', 'mark', 'nes', 'plan', 'port', 'rud', 'sand', 'stad', 'strom', 'sund', 'tek', 'torp', 'trans', 'vall', 'ver', 'werk', 'log', 'bo', 'by', 'co', 'fjord', 'haven', 'land', 'line'];
const UNITS = HEAD.length * MIDDLE.length * TAIL.length, CIRCLE = 6, CIRCLES = Math.floor(UNITS / CIRCLE);
// Mixes the numbers, so that parts that belong together do not get similar names.
const STEP = 5003;
let BACK = 1; while ((BACK * STEP) % UNITS !== 1) BACK++;

export function makeCompany(seed, THEME_KEYS, cities, languages = []) {
  const { int, pick, hex } = seed;
  // The company itself is as above. No two of the others have the same size.
  const sizes = new Map();
  function counts(u) {
    if (!u) return ALL;
    let c = sizes.get(u);
    if (!c) {
      const scale = 20 + int(90, 'scale', u);
      sizes.set(u, c = Object.fromEntries(Object.entries(ALL).map(([r, n]) => [r, r === 'net' ? 1 : r === 'vault' ? 5 + int(4, 'count', u, r) : Math.max(1, Math.round((n * scale * (60 + int(80, 'count', u, r))) / 1e4))])));
    }
    return c;
  }
  // Part 0 is the company itself, at six sites. The others have one site each.
  const code = (u) => {
    const x = ((u - 1) * STEP) % UNITS;
    return HEAD[x % HEAD.length] + MIDDLE[Math.floor(x / HEAD.length) % MIDDLE.length] + TAIL[Math.floor(x / HEAD.length / MIDDLE.length)];
  };
  function unitOf(c) {
    const h = HEAD.indexOf(c.slice(0, 3)), m = MIDDLE.indexOf(c.slice(3, 5)), t = TAIL.indexOf(c.slice(5));
    return h < 0 || m < 0 || t < 0 ? null : 1 + (((h + HEAD.length * (m + MIDDLE.length * t)) * BACK) % UNITS);
  }
  const spread = (role) => (ALL[role] <= FEW ? 2 : HOME.length);
  const two = (n) => String(n).padStart(2, '0');
  const name = (unit, role, i) => (unit ? `${role}-${code(unit)}-${two(i + 1)}` : `${role}-${HOME[i % spread(role)][0]}-${two(Math.floor(i / spread(role)) + 1)}`);
  function parse(label) {
    const m = /^([a-z]+)-([a-z]+)-(\d{2,3})$/.exec(label);
    if (!m || !Object.hasOwn(ALL, m[1])) return null;
    const site = HOME.findIndex(([c]) => c === m[2]), unit = site < 0 ? unitOf(m[2]) : 0, n = Number(m[3]) - 1;
    if (unit === null) return null;
    const i = unit ? n : n * spread(m[1]) + site;
    return i >= 0 && i < counts(unit)[m[1]] && name(unit, m[1], i) === label ? { unit, role: m[1], i } : null;
  }
  const unit = (label) => parse(label)?.unit ?? 0;
  // Ways 0 to 5 stay in the circle, 6 leads on to another one.
  const inside = (circle, i) => 1 + circle * CIRCLE + (i % CIRCLE);
  function partner(u, k) {
    const circle = u ? Math.floor((u - 1) / CIRCLE) : null;
    if (circle === null) return inside(int(CIRCLES, 'first circle'), k);
    if (k < 6) return inside(circle, (u - 1) % CIRCLE + 1 + (k % (CIRCLE - 1)));
    const next = int(CIRCLES, 'onward', circle, u % 2);
    return inside(next === circle ? (next + 1) % CIRCLES : next, int(CIRCLE, 'arrive', circle, u % 2));
  }
  // The five vaults of a part hold one subject each; the others take turns.
  const turn = (u, role) => int(THEME_KEYS.length, 'turns', u, role);
  const subject = (label) => { const p = parse(label); return p ? THEME_KEYS[(p.i + turn(p.unit, p.role)) % THEME_KEYS.length] : null; };
  function member(u, role, want, ...key) {
    const all = Array.from({ length: counts(u)[role] }, (_, i) => i), first = turn(u, role), fit = all.filter((i) => THEME_KEYS[(i + first) % THEME_KEYS.length] === want);
    return name(u, role, pick(fit.length ? fit : all, 'member', u, role, want, ...key));
  }
  // Most neighbours are in the same part, one in ten is in another one. That is
  // always so for the same kind of service: the next vault is somebody else's.
  function near(label, role, want, ...key) {
    const p = parse(label), u = p?.unit ?? 0, out = p?.role === role || int(100, 'out', label, ...key) < 10;
    return member(out ? partner(u, int(7, 'which', label, ...key)) : u, role, want, ...key);
  }
  const fresh = (n, role, want) => member(1 + int(UNITS, 'fresh', n), role, want, n);
  const region = (label, n) => name(partner(unit(label), int(7, 'region', label, n)), 'net', 0);
  const sites = (label) => { const u = unit(label); return u ? [[code(u), pick(tongue(u)?.towns ?? cities, 'at', u)]] : HOME; };
  // Everything one part has, in a mixed order of its own.
  const lists = new Map();
  function machines(label) {
    const u = unit(label);
    let out = lists.get(u);
    if (!out) {
      if (lists.size >= 300) lists.delete(lists.keys().next().value);
      out = Object.entries(counts(u)).flatMap(([role, n]) => Array.from({ length: n }, (_, i) => { const l = name(u, role, i); return { role, site: l.split('-')[1], name: l, at: hex(8, 'order', l) }; }));
      lists.set(u, out.sort((a, b) => (a.at < b.at ? -1 : 1)));
    }
    return out;
  }
  // The mail server that belongs to a host.
  const mail = (label) => { const u = unit(label); return u ? name(u, 'mail', 0) : 'mail'; };
  const place = (u) => (u ? code(u) : null);
  // With TRAP_LANGUAGE some parts are abroad and write their own language. The company
  // itself writes English, and without the setting everybody does.
  const tongue = (u) => (u && languages.length && int(8, 'tongue', u) === 0 ? pick(languages, 'language', u) : null);
  // Where the data of a kind of system is at home: the others of the same part are
  // copies of it, and say the same.
  const main = (label, role) => { const u = unit(label); return u ? name(u, role, 0) : { net: 'netbox', idp: 'sso' }[role] ?? role; };
  // Another machine of the same part.
  function peer(label, role, ...key) {
    const u = unit(label);
    let l;
    for (let i = 0; i < 6; i++) if ((l = name(u, role, int(counts(u)[role], 'peer', label, role, ...key, i))) !== label) break;
    return l;
  }
  return { parse, near, fresh, region, sites, machines, subject, mail, main, peer, unit, place, tongue, roles: Object.keys(ALL) };
}
