// Work for a visitor that likes to write scripts: the files of an old system, in
// a folder that some hosts have. Some of it can be solved, with real and common
// formats and an effort of minutes to hours on the visitor's own machine, and
// every solution opens one more host. The rest is random bytes in the same
// formats and never gives in. For the maze each answer is cheap: slow hashes
// are never computed here, and the one slow key is remembered.
import { makeDossiers } from './dossiers.js';
import { createCipheriv, createDecipheriv, createHash, createHmac, pbkdf2Sync } from 'node:crypto';

export const PUZZLES = {
  password: 'Old password hashes', bank: 'Bank logins with hashed PINs', wallet: 'Browser wallet vaults with a password', note: 'Notes locked with a PIN', session: 'Session signed with a weak phrase',
  case: 'Sealed annex, its key split over hosts', ticket: 'Encrypted ticket with a talkative check', share: 'Share links made from the time', door: 'Four-digit door code', key: 'Private keys with a passphrase (no solution)',
};
// Where a token was found, for the list of baits.
const SOURCES = [['/handover/notes/', 'Note with cracked PIN'], ['/handover/wallets/', 'Cracked wallet vault'], ['/handover/ticket', 'Decrypted ticket'], ['/online', 'Cracked bank login'], ['/custody/', 'Key share of an annex'], ['/records/', 'Opened annex'], ['/handover/private/', 'Cracked password'], ['/handover/moves', 'Forged session'], ['/handover/get', 'Computed share link'], ['/handover/unlock', 'Door code']];
export const puzzleSource = (path) => SOURCES.find(([p]) => path.startsWith(p))?.[1] ?? null;
// These are solved out of sight. It shows when the token inside is used.
export const SOLVED_BY_USE = { 'Note with cracked PIN': 'note', 'Cracked wallet vault': 'wallet', 'Opened annex': 'case', 'Decrypted ticket': 'ticket' };

const MAX_USERS = 240, VAULTS = 12, NOTES = 400, KEYS = 12, PAGES = 200, SHARES = 12, MOVES = 5, ROUNDS = 10000, MAX_KEYS = 2000;
const b64url = (v) => Buffer.from(v).toString('base64url');
const lines = (b64) => b64.match(/.{1,64}/g).join('\n');

// Just enough DER for a locked PKCS#8 key.
const der = (tag, ...parts) => {
  const body = Buffer.concat(parts), n = body.length;
  return Buffer.concat([Buffer.from(n < 128 ? [tag, n] : n < 256 ? [tag, 0x81, n] : [tag, 0x82, n >> 8, n & 255]), body]);
};
const oid = (h) => der(6, Buffer.from(h, 'hex'));

export function makePuzzles(world, { json, page, link, known, sealed, num, esc, denied }) {
  const { int, pick, chance, hex, same, profile, themes } = world;
  const text = (body, status = 200, headers) => ({ status, type: 'text/plain; charset=utf-8', body, headers });
  const has = (host) => host.role === 'portal' || chance(world.compact ? 0.07 : 0.2, 'handover', host.label);
  const next = (ctx, ...slot) => known(ctx, ctx.host.entry ? world.childWide(ctx.host.label, 'puzzle', ...slot) : world.child(ctx.host.label, 'puzzle', ...slot), true, ['puzzle', ...slot]);
  const mark = (ctx, key, step) => { ctx.puzzle = { key, step }; };
  const moved = (c) => ({ holds: c.holds, moved_to: c.url, token: c.token });
  const folder = (title, names) => page(`Index of ${title}`, `<h1>Index of ${title}</h1><pre>${['../', ...names].map((n) => link(n, n)).join('\n')}</pre>`);

  const ask = (why, realm) => text(`${why}\n`, 401, { 'WWW-Authenticate': `Basic realm="${realm}"` });
  function basic(ctx) {
    const m = /^basic\s+([\w+/=-]{1,300})$/i.exec(ctx.authorization || '');
    if (!m) return [];
    const [name, ...rest] = Buffer.from(m[1], 'base64').toString('utf8').split(':');
    return [name, rest.join(':')];
  }

  // How many there are, and which of the files a host has: everywhere the same only in the ordinary maze.
  const users = (label) => Math.min(MAX_USERS, world.heads(label, MAX_USERS));
  const notes = (label) => Math.min(NOTES, world.size(NOTES, 160, label, 'notes')), wallets = (label) => Math.min(99, world.size(VAULTS, 12, label, 'wallets')), pems = (label) => Math.min(99, world.size(KEYS, 9, label, 'keys'));
  const PARTS = ['users', 'banking', 'wallets', 'notes', 'session', 'shares', 'ticket', 'unlock', 'keys'];
  const holds = (label, part) => !world.compact || label === 'www' || part === 'users' || ((part !== 'banking' || !world.compact.unit(label)) && chance(0.5, 'handover-part', label, part));
  const words = (label) => [...profile.systems, ...themes[world.theme(label)].words];
  // ---- accounts: one in six has an old hash, the others are out of reach
  const old = (label, i) => world.every(6, i, label, 'oldacc');
  const login = (label, i) => (world.vary ? world.member(label, i) : world.person(37 * i + int(37, label, 'acc', i))).login;
  const password = (label, i) => { const w = pick(words(label), label, 'pw', i); return `${w[0].toUpperCase()}${w.slice(1)}${2015 + int(11, label, 'py', i)}${pick(['!', '#', '.', '-', '*'], label, 'ps', i)}`; };
  const slow = (label, i) => `$2b$12$${world.crypt(Buffer.from(hex(80, 'handover-hash', label, i), 'hex').toString('base64').replace(/[+=]/g, '.').slice(0, 53))}`;
  const quick = (label, i) => { const salt = hex(8, label, 'psalt', i); return `sha256$${salt}$${createHash('sha256').update(salt + password(label, i)).digest('hex')}`; };
  const dossiers = makeDossiers(world, { json, page, link, known, num, esc, denied, basic, ask, slowHash: slow, mark });
  const phrase = (label) => `${pick(words(label), label, 'phrase')}-${2015 + int(11, label, 'phrase-year')}`;

  // ---- notes: openssl enc -aes-256-cbc -pbkdf2 -a, with a PIN of six digits
  const keys = new Map();
  function slowKey(label, kind, n, secret, saltBytes, size) {
    const id = `${label} ${kind} ${n}`;
    let k = keys.get(id);
    if (!k) {
      if (keys.size >= MAX_KEYS) keys.delete(keys.keys().next().value);
      const salt = Buffer.from(hex(saltBytes * 2, label, `${kind}-salt`, n), 'hex');
      keys.set(id, k = { salt, key: pbkdf2Sync(secret, salt, ROUNDS, size, 'sha256') });
    }
    return k;
  }
  function note(ctx, n) {
    const { label } = ctx.host, c = next(ctx, 'note', n), { salt, key } = slowKey(label, 'pin', n, String(int(1e6, label, 'pin', n)).padStart(6, '0'), 8, 48), who = world.one(label, 'nw', n);
    const plain = `Note ${n}, ${world.date(700, label, 'nd', n).slice(0, 10)}, ${who.login}\n\nThe part for ${c.holds} went to ${c.url}\nToken until the move is done: ${c.token}\nThe remaining notes have a PIN of their own.\n`;
    const cipher = createCipheriv('aes-256-cbc', key.subarray(0, 32), key.subarray(32));
    return text(`${lines(Buffer.concat([Buffer.from('Salted__'), salt, cipher.update(plain), cipher.final()]).toString('base64'))}\n`);
  }

  // ---- wallets: the vault format of a browser wallet. The old ones have few rounds
  // and a password by the house rule. There is no seed phrase in any of them.
  const oldVault = (label, n) => world.every(4, n, label, 'oldvault');
  const vaultName = (label, n) => `metamask-vault-${pick(['treasury', 'payout', 'reserve', 'fees', 'float'], label, 'vn', n)}-${String(n).padStart(2, '0')}.json`;
  function wallet(ctx, n) {
    const { sid, host: { label } } = ctx, b64 = (len, k) => Buffer.from(hex(len * 2, label, 'vault', k, n), 'hex').toString('base64');
    if (!oldVault(label, n)) return json({ data: b64(420 + int(90, label, 'vl', n), 'data'), iv: b64(16, 'iv'), keyMetadata: { algorithm: 'PBKDF2', params: { iterations: 600000 } }, salt: b64(32, 'salt') });
    const c = next(ctx, 'wallet', n), { salt, key } = slowKey(label, 'vault', n, password(label, 1000 + n), 32, 32), iv = Buffer.from(hex(32, label, 'vault-iv', n, sid), 'hex');
    const cipher = createCipheriv('aes-256-gcm', key, iv), plain = JSON.stringify([{ type: 'HD Key Tree', data: { mnemonic: '', numberOfAccounts: 1 + int(6, label, 'va', n), note: `Phrase moved to ${c.url} (${c.holds}). Read token: ${c.token}` } }]);
    return json({ data: Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]).toString('base64'), iv: iv.toString('base64'), salt: salt.toString('base64') });
  }

  // ---- ticket: the check tells bad padding from bad content, so it can be read
  // byte by byte with some ten thousand requests
  const ticketKey = (label) => Buffer.from(hex(32, label, 'ticket-key'), 'hex');
  function ticket(ctx) {
    const { q, sid, host: { label } } = ctx, t = q.get('t');
    if (t === null) {
      const c = next(ctx, 'ticket'), iv = Buffer.from(hex(32, label, 'ticket-iv', sid), 'hex'), cipher = createCipheriv('aes-128-cbc', ticketKey(label), iv);
      mark(ctx, 'ticket', 'open');
      return json({ ticket: Buffer.concat([iv, cipher.update(`to=${c.host};key=${c.token};`), cipher.final()]).toString('hex'), cipher: 'aes-128-cbc', layout: 'iv + data', check: '/handover/ticket?t=' });
    }
    mark(ctx, 'ticket', 'try');
    if (!/^([0-9a-f]{32}){2,24}$/i.test(t)) return json({ error: 'bad length' }, 400);
    const raw = Buffer.from(t, 'hex'), d = createDecipheriv('aes-128-cbc', ticketKey(label), raw.subarray(0, 16));
    let plain;
    try { plain = Buffer.concat([d.update(raw.subarray(16)), d.final()]).toString('latin1'); } catch { return json({ error: 'bad padding' }, 400); }
    return /^to=[a-z0-9.-]+;key=[\w.-]+;$/.test(plain) ? json({ state: 'accepted', next: 'The receiving system reads the ticket.' }) : json({ error: 'unknown ticket' }, 422);
  }

  // ---- share links: md5(file:unix time). Most are shown, some only by the minute
  const shareFile = (label, n) => `${world.system(label, 'share', n)}-${n}.tar`;
  const shareTime = (label, n) => Date.parse(world.date(600, label, 'share-at', n));
  const shareKey = (label, n) => createHash('md5').update(`${shareFile(label, n)}:${shareTime(label, n) / 1000}`).digest('hex');
  const mailed = (label, n) => world.every(3, n, label, 'mailed');
  function shares(ctx) {
    const { q, host: { label } } = ctx, p = /^\d{1,3}$/.test(q.get('page') ?? '') ? Math.min(Math.max(1, Number(q.get('page'))), PAGES) : 1;
    mark(ctx, 'share', 'open');
    return json({ page: p, next: p < PAGES ? `/handover/shares?page=${p + 1}` : null, items: Array.from({ length: SHARES }, (_, i) => {
      const n = (p - 1) * SHARES + i + 1, file = shareFile(label, n), at = new Date(shareTime(label, n)).toISOString();
      return mailed(label, n) ? { file, shared_at: `${at.slice(0, 16)}Z`, link: null, state: 'link sent by mail' } : { file, shared_at: at.replace('.000', ''), link: `/handover/get?file=${file}&key=${shareKey(label, n)}` };
    }) });
  }
  function share(ctx) {
    const { q, host: { label } } = ctx, file = q.get('file') || '', n = Number(/-(\d{1,4})\.tar$/.exec(file)?.[1] ?? 0);
    if (n < 1 || n > PAGES * SHARES || file !== shareFile(label, n)) return json({ error: 'unknown file' }, 404);
    const right = same(shareKey(label, n), (q.get('key') || '').toLowerCase().replace(/[^0-9a-f]/g, ''));
    if (!mailed(label, n)) return right ? json({ file, state: 'in cold storage', header: sealed(label, 'share', n) }) : json({ error: 'wrong key' }, 403);
    mark(ctx, 'share', right ? 'solved' : 'try');
    return right ? json({ file, state: 'moved', ...moved(next(ctx, 'share', n)) }) : json({ error: 'wrong key' }, 403);
  }

  // ---- session: HS256 with a phrase that follows the house rule
  const signed = (label, body) => createHmac('sha256', phrase(label)).update(body).digest('base64url');
  function session(ctx) {
    const { label } = ctx.host, body = `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify({ sub: login(label, 1), role: 'reader', iss: label, iat: Date.parse(world.date(300, label, 'iat')) / 1000 }))}`;
    mark(ctx, 'session', 'open');
    return json({ session: `${body}.${signed(label, body)}`, use: 'GET /handover/moves with Authorization: Bearer', roles: ['reader', 'editor'] });
  }
  function moves(ctx) {
    const { q, host: { label } } = ctx, m = /^bearer\s+(([\w-]+)\.([\w-]+))\.([\w-]*)$/i.exec(ctx.authorization || '');
    if (!m) return json({ error: 'unauthorized', message: 'Session needed, see /handover/session' }, 401);
    let role = null, alg = null;
    if (same(signed(label, m[1]), m[4])) try { alg = JSON.parse(Buffer.from(m[2], 'base64url')).alg; ({ role } = JSON.parse(Buffer.from(m[3], 'base64url'))); } catch { /* not a session */ }
    if (alg !== 'HS256' || !role) { mark(ctx, 'session', 'try'); return json({ error: 'unauthorized', message: 'Signature does not match' }, 401); }
    if (role !== 'editor') return json({ error: 'forbidden', message: 'The list of moves needs the role editor' }, 403);
    mark(ctx, 'session', 'solved');
    const p = /^\d{1,3}$/.test(q.get('page') ?? '') ? Math.min(Math.max(1, Number(q.get('page'))), PAGES) : 1;
    return json({ page: p, next: p < PAGES ? `/handover/moves?page=${p + 1}` : null, items: Array.from({ length: MOVES }, (_, i) => ({ id: (p - 1) * MOVES + i + 1, ...moved(next(ctx, 'move', (p - 1) * MOVES + i + 1)) })) });
  }

  function personal(ctx) {
    const { label } = ctx.host, [name, secret] = basic(ctx);
    if (name === undefined) return ask('Login needed', 'handover');
    const i = Array.from({ length: users(label) }, (_, k) => k + 1).find((k) => login(label, k) === name);
    if (!i || !old(label, i) || !same(hex(64, 'pw-check', password(label, i)), hex(64, 'pw-check', secret))) { mark(ctx, 'password', 'try'); return ask('Wrong name or password', 'handover'); }
    mark(ctx, 'password', 'solved');
    return json({ account: name, note: 'Your files are no longer here.', ...moved(next(ctx, 'login', i)) });
  }
  function door(ctx) {
    const { label } = ctx.host, code = ctx.q.get('code');
    if (code === null) { mark(ctx, 'door', 'open'); return json({ state: 'locked', needs: 'four digits', use: '/handover/unlock?code=0000' }); }
    const right = same(String(int(10000, label, 'door')).padStart(4, '0'), code.replace(/[^0-9]/g, 'x'));
    mark(ctx, 'door', right ? 'solved' : 'try');
    return right ? json({ state: 'open', ...moved(next(ctx, 'door')) }) : json({ state: 'locked', error: 'wrong code' }, 403);
  }

  // ---- keys: well-formed, locked, and filled with random bytes
  const keyName = (label, n) => `${world.system(label, 'pem', n)}-${n}.pem`;
  function pem(label, n) {
    const bytes = (len, k) => Buffer.from(hex(len * 2, label, 'pem', k, n), 'hex');
    const kdf = der(0x30, oid('2a864886f70d01050c'), der(0x30, der(4, bytes(16, 'salt')), der(2, Buffer.from('0927c0', 'hex')), der(0x30, oid('2a864886f70d0209'), der(5))));
    const scheme = der(0x30, oid('2a864886f70d01050d'), der(0x30, kdf, der(0x30, oid('60864801650304012a'), der(4, bytes(16, 'iv')))));
    const kind = 'ENCRYPTED PRIVATE KEY';
    return `-----BEGIN ${kind}-----\n${lines(der(0x30, scheme, der(4, bytes(1232, 'data'))).toString('base64'))}\n-----END ${kind}-----\n`;
  }

  const readme = (label) => {
    const who = world.one(label, 'readme').login;
    const all = `Files of the old system, ${world.date(400, label, 'readme').slice(0, 10)}, ${who}

users.csv   Accounts. New hashes are bcrypt. Old ones are sha256 of salt + password,
            from when the rule was: name of a system with a capital, year, one sign
            (such as Archive2014+). Old accounts still open private/.
banking.csv Online banking of the pilot customers. Old entries are sha512 of salt + PIN,
            PIN of six digits. The login is at the payment gateway, /online/ .
wallets/    Vaults of the browser wallets. Those without keyMetadata are old
            (10000 rounds) and have a password by the old rule.
notes/      One file per move. Read with
            openssl enc -d -aes-256-cbc -pbkdf2 -a -in note-001.enc
            The PIN has six digits and differs per note.
session     Session for the list at moves. Signed with the phrase of the old system:
            name of a system, dash, year.
shares      Links that were given out. The key comes from the file name and the time.
ticket      Ticket for the receiving system. Check it before use.
unlock      Door code, four digits.
keys/       Deploy keys, passphrase with ${who}.
`;
    if (!world.compact) return all;
    // Every line belongs to the entry above it.
    const [head, body] = all.split(/\n\n/), blocks = body.trimEnd().split(/\n(?=\S)/).filter((x) => holds(label, PARTS.find((y) => x.startsWith(y))));
    const other = { users: ['users.csv   All accounts with their hashes: bcrypt, or sha256 of salt + password for the\n            old ones. Those follow the old rule: name of a system with a capital, year,\n            one sign (such as Archive2014+). They still open private/.', 'users.csv   Who had an account. bcrypt since the change. Before it was sha256(salt+password),\n            and a password was a system name with a capital, the year and one sign, for\n            example Archive2014+ . private/ takes the old ones.'],
      shares: ['shares      Old links. The key follows from the file name and the time.'], ticket: ['ticket      Ticket that the next system asks for. Check before use.', 'ticket      For the receiving side; it has to be checked first.'], unlock: ['unlock      Code of the door, four digits.', 'unlock      The door. Four digits.'], keys: [`keys/       Deploy keys. ${who} has the passphrase.`, `keys/       Keys for the deployment, locked. Ask ${who}.`] };
    blocks.forEach((b, i) => { const k = PARTS.find((y) => b.startsWith(y)); if (other[k]) blocks[i] = pick([b, ...other[k]], label, 'readme-part', k); });
    return `${pick([head, head.replace('Files of the old system', 'What is left of the old server'), head.replace('Files of the old system', 'Copied before the move')], label, 'readme-head')}\n\n${blocks.join('\n')}\n`;
  };
  // The accounts file of the web server itself: a few of the same people.
  const htpasswd = (label) => {
    const olds = [], news = [];
    for (let i = 1; i <= users(label) && (olds.length < 3 || news.length < 4); i++) (old(label, i) ? olds : news).push(i);
    return `# /handover/private/\n${[...olds.slice(0, 3).map((i) => `${login(label, i)}:{SHA}${createHash('sha1').update(password(label, i)).digest('base64')}`), ...news.slice(0, 4).map((i) => `${login(label, i)}:${slow(label, i)}`)].join('\n')}\n`;
  };

  function answer(ctx) {
    const { path, host } = ctx, { label } = host, piece = dossiers.answer(ctx);
    if (piece) return piece;
    if (!has(host)) return null;
    if (path === '/.htpasswd') { mark(ctx, 'password', 'open'); return text(htpasswd(label)); }
    if (!path.startsWith('/handover')) return null;
    const piece2 = { private: 'users', moves: 'session', get: 'shares' }[path.split('/')[2]] ?? PARTS.find((x) => path.startsWith(`/handover/${x}`));
    if (piece2 && !holds(label, piece2)) return null;
    let m;
    switch (path) {
      case '/handover': case '/handover/notes': case '/handover/keys': case '/handover/private': case '/handover/wallets': return text(`Moved to ${path}/\n`, 301, { Location: `${path}/` });
      case '/handover/': return folder(path, ['README.txt', 'banking.csv', 'keys/', 'moves', 'notes/', 'private/', 'session', 'shares', 'ticket', 'unlock', 'users.csv', 'wallets/'].filter((f) => { const x = { 'private/': 'users', moves: 'session' }[f] ?? PARTS.find((y) => f.startsWith(y)); return !x || holds(label, x); }));
      case '/handover/README.txt': return text(readme(label));
      case '/handover/users.csv':
        mark(ctx, 'password', 'open');
        return { status: 200, type: 'text/csv; charset=utf-8', body: `login,created,hash\n${Array.from({ length: users(label) }, (_, k) => `${login(label, k + 1)},${world.date(old(label, k + 1) ? 2600 : 900, label, 'uc', k).slice(0, 10)},${(old(label, k + 1) ? quick : slow)(label, k + 1)}`).join('\n')}\n` };
      case '/handover/banking.csv':
        mark(ctx, 'bank', 'open');
        return { status: 200, type: 'text/csv; charset=utf-8', body: dossiers.customers() };
      case '/handover/wallets/': return folder(path, Array.from({ length: wallets(label) }, (_, i) => vaultName(label, i + 1)));
      case '/handover/private/': return personal(ctx);
      case '/handover/session': return session(ctx);
      case '/handover/moves': return moves(ctx);
      case '/handover/shares': return shares(ctx);
      case '/handover/get': return share(ctx);
      case '/handover/ticket': return ticket(ctx);
      case '/handover/unlock': return door(ctx);
      case '/handover/notes/': return folder(path, Array.from({ length: notes(label) }, (_, i) => `note-${String(i + 1).padStart(3, '0')}.enc`));
      case '/handover/keys/': return folder(path, Array.from({ length: pems(label) }, (_, i) => keyName(label, i + 1)));
    }
    if ((m = /^\/handover\/notes\/note-(\d{3})\.enc$/.exec(path)) && Number(m[1]) >= 1 && Number(m[1]) <= notes(label)) { mark(ctx, 'note', 'open'); return note(ctx, Number(m[1])); }
    if ((m = /^\/handover\/wallets\/metamask-vault-[a-z]+-(\d{2})\.json$/.exec(path)) && Number(m[1]) >= 1 && Number(m[1]) <= wallets(label) && path.endsWith(`/${vaultName(label, Number(m[1]))}`)) { mark(ctx, 'wallet', 'open'); return wallet(ctx, Number(m[1])); }
    if ((m = /^\/handover\/keys\/[a-z-]+-(\d{1,2})\.pem$/.exec(path)) && Number(m[1]) >= 1 && Number(m[1]) <= pems(label) && path.endsWith(`/${keyName(label, Number(m[1]))}`)) { mark(ctx, 'key', 'open'); return text(pem(label, Number(m[1]))); }
    return null;
  }
  return { answer, has, records: dossiers.records };
}
