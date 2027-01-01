import { randomBytes } from 'node:crypto';
// With TRAP_COMPACT=1 no mark is shared by the whole network. Each kind of system in
// each part of the group has tokens, a cookie and headers of its own, as if they came
// from different makers. What they look like is drawn from the secret, so nobody has
// to choose it and it is written down nowhere.
//
// A token holds 16 bytes: a number, the session it was handed to, disguised, and a
// signature. So it looks different each time, and still names the session, also on a
// host that it is not for.
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LOOKS = {
  hex: { write: (h) => h, read: (s) => (/^[0-9a-f]{32}$/.test(s) ? s : null), size: 32 },
  uuid: {
    write: (h) => `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20)}`,
    read: (s) => (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s) ? s.replaceAll('-', '') : null), size: 36,
  },
  url: { write: (h) => Buffer.from(h, 'hex').toString('base64url'), read: (s) => (/^[\w-]{22}$/.test(s) ? Buffer.from(s, 'base64url').toString('hex') : null), size: 22 },
  plain: {
    write(h) { let n = BigInt(`0x${h}`), s = ''; for (let i = 0; i < 22; i++) { s = DIGITS[Number(n % 62n)] + s; n /= 62n; } return s; },
    read(s) { if (!/^[0-9A-Za-z]{22}$/.test(s)) return null; let n = 0n; for (const c of s) n = n * 62n + BigInt(DIGITS.indexOf(c)); const h = n.toString(16).padStart(32, '0'); return h.length === 32 ? h : null; }, size: 22,
  },
};
// OWN stands for letters of its own. No prefix of a real product is used: each
// has a length and a check of its own, which a scanner knows and these would fail.
const OWN = null;
const STYLES = {
  git: [['', 'hex'], [OWN, 'plain'], [OWN, 'url']], ci: [['11', 'hex'], ['', 'hex']], vault: [[OWN, 'plain'], ['', 'uuid'], ['', 'plain']],
  metrics: [['', 'plain'], ['', 'url'], [OWN, 'plain']], config: [['', 'uuid']], db: [['', 'plain'], ['', 'url']], store: [['', 'plain'], [OWN, 'plain']],
  idp: [['', 'url'], ['', 'uuid'], [OWN, 'url']], net: [['', 'hex'], [OWN, 'hex']], mail: [['', 'url'], ['', 'plain']], vpn: [['', 'uuid'], ['', 'plain'], [OWN, 'hex']],
  api: [[OWN, 'plain'], [OWN, 'hex'], [OWN, 'url']], pay: [[OWN, 'plain'], ['', 'plain'], [OWN, 'hex']], app: [[OWN, 'hex'], ['', 'uuid'], ['', 'plain']],
};
const OTHER = ['sid', 'session', 'session_id', 'SESSID', 'sess', 'web_session', 'auth_session'];
const COOKIES = { ci: ['JSESSIONID', 'build_session'], git: ['_git_session', 'session_id'], metrics: ['dash_session', 'metrics_sess'], mail: ['webmail_sid', 'SESSID'], idp: ['sso_session', 'auth_sid'], vpn: ['portal_session', 'vpnsid'], db: ['console_sid', 'dbsess'] };
// Written in JavaScript, by what their pages say. The others are products of their own.
const NODE = new Set(['portal', 'api', 'app', 'pay']), GEAR = new Set(['sw', 'ap', 'prn']);

// The headers of a kind of system, as the usual framework for it sends them: a few sets
// each, and a part of the group keeps to one. No product is named, for a scanner would
// then ask for more of it. ID stands for the number of the request.
const ID = Symbol('id'), RUN = Symbol('run'), NOSNIFF = ['X-Content-Type-Options', 'nosniff'], FRAME = ['X-Frame-Options', 'SAMEORIGIN'], DENY = ['X-Frame-Options', 'DENY'];
const cache = (v) => ['Cache-Control', v];
const RAILS = [[FRAME, ['X-XSS-Protection', '0'], NOSNIFF, ['Referrer-Policy', 'strict-origin-when-cross-origin'], cache('no-cache'), ['X-Request-Id', ID], ['X-Runtime', RUN]], [cache('max-age=0, private, must-revalidate'), NOSNIFF, FRAME, ['X-Request-Id', ID], ['X-Runtime', RUN], ['Vary', 'Accept']]];
const JETTY = [[NOSNIFF, ['Expires', 'Thu, 01 Jan 1970 00:00:00 GMT'], cache('no-cache,no-store,must-revalidate'), ['X-Frame-Options', 'sameorigin']], [NOSNIFF, ['Expires', '0'], cache('no-cache,no-store,must-revalidate')]];
const SPRING = [[['Vary', 'Origin'], NOSNIFF, ['X-XSS-Protection', '0'], cache('no-cache, no-store, max-age=0, must-revalidate'), ['Pragma', 'no-cache'], ['Expires', '0'], DENY], [NOSNIFF, cache('no-cache, no-store, max-age=0, must-revalidate'), ['Pragma', 'no-cache'], ['Expires', '0'], ['X-Correlation-Id', ID]]];
const PHP = [[['Expires', 'Thu, 19 Nov 1981 08:52:00 GMT'], cache('no-store, no-cache, must-revalidate'), ['Pragma', 'no-cache']], [['Expires', 'Thu, 19 Nov 1981 08:52:00 GMT'], cache('no-store, no-cache, must-revalidate'), ['Pragma', 'no-cache'], FRAME, ['Content-Language', 'en']]];
const PYTHON = [[DENY, ['Vary', 'Cookie'], NOSNIFF, ['Referrer-Policy', 'same-origin'], ['Cross-Origin-Opener-Policy', 'same-origin'], cache('no-store')], [['Vary', 'Accept, Cookie'], FRAME, cache('private, no-cache')], [['Vary', 'Cookie'], cache('no-store')]];
const GO = [[cache('no-store'), NOSNIFF, ['X-Frame-Options', 'deny'], ['X-XSS-Protection', '1; mode=block']], [['Vary', 'Accept-Encoding'], cache('no-store')], [cache('no-cache')]];
const EXPRESS = [[['X-Powered-By', 'Express'], cache('no-store')], [['X-Powered-By', 'Express'], ['Vary', 'Origin'], ['X-Request-Id', ID], cache('no-store')], [['Content-Security-Policy', "frame-ancestors 'self'"], ['X-DNS-Prefetch-Control', 'off'], FRAME, NOSNIFF, cache('no-store')]];
const BUCKETS = [[['Accept-Ranges', 'bytes'], ['Vary', 'Origin'], ['X-Amz-Request-Id', ID], cache('no-store')], [['X-Amz-Request-Id', ID], NOSNIFF, cache('private, no-store')]];
const HEADERS = { git: RAILS, ci: JETTY, store: BUCKETS, metrics: GO, config: GO, vault: GO, idp: [...SPRING, ...PYTHON], net: PYTHON, mail: PHP, vpn: [...PHP, ...GO], db: [...PYTHON, ...PHP], sw: [[cache('no-cache')]], ap: [[cache('no-cache')]], prn: [[['Pragma', 'no-cache'], cache('no-cache')]] };

// Mixes numbers of 2 x bits, and back: neighbours do not stay neighbours.
export function permutation({ int }, bits) {
  const low = 2 ** bits, f = (v, i, key) => int(low, 'mix', bits, i, v, ...key);
  return {
    on(x, ...key) { let l = Math.floor(x / low), r = x % low; for (let i = 0; i < 4; i++) [l, r] = [r, l ^ f(r, i, key)]; return l * low + r; },
    back(x, ...key) { let l = Math.floor(x / low), r = x % low; for (let i = 3; i >= 0; i--) [l, r] = [r ^ f(l, i, key), l]; return l * low + r; },
  };
}

export function makeTokens(seed, unitOf, kind) {
  const { hex, int, pick, same } = seed;
  const at = (label) => { const role = kind(label); return [unitOf(label), role]; };
  // The interfaces of half of the parts are written in Java.
  const java = (label) => kind(label) === 'api' && (!unitOf(label) || int(2, 'java', unitOf(label)) === 0);
  // Two to four letters. Those of a part are in the names of its buckets and packages;
  // in its tokens each system has others, or one prefix would tie them all together.
  const letters = (...key) => { const s = Array.from({ length: 2 + int(3, ...key) }, (_, i) => pick([...'abcdefghiklmnoprstuvwxz'], ...key, i)).join(''); return ['shr', 'ctk'].includes(s) ? `${s}o` : s; };
  const brand = (label) => letters('brand', unitOf(label));
  function style(label) {
    const [u, role] = at(label), [front, look] = pick(STYLES[role] ?? STYLES.app, 'style', u, role);
    return { front: front ?? letters('front', u, role) + pick(['_', '-', '.'], 'joint', u, role), look: LOOKS[look] };
  }
  // 2 bytes number, 4 session, 10 signature. The disguise of the session hangs on the
  // signature, so that no two tokens start alike. In a UUID two digits of the signature
  // are fixed: it does without them.
  const flip = (sid, n, mac) => ((parseInt(sid, 16) ^ parseInt(hex(8, 'token-mask', n, mac), 16)) >>> 0).toString(16).padStart(8, '0');
  const key = (h) => h.slice(13, 16) + h[17] + h.slice(24);
  function sign(label, sid, n) {
    const m = hex(14, 'token', label, sid, n), draft = `${'0'.repeat(12)}${m.slice(0, 6)}${'0'.repeat(6)}${m.slice(6)}`, k = key(draft);
    return `${n}${flip(sid, n, k)}${m.slice(0, 6)}${hex(6, 'token-ours', n, sid, k)}${m.slice(6)}`;
  }
  // The numbers of guest tokens hold the time they were made, in steps of a quarter of an hour.
  const STEP = 900000, SLOTS = 0x8000, slot = (now) => Math.floor(now / STEP) % SLOTS;
  const shuffle = permutation(seed, 8);
  const number = (x) => shuffle.on(x, 'number').toString(16).padStart(4, '0');
  const put = (label, sid, n) => { const { front, look } = style(label); return front + look.write(sign(label, sid, n)); };
  const write = (label, sid, key) => put(label, sid, number(int(SLOTS, 'account', label, sid, ...key)));
  const guest = (label, sid, now) => put(label, sid, number(SLOTS + slot(now)));
  // The session of any token of ours, whichever host it is for, or null.
  function whose(token) {
    if (typeof token !== 'string' || token.length > 60) return null;
    for (const look of Object.values(LOOKS)) {
      if (token.length < look.size || !/^(?:[a-z0-9]{1,6}[_.-]?)?$/.test(token.slice(0, -look.size))) continue;
      const h = look.read(token.slice(-look.size));
      if (!h) continue;
      const n = h.slice(0, 4), sid = flip(h.slice(4, 12), n, key(h));
      if (same(h.slice(18, 24), hex(6, 'token-ours', n, sid, key(h)))) return { sid, n };
    }
    return null;
  }
  // The session, when it is a token for this host. A guest token holds for a day.
  function read(label, token, now) {
    const w = whose(token);
    if (!w || !same(String(token), put(label, w.sid, w.n))) return null;
    const x = shuffle.back(parseInt(w.n, 16), 'number');
    return now && x >= SLOTS && (slot(now) - (x - SLOTS) + SLOTS) % SLOTS > 86400e3 / STEP ? null : w.sid;
  }
  const ours = (token) => !!whose(token);
  // A cookie has the same parts, but a new number every time. Switches set none.
  const cookieOf = (label) => { const [u, role] = at(label); return GEAR.has(role) ? null : { name: pick(COOKIES[role] ?? OTHER, 'cookie-name', u, role), look: pick(['hex', 'HEX', 'url'], 'cookie-look', u, role), end: pick(['; Path=/; HttpOnly', '; Path=/; HttpOnly; SameSite=Lax', '; path=/; secure; HttpOnly', '; Path=/; HttpOnly; SameSite=Strict'], 'cookie-end', u, role) }; };
  const cookieMask = (salt) => parseInt(hex(8, 'cookie-mask', salt), 16);
  const turn = (v, salt) => ((parseInt(v, 16) ^ cookieMask(salt)) >>> 0).toString(16).padStart(8, '0');
  const mac = (head) => hex(18, 'cookie', head);
  function issue(label, sid) {
    const c = cookieOf(label);
    if (!c) return null;
    const salt = randomBytes(3).toString('hex'), head = salt + turn(sid, salt), h = head + mac(head);
    return `${c.name}=${c.look === 'HEX' ? h.toUpperCase() : LOOKS[c.look].write(h)}${c.end}`;
  }
  // Whatever its name is: the value says that it is ours.
  function session(header) {
    for (const part of String(header || '').split(/;\s*/).slice(0, 40)) {
      const v = part.slice(part.indexOf('=') + 1);
      if (v.length > 40) continue;
      for (const look of [LOOKS.hex, LOOKS.url]) {
        const h = look.read(look === LOOKS.hex && /^[0-9A-F]{32}$/.test(v) ? v.toLowerCase() : v);
        if (!h) continue;
        const head = h.slice(0, 14), want = head + mac(head);
        if (same(look.write(want), look.write(h))) return turn(head.slice(6), head.slice(0, 6));
      }
    }
    return null;
  }
  function headers(label, id) {
    const [u, role] = at(label), set = java(label) ? SPRING : HEADERS[role] ?? EXPRESS;
    return Object.fromEntries(pick(set, 'headers', u, role).map(([k, v]) => [k, v === ID ? id : v === RUN ? (0.008 + Math.random() ** 3 * 0.2).toFixed(6) : v]));
  }
  // Search engines stay away from every page. Half of the systems say so in the page.
  const inPage = (label) => int(2, 'noindex', ...at(label)) === 0;
  return { headers, inPage, write, guest, read, ours, whose: (token) => whose(token)?.sid ?? null, brand, issue, session, node: (label) => NODE.has(kind(label)) && !java(label) };
}
