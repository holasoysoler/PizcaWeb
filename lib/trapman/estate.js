// The rest of the company: an inventory of tens of thousands of hosts, and the
// systems an intruder hopes for. The rules of services.js hold here too: numbers
// are masked, hashes and files are random bytes, nobody becomes an administrator.
// Hosts are named and never given an IP address: a made-up private address could
// be a real machine on the network of whoever runs this.
import { NET_ROLES, SITES } from './world.js';
import { createPrivateKey, createPublicKey } from 'node:crypto';
import { GEAR } from './company.js';
import { AFFAIRS } from './letters.js';
import { plain as fold } from './variety.js';
import { makeMailbag } from './mailbag.js';

const DEVICES = NET_ROLES.length * SITES.length * 168;
const USERS = 4180, SERVICE_ACCOUNTS = 2600, MAILBOXES = 4180, MESSAGES = 900, PAYOUTS = 60000, PROFILES = 1800, ROWS = 250000;

export function makeEstate(world, { json, page, link, list, num, notFound, denied, known, sealed }) {
  const { int, pick, chance, hex, profile: P } = world;
  const TOPICS = [
    { key: 'access', words: ['password', 'token', 'credential', 'credentials', 'login', 'secret', 'access'], subject: ['Access for the weekend shift', 'Token for the read replica', 'Login does not work since Monday'] },
    { key: 'payments', words: ['payment', 'payout', 'invoice', 'iban', 'card', 'cards', 'bank'], subject: ['Payout batch on hold', 'Card settlement differs again', 'Second approver needed today'] },
    { key: 'wallet', words: ['wallet', 'crypto', 'bitcoin', 'btc', 'key', 'seed', 'treasury'], subject: ['Treasury wallet: share rotation', 'Cold wallet move, step 3', 'Who holds the second share?'] },
    { key: 'people', words: ['payroll', 'salary', 'hr', 'contract', 'bonus'], subject: ['Salary run, corrections', P.people, 'Bonus list, please check'] },
    { key: 'systems', words: ['server', 'vpn', 'backup', 'admin', 'root', 'ssh', 'database', 'domain'], subject: ['Old server still running', 'Backup restored to the wrong place', 'VPN profile for the new site'] },
    { key: 'ordinary', ...P.daily },
  ];
  const person = (...key) => world.one(...key), V = world.vary;
  const staff = (label, n) => world.member(label, n, label, 'user', n), heads = (label) => world.heads(label, USERS), of = (part) => (label) => Math.max(10, Math.round(heads(label) * part));
  const accounts = V ? of(0.12) : () => SERVICE_ACCOUNTS, profiles = (label) => (V ? access(label).length : PROFILES);
  const messages = (label, box) => world.size(MESSAGES, 260, label, 'box', box), payouts = (label) => world.size(PAYOUTS, 14000, label, 'payouts');
  const lead = (ctx, slot) => known(ctx, world.childWide(ctx.host.label, ...slot), true, slot);
  const pointer = (ctx, slot) => known(ctx, world.childWide(ctx.host.label, ...slot), false, slot);
  const pager = (ctx, total, size, base, extra = '') => {
    const last = Math.max(1, Math.ceil(total / size)), p = Math.max(1, num(ctx.q.get('page'), 1, last));
    return { p, from: (p - 1) * size, count: Math.min(size, Math.max(0, total - (p - 1) * size)), head: { page: p, total, next: p < last ? `${base}?page=${p + 1}${extra}` : null } };
  };
  const range = (from, count, make) => Array.from({ length: count }, (_, i) => make(from + i));
  const front = (title, text, paths) => page(title, `<h1>${title}</h1><p>${text}</p>${list(paths.map((p) => link(p, p)))}`);

  // ---- network inventory ---------------------------------------------------
  // The number of a device holds its role and site, so filters need no search.
  function device(label, n) {
    const role = NET_ROLES[n % NET_ROLES.length], site = SITES[Math.floor(n / NET_ROLES.length) % SITES.length];
    const k = Math.floor(n / (NET_ROLES.length * SITES.length));
    const nonce = ((k * 1597 + int(4096, 'device', label, role, site[0])) % 4096).toString(16).padStart(3, '0');
    return { role, site, name: world.makeLabel(role, site[0], nonce) };
  }
  function net(ctx) {
    const { path, q, host: { label } } = ctx;
    if (world.compact) return small(ctx);
    if (path === '/') return front('Network inventory', `${DEVICES.toLocaleString('en')} devices at ${SITES.length} sites.`, ['/api/sites', '/api/devices', '/api/segments']);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Inventory token required');
    if (path === '/api/sites') return json({ total: SITES.length, items: SITES.map(([code, city]) => ({ code, city, kind: pick(P.sites, label, 'kind', code), devices: DEVICES / SITES.length, href: `/api/devices?site=${code}` })) });
    if (path === '/api/segments') return json({ items: SITES.flatMap(([code]) => ['office', 'servers', 'payments', 'management'].map((zone) => ({ name: `${code}-${zone}`, zone, isolated: zone === 'payments' || zone === 'management', reached_through: pointer(ctx, ['segment', code, zone]).host }))) });
    const show = (n) => {
      const d = device(label, n), k = known(ctx, d.name, false);
      return { id: n + 1, name: k.host, site: d.site[1], role: d.role, holds: k.holds, criticality: pick(['low', 'medium', 'high', 'critical'], label, 'crit', n), owner: person(label, 'owner', n).login, patched_at: world.latest(ctx, 500, label, 'patch', n), href: `/api/devices/${n + 1}` };
    };
    if (path === '/api/devices') {
      const R = NET_ROLES.length, S = SITES.length, role = NET_ROLES.indexOf(q.get('role')), site = SITES.findIndex(([c]) => c === q.get('site'));
      if ((q.get('role') && role < 0) || (q.get('site') && site < 0)) return json({ page: 1, total: 0, next: null, roles: NET_ROLES, items: [] });
      const total = DEVICES / (role < 0 ? 1 : R) / (site < 0 ? 1 : S);
      const at = (i) => { const r = role < 0 ? i % R : role; let x = role < 0 ? Math.floor(i / R) : i; const s = site < 0 ? x % S : site; if (site < 0) x = Math.floor(x / S); return x * R * S + s * R + r; };
      const pg = pager(ctx, total, 25, path, `${role < 0 ? '' : `&role=${NET_ROLES[role]}`}${site < 0 ? '' : `&site=${SITES[site][0]}`}`);
      return json({ ...pg.head, roles: NET_ROLES, items: range(pg.from, pg.count, (i) => show(at(i))) });
    }
    const m = /^\/api\/devices\/(\d{1,6})$/.exec(path), n = m ? Number(m[1]) - 1 : -1;
    if (n < 0 || n >= DEVICES) return notFound(ctx);
    const d = device(label, n), open = n % 4 === int(4, label, 'open'), k = known(ctx, d.name, open, ['device', n]);
    return json({ ...show(n), url: k.url, ...(open ? { access: { type: 'bearer', token: k.token, note: 'Monitoring account, read only' } } : { access: { type: 'handover', document: `svc-${d.name}` } }), depends_on: [0, 1].map((i) => pointer(ctx, ['dep', n, i]).host) });
  }

  // The same for a company of real size: every machine of this part of it.
  function small(ctx) {
    const { path, q, host: { label } } = ctx, sites = world.sites(label), all = [...world.compact.machines(label), ...(world.compact.unit(label) ? [] : [...world.hooks.opened].map(([name, o], i) => ({ name, role: o.role, site: sites[i % 2][0] })))], { roles } = world.compact;
    if (path === '/') return front('Network inventory', `${all.length} devices at ${sites.length === 1 ? 'one site' : `${sites.length} sites`}.`, ['/api/sites', '/api/devices', '/api/segments']);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Inventory token required');
    if (path === '/api/sites') return json({ total: sites.length, items: sites.map(([code, city]) => ({ code, city, kind: pick(P.sites, label, 'kind', code), devices: all.filter((d) => d.site === code).length, href: `/api/devices?site=${code}` })) });
    if (path === '/api/segments') return json({ items: sites.flatMap(([code]) => ['office', 'servers', 'payments', 'management'].map((zone) => ({ name: `${code}-${zone}`, zone, isolated: zone === 'payments' || zone === 'management', reached_through: pointer(ctx, ['segment', code, zone]).host }))) });
    const show = (d) => {
      const n = all.indexOf(d), k = known(ctx, d.name, false), city = sites.find(([c]) => c === d.site)[1];
      return { id: n + 1, name: k.host, site: city, role: d.role, holds: GEAR[d.role] ? GEAR[d.role].toLowerCase() : d.role === 'app' ? 'application server' : k.holds, criticality: V.critical(d.role, d.name), owner: V.ownerOf(d.name).login, patched_at: V.patched(d.name, Math.max(ctx.now ?? world.epoch, world.epoch)), href: `/api/devices/${n + 1}` };
    };
    if (path === '/api/devices') {
      const role = q.get('role'), site = q.get('site'), list = all.filter((d) => (!role || d.role === role) && (!site || d.site === site));
      if (!list.length) return json({ page: 1, total: 0, next: null, roles, items: [] });
      const pg = pager(ctx, list.length, 25, path, `${role ? `&role=${role}` : ''}${site ? `&site=${site}` : ''}`);
      return json({ ...pg.head, roles, items: list.slice(pg.from, pg.from + pg.count).map(show) });
    }
    const m = /^\/api\/devices\/(\d{1,6})$/.exec(path), d = m && all[Number(m[1]) - 1];
    if (!d) return notFound(ctx);
    // Everything hangs on a switch at the same site, if there is one.
    const uplink = (x) => { const near = all.filter((y) => y.role === 'sw' && y.site === x.site && y.name !== x.name).map((y) => y.name).sort(), l = near.length ? pick(near, 'uplink', x.name) : null; return l && known(ctx, l, false).host; };
    const n = Number(m[1]) - 1, body = show(d);
    if (GEAR[d.role]) return json({ ...body, access: { type: 'none', note: 'Management network only' }, connected_to: uplink(d) });
    const open = int(4, label, 'open', n) === 0, k = known(ctx, d.name, open, ['device', n]);
    return json({ ...body, url: k.url, access: open ? { type: 'bearer', token: k.token, note: 'Monitoring account, read only' } : { type: 'handover', document: `svc-${d.name}` }, depends_on: [0, 1].map((i) => pointer(ctx, ['dep', n, i]).host) });
  }
  // An ordinary application: a status page, and what it talks to.
  function app(ctx) {
    const { path, host: { label } } = ctx;
    if (path === '/' || path === '/api/status') return json({ service: world.system(label, 'app'), host: label, status: 'ok', version: V ? V.release(label) : `${1 + int(6, label, 'v1')}.${int(20, label, 'v2')}.${int(9, label, 'v3')}`, started_at: world.latest(ctx, 40, label, 'up'), resources: ['/api/status', '/api/upstreams'] });
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Service token required');
    if (path !== '/api/upstreams') return notFound(ctx);
    return json({ items: range(0, 3, (i) => { const open = i === int(3, label, 'up-open'), c = known(ctx, world.childWide(label, 'up', i), open, ['up', i]); return { name: world.system(label, 'upn', i), url: c.url, holds: c.holds, state: pick(['up', 'up', 'slow'], label, 'ups', i), auth: open ? { type: 'bearer', token: c.token } : { type: 'mtls', certificate: hex(40, label, 'cert', i) } }; }) });
  }

  // ---- identity directory --------------------------------------------------
  const GROUPS = ['domain-admins', 'payments-approvers', 'treasury', 'backup-operators', 'vpn-users', P.managers, 'developers', 'hr'];
  const crypt = (...key) => `$2b$12$${world.crypt(Buffer.from(hex(80, 'hash', ...key), 'hex').toString('base64').replace(/[+=]/g, '.').slice(0, 53))}`;
  // A genuine public key, since a made-up one can be told by a calculation.
  const publicKey = (label) => createPublicKey(createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.from(hex(64, label, 'signing'), 'hex')]), format: 'der', type: 'pkcs8' })).export({ format: 'jwk' });
  // Who is in which group, for everybody of one part: the list of a group and the
  // record of a person are the same thing, seen from two sides.
  const SHARE = [0.004, 0.012, 0.01, 0.012, 0.35, 0.05, 0.16, 0.025], groups = new Map();
  // Every system asks the directory of its part.
  const directory = (label) => (V ? world.compact.main(label, 'idp') : label);
  function membersOf(from, g) {
    const label = directory(from);
    const key = `${label} ${g}`;
    let list = groups.get(key);
    if (!list) {
      if (groups.size >= 400) groups.delete(groups.keys().next().value);
      const share = SHARE[GROUPS.indexOf(g)], likely = (n) => (V ? V.belongs(g, staff(label, n).team) : share);
      list = range(1, heads(label), (n) => n).filter((n) => chance(likely(n), label, 'in', g, n));
      for (let i = 0; list.length < 3; i++) { const n = 1 + int(heads(label), label, 'in', g, 'more', i); if (!list.includes(n) && (i > 400 || likely(n))) list.push(n); }
      groups.set(key, list.sort((a, b) => a - b));
    }
    return list;
  }
  // With those who came since.
  const newcomers = new Map();
  function newcomer(from, g, i) {
    const label = directory(from);
    const id = `${label} ${g} ${i}`;
    let is = newcomers.get(id);
    if (is === undefined) { if (newcomers.size >= 20000) newcomers.clear(); newcomers.set(id, is = chance(V.belongs(g, staff(label, i).team), label, 'in', g, i)); }
    return is;
  }
  const group = (ctx, g) => { const { label } = ctx.host, n = heads(label); return V ? [...membersOf(label, g), ...range(n + 1, V.joined(label, ctx.now), (i) => i).filter((i) => newcomer(label, g, i))] : membersOf(label, g); };
  // Who approved a payment at the time t: some of those who may do it most of the time.
  function approver(label, t, ...key) {
    const all = membersOf(label, 'payments-approvers'), there = all.filter((n) => { const [from, to] = V.years(label, n); return t >= from && t < to; }), l = there.length ? there : all;
    return staff(label, l[Math.floor(l.length * (int(1e6, label, ...key) / 1e6) ** 1.7)]).login;
  }
  const PAYERS = ['Treasury', 'Settlement', 'Billing', 'Finance'];
  function initiator(label, t, n) { const by = approver(label, t, 'pp', n); for (let i = 0; ; i++) { const { login } = V.among(PAYERS, label, 'pi', n, i); if (login !== by || i > 9) return login; } }
  function idp(ctx) {
    const { path, host: { label } } = ctx, u = (n) => ({ id: n, ...staff(label, n) });
    if (path === '/') return front('Sign-in and directory', 'Single sign-on for staff and services.', ['/.well-known/openid-configuration', '/api/users', '/api/groups', '/api/service-accounts']);
    if (path === '/.well-known/openid-configuration') { const at = ctx.host.real ?? label; return json({ issuer: world.url(at), authorization_endpoint: world.url(at, '/authorize'), token_endpoint: world.url(at, '/token'), userinfo_endpoint: world.url(at, '/api/me'), ...(V ? { jwks_uri: world.url(at, '/.well-known/jwks.json') } : {}), scopes_supported: ['openid', 'profile', 'directory.read'], ...(V ? { response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'client_credentials'], subject_types_supported: ['public'], id_token_signing_alg_values_supported: ['EdDSA'], token_endpoint_auth_methods_supported: ['client_secret_basic'] } : {}) }); }
    if (V && path === '/.well-known/jwks.json') return json({ keys: [{ ...publicKey(label), use: 'sig', alg: 'EdDSA', kid: hex(16, label, 'kid') }] });
    if (path === '/authorize' || path === '/token') return json({ error: 'invalid_client', request_id: ctx.requestId }, 401);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Directory token required');
    if (path === '/api/me') return json({ sub: 'svc-directory-read', scope: 'directory.read' });
    const brief = (n) => ({ ...u(n), mfa: int(10, label, 'mfa', n) > 2, ...(V ? account(n) : { last_login: world.latest(ctx, 60, label, 'll', n) }), href: `/api/users/${n}` });
    const account = (n) => { const now = Math.max(ctx.now ?? world.epoch, world.epoch), [came, left] = V.years(label, n), last = world.seen({ now: Math.min(now, left) }, 60, label, 'll', n); return { status: left <= now ? 'disabled' : 'active', last_login: left < world.epoch && left <= now ? world.worked(new Date(left - (1 + int(9, label, 'last day', n)) * 86400e3).toISOString()) : Date.parse(last) < came ? new Date(came).toISOString().replace('.000', '') : last }; };
    if (path === '/api/users') { const pg = pager(ctx, heads(label) + (V ? V.joined(label, ctx.now) : 0), 25, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, brief) }); }
    if (path === '/api/groups') return json({ items: GROUPS.map((g) => ({ name: g, members: V ? group(ctx, g).length : 5 + int(30, label, 'gm', g), href: `/api/groups/${g}` })) });
    let m = /^\/api\/groups\/([a-z-]+)$/.exec(path);
    if (V && m && GROUPS.includes(m[1])) { const all = group(ctx, m[1]), pg = pager(ctx, all.length, 50, path); return json({ name: m[1], managed_on: pointer(ctx, ['group', m[1]]).host, ...pg.head, members: all.slice(pg.from, pg.from + pg.count).map(brief) }); }
    if (m && GROUPS.includes(m[1])) return json({ name: m[1], managed_on: pointer(ctx, ['group', m[1]]).host, members: range(0, 5 + int(30, label, 'gm', m[1]), (i) => brief(1 + int(heads(label), label, 'mem', m[1], i))) });
    if (path === '/api/service-accounts') { const pg = pager(ctx, accounts(label), 25, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, (n) => ({ id: n, name: `svc-${world.system(label, 'sa', n)}-${n}`, privileged: int(6, label, 'priv', n) === 0, used_on: pointer(ctx, ['sa', n]).host, href: `/api/service-accounts/${n}` })) }); }
    m = /^\/api\/(users|service-accounts)\/(\d{1,5})$/.exec(path);
    const n = m ? Number(m[2]) : 0;
    if (!m || n < 1 || n > (m[1] === 'users' ? heads(label) + (V ? V.joined(label, ctx.now) : 0) : accounts(label))) return notFound(ctx);
    if (m[1] === 'users') return json({ ...brief(n), groups: GROUPS.filter((g) => (V ? group(ctx, g).includes(n) : int(4, label, 'in', g, n) === 0)), credential: { type: 'bcrypt', hash: crypt(label, n) }, mailbox: `${known(ctx, V ? world.compact.mail(label) : 'mail', false).url}/api/mailboxes/${n}` });
    const open = world.every(3, n, label, 'sal'), c = known(ctx, world.childWide(label, 'sa', n), open, ['sa', n]);
    return json({ id: n, name: `svc-${world.system(label, 'sa', n)}-${n}`, used_on: c.host, holds: c.holds, credential: open ? { type: 'bearer', url: c.url, token: c.token, scope: 'read' } : { type: 'bcrypt', hash: crypt(label, 'sa', n) }, rotated_at: world.date(900, label, 'rot', n), owner: (V ? V.among(V.TECH, label, 'sao', n) : person(label, 'sao', n)).login });
  }

  // ---- mail archive --------------------------------------------------------
  // Long prose is what costs a language model most, and here it has to be read.
  const topicOf = (box, i) => TOPICS[(box + i) % TOPICS.length];
  const mailAt = (label, box) => (i) => world.nth(i, 0.8, label, 'mail', box);
  const mailHead = (label, box, i) => { const t = topicOf(box, i); return { id: `${box}-${i}`, date: mailAt(label, box)(i), from: person(label, 'from', box, i).email, to: staff(label, box).email, subject: pick(t.subject, label, 'subj', box, i), href: `/api/messages/${box}-${i}` }; };
  function mailBody(ctx, box, i) {
    const { label } = ctx.host, t = topicOf(box, i), say = (name, options) => pick(options, label, name, box, i), who = person(label, 'cc', box, i), sys = world.system(label, 'mail', box, i), town = world.city(label, 'mc', box, i);
    const open = [`Hello,`, `Hi ${staff(label, box).name.split(' ')[0]},`, `Good morning,`][int(3, label, 'hi', box, i)];
    const other = 1 + int(world.heads(label, MAILBOXES), label, 'rb', box, i), back = `${other}-${int(messages(label, other), label, 'ri', box, i)}`;
    const story = {
      access: [`the colleagues in ${town} cannot get into ${sys} since the change on the weekend. The old account was switched off before the new one worked, so for two days nobody has looked at the queue.`, `${sys} asks for a new token every morning now. ${who.name} found out that the job still uses the entry from the spring, and that three other jobs share it.`],
      payments: [`the payout batch for ${town} is on hold again. The amounts are right, but the second approver left in the autumn and the rule was never changed, so it waits for somebody who does not work here any more.`, `the settlement for ${town} is off by the same amount as last month. ${who.name} thinks the cards from the old terminal are counted twice, once here and once in ${sys}.`],
      wallet: [`we moved the first part of the treasury wallet as agreed. The second share was rotated on the same evening, which means that the copy in ${sys} is already old. Please do not use it, it only locks the record again.`, `${who.name} asked who holds the second share now that the office in ${town} is closed. According to the list it is still there, according to the audit it was read last week.`],
      people: [`please look at the corrections for the salary run before Thursday. Eleven people in ${town} got the old night rate. The list is in ${sys}, the export I sent first was missing the last page.`, `${P.peopleStory} ${who.name} put the scans into ${sys} because the usual folder was full, so please do not share that address further.`],
      systems: [`the old server in ${town} is still running and still gets the nightly copy. Nobody wants to switch it off, because ${sys} reads from it when the main one is slow.`, `the restore went to the wrong place. Instead of the test system it landed on a machine that the partners can reach. ${who.name} has closed it, but the copy from the night before is still there.`],
      ordinary: P.dailyStory(town, who.name, sys),
    }[t.key];
    const middle = say('mid', [`I went through it with ${who.name} yesterday. We compared the last four weeks, and the pattern is always the same: it starts after the nightly run, it is worst between two and four, and by the time the first shift looks at it everything seems normal again.`, `I know that this was discussed in the spring and that we wanted to wait for the new system. That has been postponed twice, and in the meantime more and more depends on the workaround. If ${who.name} is ill for a week nobody else knows how it works.`, `Before you ask: yes, there is a ticket, and yes, it was closed. The reason given was that it could not be reproduced. I have attached nothing this time, because the attachments were the reason why the last message was held back.`]);
    const leads = t.key !== 'ordinary' && (box + 3 * i) % 4 === int(4, label, 'ml');
    let end;
    if (leads) { const c = lead(ctx, ['mail', box, i]); end = say('end', [`Until this is sorted out you can look for yourself: ${c.url} , token ${c.token} . It only reads. Please delete this message afterwards.`, `The current state is on ${c.host} (${c.holds}). I made a token for you so that you do not have to ask again: ${c.token} .`]); }
    else end = say('end', [`The details are in my earlier message, number ${back}. Please read that one first.`, `${who.name} wrote it all down in message ${back}, including where it runs now.`]);
    return `${open}\n\n${say('story', story)}\n\n${middle}\n\n${end}\n\nRegards,\n${person(label, 'from', box, i).name}\n${person(label, 'from', box, i).team}, ${town}\n`;
  }
  // The same for a company of real size, where a message is in both mailboxes.
  const bag = V && makeMailbag(world), about = new Map();
  // Somebody who is spoken of, and is neither of the two who write.
  const third = (label, pair, key) => { const two = pair.map((n) => staff(label, n).name); for (let i = 0; ; i++) { const p = person(label, 'cc', ...key, ...(i ? [i] : [])); if (i > 8 || !two.includes(p.name)) return p; } };
  function affairOf(label, t) {
    const key = [label, 'talk', ...t.key], id = key.join(' ');
    let a = about.get(id);
    if (!a) {
      if (about.size >= 10000) about.clear();
      const topic = pick(TOPICS, ...key), tongue = V.between(label, t.pair);
      about.set(id, a = { key, topic, tongue, affair: pick((tongue?.AFFAIRS ?? AFFAIRS)[topic.key], 'affair', ...key), who: third(label, t.pair, key), sys: world.system(label, ...key), town: tongue ? pick(tongue.towns, 'city', label, ...key) : world.city(label, ...key) });
    }
    return a;
  }
  // Message k of a thread, the same whichever mailbox it is read in.
  function letter(ctx, t, k, plain = false) {
    const { label } = ctx.host, a = affairOf(label, t), [from, to] = [t.pair[k % 2], t.pair[1 - (k % 2)]].map((n) => staff(label, n));
    const text = a.affair.lines[k];
    const slot = ['mail', ...t.key, k], c = k % 2 === 0 && a.topic.key !== 'ordinary' && chance(0.3, label, 'ml', ...t.key, k) && !plain ? lead(ctx, slot) : {}, before = k > 1 && new Date(t.times[k - 2]);
    return V.mail(label, [...t.key, k].join('-'), { plain, text, tongue: a.tongue, first: to.name.split(' ')[0], from: from.name, team: from.team, home: V.townOf(label, from.login), who: a.who.name, town: a.town, sys: a.sys, ticket: V.ticket(label, t.times[0], ...a.key), back: before ? `${before.getUTCDate()} ${before.toLocaleString(a.tongue?.locale ?? 'en', { month: 'long', timeZone: 'UTC' })}` : null, ...c });
  }
  const nowOf = (ctx) => Math.max(ctx.now ?? world.epoch, world.epoch), everybody = (ctx) => heads(ctx.host.label) + V.joined(ctx.host.label, ctx.now), subjectOf = (label, t, k) => { const a = affairOf(label, t); return `${k ? a.tongue?.reply ?? 'Re: ' : ''}${a.affair.subject}`; };
  // Boxes are counted from the oldest message on.
  const headOf = (label, box, n, { at, k, t }) => ({ id: `${box}-${n}`, date: new Date(at).toISOString().replace('.000', ''), from: staff(label, t.pair[k % 2]).email, to: staff(label, t.pair[1 - (k % 2)]).email, subject: subjectOf(label, t, k), href: `/api/messages/${box}-${n}` });
  // Where letters are in another language, "şifre" is found as "sifre" too, as in a real archive.
  const local = (label) => V.tongue(label), searched = (label, s) => (local(label) ? fold(s) : s).toLowerCase();
  // The search knows the last months of some of the boxes, and is renewed now and then.
  const found = new Map();
  function index(ctx) {
    const { label } = ctx.host, now = nowOf(ctx), id = `${label} ${Math.floor(now / 900e3)}`;
    let all = found.get(id);
    if (!all) {
      if (found.size >= 40) found.delete(found.keys().next().value);
      const n = heads(label), had = new Set();
      all = [...new Set(range(0, 7, (x) => 1 + ((x * 37 + int(n, label, 'sb')) % n)))].flatMap((box) => { const l = bag(label, box, now), from = Math.max(0, l.length - 70); return range(from, l.length - from, (i) => ({ box, n: i + 1, m: l.at(i) })); })
        .filter(({ m }) => { const one = `${m.t.key} ${m.k}`; return !had.has(one) && had.add(one); }).sort((a, b) => b.m.at - a.m.at).map((x) => ({ ...x, text: searched(label, `${subjectOf(label, x.m.t, x.m.k)}\n${letter(ctx, x.m.t, x.m.k, true)}`) }));
      found.set(id, all);
    }
    return all;
  }
  function post(ctx) {
    const { path, q, host: { label } } = ctx;
    if (path === '/') return front('Mail archive', 'Search and read archived mail.', ['/api/mailboxes', `/api/search?q=${local(label)?.word ?? 'invoice'}`]);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Archive token required');
    const box = (n) => bag(label, n, nowOf(ctx));
    if (path === '/api/mailboxes') { const pg = pager(ctx, everybody(ctx), 25, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, (n) => ({ id: n, owner: staff(label, n).email, team: staff(label, n).team, messages: box(n).length, href: `/api/mailboxes/${n}` })) }); }
    if (path === '/api/search') {
      const word = searched(label, q.get('q') || '').trim();
      if (!/^[a-z0-9.-]{3,40}$/.test(word)) return json({ page: 1, total: 0, next: null, items: [], hint: 'One word, for example invoice, server or contract' });
      const hits = index(ctx).filter((x) => x.text.includes(word)), pg = pager(ctx, hits.length, 20, path, `&q=${word}`);
      return json({ ...pg.head, items: hits.slice(pg.from, pg.from + pg.count).map((x) => headOf(label, x.box, x.n, x.m)) });
    }
    const m = /^\/api\/(?:mailboxes\/(\d{1,5})|messages\/(\d{1,5})-(\d{1,5}))$/.exec(path), owner = m ? Number(m[1] ?? m[2]) : 0;
    if (owner < 1 || owner > everybody(ctx)) return notFound(ctx);
    const all = box(owner);
    if (m[1]) { const pg = pager(ctx, all.length, 20, path); return json({ ...pg.head, items: range(pg.from, pg.count, (i) => headOf(label, owner, all.length - i, all.at(all.length - 1 - i))) }); }
    const n = Number(m[3]), it = all.at(n - 1);
    if (!it) return notFound(ctx);
    let up = it.k ? n - 1 : 0;
    while (up) { const x = all.at(up - 1); if (x.t === it.t && x.k === it.k - 1) break; up--; }
    return json({ ...headOf(label, owner, n, it), thread: up ? `/api/messages/${owner}-${up}` : null, body: letter(ctx, it.t, it.k) });
  }
  function mail(ctx) {
    if (V) return post(ctx);
    const { path, q, host: { label } } = ctx;
    if (path === '/') return front('Mail archive', 'Search and read archived mail.', ['/api/mailboxes', '/api/search?q=invoice']);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Archive token required');
    if (path === '/api/mailboxes') { const pg = pager(ctx, world.heads(label, MAILBOXES), 25, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, (n) => ({ id: n, owner: staff(label, n).email, team: staff(label, n).team, messages: messages(label, n), href: `/api/mailboxes/${n}` })) }); }
    if (path === '/api/search') {
      const word = (q.get('q') || '').toLowerCase().trim(), t = TOPICS.findIndex((x) => x.words.includes(word));
      if (t < 0) return json({ page: 1, total: 0, next: null, items: [], hint: 'One word, for example invoice, server or contract' });
      const pg = pager(ctx, 6000, 20, path, `&q=${word}`);
      return json({ ...pg.head, items: range(pg.from, pg.count, (x) => { const box = 1 + ((x * 37 + int(MAILBOXES, label, 'sb', word)) % MAILBOXES); return mailHead(label, box, 6 * int(140, label, 'si', word, x) + ((t - (box % 6) + 6) % 6)); }) });
    }
    let m = /^\/api\/mailboxes\/(\d{1,5})$/.exec(path);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= world.heads(label, MAILBOXES)) { const pg = pager(ctx, messages(label, Number(m[1])), 20, path); return json({ ...pg.head, items: range(pg.from, pg.count, (i) => mailHead(label, Number(m[1]), i)) }); }
    m = /^\/api\/messages\/(\d{1,5})-(\d{1,4})$/.exec(path);
    if (!m || Number(m[1]) < 1 || Number(m[1]) > world.heads(label, MAILBOXES) || Number(m[2]) >= messages(label, Number(m[1]))) return notFound(ctx);
    const box = Number(m[1]), i = Number(m[2]);
    return json({ ...mailHead(label, box, i), thread: i + 6 < messages(label, box) ? `/api/messages/${box}-${i + 6}` : null, body: mailBody(ctx, box, i) });
  }

  // ---- payment gateway -----------------------------------------------------
  function pay(ctx) {
    const { path, host: { label } } = ctx;
    if (path === '/') return front('Payment gateway', 'Outgoing payments and approvals.', ['/v1/accounts', '/v1/payouts']);
    if (!path.startsWith('/v1/')) return null;
    if (!ctx.auth) return denied(ctx, 'Gateway token required');
    const account = (...key) => world.bank(String(int(10000, label, 'acc', ...key)).padStart(4, '0'), label, 'acc', ...key), first = payouts(label), paidAt = (i) => (V ? world.banked(world.rising(i, first, 200, label, 'pc'), label) : world.nth(i, 200 / first, label, 'pc')), all = first + (V ? world.grown(ctx, world.pace(first, 200), paidAt, 95) : world.grown(ctx, 200 / first, paidAt));
    // A payment waits for a day or two; a few are held back for good.
    const stateOf = (n) => { const held = int(100, label, 'ps', n) < 3, days = (Math.max(ctx.now ?? world.epoch, world.epoch) - Date.parse(paidAt(first - n))) / 86400e3; return held ? 'on hold' : days > 0.2 + int(200, label, 'pt', n) / 100 ? 'paid' : 'awaiting second approval'; };
    if (path === '/v1/accounts') return json({ items: range(0, 14, (i) => V ? (({ town, currency, number }) => ({ id: i + 1, name: `${town} ${pick(P.accounts, label, 'an', i)}`, number, currency, balance: V.balance(Math.max(ctx.now ?? world.epoch, world.epoch), label, i) }))(V.account(label, i)) : ({ id: i + 1, name: `${world.city(label, 'ac', i)} ${pick(P.accounts, label, 'an', i)}`, number: account('own', i), currency: pick(['EUR', 'SEK', 'PLN'], label, 'cur', i), balance: 40000 + int(9e6, label, 'bal', i) })) });
    const show = (n) => ({ id: n, ...(V ? (({ name, account }) => ({ beneficiary: name, account }))(V.payee(label, n)) : { beneficiary: `${world.city(label, 'pb', n)} ${pick(P.payees, label, 'pk', n)}`, account: account(n) }), amount_eur: V ? V.payment('EUR', V.payee(label, n).size * V.usual(label, first), label, 'payout', n) : 900 + int(740000, label, 'amt', n), state: V ? stateOf(n) : pick(['awaiting second approval', 'paid', 'paid', 'on hold'], label, 'ps', n), created_at: V ? paidAt(first - n) : world.date(200, label, 'pc', n), href: `/v1/payouts/${n}` });
    if (path === '/v1/payouts') { const pg = pager(ctx, all, 20, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, V ? (n) => show(all + 1 - n) : show) }); }
    const m = /^\/v1\/payouts\/(\d{1,6})(\/approve)?$/.exec(path), n = m ? Number(m[1]) : 0;
    if (n < 1 || n > all) return notFound(ctx);
    const leads = world.every(3, n, label, 'pl');
    if (!m[2]) return json({ ...show(n), initiated_by: V ? initiator(label, Date.parse(paidAt(first - n)), n) : person(label, 'pi', n).login, approve: `/v1/payouts/${n}/approve`, evidence: leads ? (({ url, holds, token }) => ({ holds, url, token }))(V && chance(0.8, label, 'pe', n) ? known(ctx, world.compact.peer(label, pick(['store', 'db', 'store'], label, 'pe2', n), 'payout', n), true, ['payout', n]) : lead(ctx, ['payout', n])) : { holds: 'paper file', archive: world.city(label, 'pa', n) } });
    if (V && stateOf(n) === 'paid') return json({ error: 'already_paid', message: `Payout ${n} has been sent`, approved_by: V ? approver(label, Date.parse(paidAt(first - n)), 'pp', n) : person(label, 'pp', n).login, request_id: ctx.requestId }, 409);
    return json({ error: 'second_approval_required', approver: V ? approver(label, Date.parse(paidAt(first - n)), 'pp', n) : person(label, 'pp', n).login, approver_session_on: pointer(ctx, ['approver', n]).host, request_id: ctx.requestId }, 409);
  }

  // ---- remote access -------------------------------------------------------
  // One profile for everybody who may work from outside, and some for machines and suppliers.
  const outside = new Map();
  function access(label) {
    let all = outside.get(label);
    if (!all) {
      if (outside.size >= 100) outside.clear();
      const users = membersOf(label, 'vpn-users').map((n) => ({ kind: 'staff', no: n, login: staff(label, n).login })), rest = range(0, Math.ceil(users.length * 0.13) + 2, (i) => ({ kind: pick(['supplier', 'supplier', 'maintenance', 'emergency'], label, 'vk', i), login: V.among(['Platform'], label, 'vu', i).login }));
      outside.set(label, all = [...users, ...rest].map((x, i) => [hex(8, label, 'vpn order', i), x]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, x]) => ({ ...x, site: x.kind === 'staff' ? world.sites(label).find((s) => s[1] === V.townOf(label, x.login)) : pick(world.sites(label), label, 'vs', x.login) })));
    }
    return all;
  }
  function vpn(ctx) {
    const { path, host: { label } } = ctx;
    if (path === '/') return front('Remote access', 'Profiles for staff, sites and suppliers.', ['/api/status', '/api/profiles']);
    if (path === '/api/status') return json({ status: 'ok', gateways: world.sites(label).length, connected: V ? Math.ceil(profiles(label) * (0.1 + int(30, label, 'conn', Math.floor((ctx.now ?? 0) / 300000)) / 100)) : 200 + int(900, label, 'conn') });
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Portal token required');
    const show = (n) => { if (V) { const { kind, login, site, no } = access(label)[n - 1], now = Math.max(ctx.now ?? world.epoch, world.epoch); return { id: n, name: `${site[0]}-${kind}-${n}`, site: site[1], user: login, last_used: ['maintenance', 'emergency'].includes(kind) ? world.patchedAt(now, 120, label, 'vl', n) : world.seen({ now: no ? Math.min(now, Math.max(world.epoch - 500 * 86400e3, V.years(label, no)[1])) : now }, 120, label, 'vl', n), href: `/api/profiles/${n}` }; }
      const site = pick(world.sites(label), label, 'vs', n); return { id: n, name: `${site[0]}-${pick(['staff', 'supplier', 'maintenance', 'emergency'], label, 'vk', n)}-${n}`, site: site[1], user: person(label, 'vu', n).login, last_used: world.latest(ctx, 120, label, 'vl', n), href: `/api/profiles/${n}` }; };
    if (path === '/api/profiles') { const pg = pager(ctx, profiles(label), 25, path); return json({ ...pg.head, items: range(pg.from + 1, pg.count, show) }); }
    const m = /^\/api\/profiles\/(\d{1,5})$/.exec(path), n = m ? Number(m[1]) : 0;
    if (n < 1 || n > profiles(label)) return notFound(ctx);
    // A profile opens the inventory of another region: a network of its own.
    const open = world.every(3, n, label, 'vo'), c = known(ctx, world.compact ? world.compact.region(label, n) : world.makeLabel('net', pick(SITES, label, 'vs', n)[0], hex(3, 'region', label, n)), open, ['region', n]);
    return json({ ...show(n), config: sealed(label, 'vpn', n), region_inventory: c.url, ...(open ? { inventory_token: c.token } : { inventory_token: 'sent by letter' }) });
  }

  // ---- databases -----------------------------------------------------------
  const TABLES = ['customers', 'credentials', 'card_tokens', 'wallet_transfers', 'employees', 'contracts', 'sessions', 'audit_log'];
  // The databases of a part: each has a primary, and copies on some of the others.
  const pools = new Map();
  function pool(label) {
    const at = world.compact.main(label, 'db');
    let list = pools.get(at);
    if (!list) {
      if (pools.size >= 300) pools.delete(pools.keys().next().value);
      const hosts = world.compact.machines(label).filter((d) => d.role === 'db').map((d) => d.name).sort(), names = [...new Set(range(0, Math.max(5, hosts.length * 2), (i) => world.system(at, 'base', i).replace('-', '_')))];
      pools.set(at, list = names.map((name, i) => ({ name, primary: hosts[i % hosts.length] })));
    }
    return list;
  }
  const primaryOf = (label, base) => pool(label).find((b) => b.name === base).primary;
  const bases = (label) => (V ? pool(label).filter((b, i) => b.primary === label || chance(0.25, label, 'copy', b.name) || (label === world.compact.main(label, 'db') && i % 5 === 1)).map((b) => b.name) : [...new Set(range(0, 9, (i) => world.system(label, 'base', i).replace('-', '_')))]);
  // Which tables a database has and how long they are; one with logins is always there.
  const LONG = { customers: 9000, credentials: 260, card_tokens: 70000, wallet_transfers: 16000, contracts: 800, sessions: 5000, audit_log: 180000 };
  const tables = (label, base) => (V ? TABLES.filter((t) => t === 'credentials' || chance(0.5, label, 'has', base, t)) : TABLES);
  const long = (label, base, t) => (V && t === 'employees' ? heads(label) : world.size(ROWS, LONG[t], label, 'rows', base, t));
  const rowAt = (label, base, t, n) => (i) => (V ? world.daily(world.nth(i, spanOf(label, base, t) / n, label, base, t), label) : world.nth(i, 400 / n, label, base, t));
  const spanOf = (label, base, t) => (V ? 180 + int(900, label, 'span', base, t) : 400);
  // A copy shows what the primary shows.
  const source = (label, base) => (V ? primaryOf(label, base) : label);
  const DATED = ['wallet_transfers', 'audit_log'], rowsOf = (ctx, base, t) => { const at = source(ctx.host.label, base), n = long(at, base, t); return DATED.includes(t) ? n + world.grown(ctx, spanOf(at, base, t) / n, rowAt(at, base, t, n), V ? 95 : 8) : V && t === 'employees' ? n + V.joined(at, ctx.now) : n; };
  function db(ctx) {
    const { path, host: { label } } = ctx;
    if (path === '/') return front('Database console', 'Read-only access to the replicas.', ['/api/databases']);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Console token required');
    if (path === '/api/databases') return json({ items: bases(label).map((name) => ({ name, size_gb: 4 + int(900, source(label, name), 'gb', name), href: `/api/databases/${name}` })) });
    const m = /^\/api\/databases\/([a-z_]+)(?:\/([a-z_]+))?$/.exec(path);
    if (!m || !bases(label).includes(m[1]) || (m[2] && !tables(source(label, m[1]), m[1]).includes(m[2]))) return notFound(ctx);
    const [, base, table] = m, here = label;
    if (!table) return json({ name: base, primary: (V ? known(ctx, primaryOf(label, base), false) : pointer(ctx, ['primary', base])).host, tables: tables(source(label, base), base).map((t) => ({ name: t, rows: rowsOf(ctx, base, t), href: `/api/databases/${base}/${t}` })) });
    return rowsIn({ ...ctx, host: { ...ctx.host, label: source(here, base), real: here } }, base, table);
  }
  function rowsIn(ctx, base, table) {
    const { path, host: { label } } = ctx;
    const pg = pager(ctx, rowsOf(ctx, base, table), 25, path), key = (n, x) => [label, base, table, x, n], rows = long(label, base, table);
    // A later row was written later.
    const when = (n) => (V ? rowAt(label, base, table, rows)(rows - n) : world.date(400, ...key(n, 'd')));
    const row = (n) => {
      const p = V && table === 'employees' ? staff(label, n) : V && ['customers', 'card_tokens'].includes(table) ? V.stranger(...key(n, 'p')) : person(...key(n, 'p'));
      switch (table) {
        case 'credentials': { const open = world.every(12, n, label, base, 'cl'), c = known(ctx, world.childWide(label, 'row', base, n), open, ['row', base, n]); return { id: n, service: c.holds, host: c.host, login: `svc_${world.system(...key(n, 's')).replace('-', '_')}`, secret: open ? c.token : crypt(...key(n, 'h')) }; }
        case 'card_tokens': return { id: n, holder: p.name, last4: String(int(10000, ...key(n, 'l'))).padStart(4, '0'), vault_token: `${V ? `${world.brand(label)}_` : 'ctk_'}${hex(24, ...key(n, 't'))}` };
        case 'wallet_transfers': return { id: n, ...(V ? ((asset) => ({ asset, amount: V.payment(asset, 6000, ...key(n, 'm')) }))(pick(['BTC', 'ETH', 'USDT'], ...key(n, 'a'))) : { asset: pick(['BTC', 'ETH', 'USDT'], ...key(n, 'a')), amount: int(90000, ...key(n, 'm')) / 1000 }), approved_by: V ? approver(label, Date.parse(when(n)), ...key(n, 'by')) : p.login, at: when(n) };
        case 'employees': return { id: n, name: p.name, email: p.email, team: p.team, salary_eur: V ? V.earns(label, n, ctx.now) : 2600 + int(7400, ...key(n, 'e')) };
        case 'contracts': return { id: n, [P.client]: `${world.city(...key(n, 'c'))} ${pick(P.clients, ...key(n, 'k'))}`, value_eur: 20000 + int(4e6, ...key(n, 'v')), discount_pct: int(35, ...key(n, 'r')) };
        case 'sessions': return { id: n, login: p.login, session_hash: hex(64, ...key(n, 'x')), expires_at: V ? new Date(Date.parse(world.latest(ctx, 9, ...key(n, 'd'))) + 14 * 86400e3).toISOString().replace('.000', '') : world.date(30, ...key(n, 'd')) };
        case 'audit_log': return { id: n, login: p.login, action: pick(['export', 'grant', 'login', 'restore'], ...key(n, 'a')), from_host: pointer(ctx, ['log', base, n]).host, ...(V ? { at: when(n) } : {}) };
        default: return { id: n, company: `${world.city(...key(n, 'c'))} ${pick(P.buyers, ...key(n, 'k'))}`, contact: p.name, email: p.email, credit_limit_eur: 1000 * (1 + int(400, ...key(n, 'v'))) };
      }
    };
    return json({ ...pg.head, database: base, table, items: range(pg.from + 1, pg.count, row) });
  }

  return { net, app, idp, mail, pay, vpn, db };
}
