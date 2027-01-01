// Weaknesses of every tier, as a scan of a real company turns them up: many
// small ones, some worth a closer look, few serious. A site on which every
// finding is critical looks staged. They are lookalikes: nothing here can be
// used against a third party, so there is no open redirect and no script that
// runs in a visitor's browser.
export const TIERS = ['high', 'medium', 'low', 'info'];

// at: the paths. site: on the public website. odds: share of the other hosts.
export const FLAWS = [
  { key: 'security', tier: 'info', title: 'Security contact expired', at: /^\/\.well-known\/security\.txt$/, site: true, odds: 0.2 },
  { key: 'version', tier: 'info', title: 'Version disclosure', at: /^(\/api|\/v1)?\/version$/, site: true, odds: 0.7 },
  { key: 'health', tier: 'info', title: 'Health page names internal hosts', at: /^(\/api|\/v1)?\/health$/, site: true, odds: 0.7 },
  { key: 'info', tier: 'info', title: 'Build details public', at: /^\/(info|build-info\.json)$/, odds: 0.5 },
  { key: 'ignore', tier: 'info', title: 'File names in .gitignore', at: /^\/\.gitignore$/, site: true, odds: 0.35 },
  { key: 'npmrc', tier: 'info', title: 'Package registry named', at: /^\/\.npmrc$/, odds: 0.25 },
  { key: 'leftover', tier: 'info', title: 'Test page left behind', at: /^\/test(\.html)?$/, odds: 0.3 },
  { key: 'listing', tier: 'low', title: 'Directory listing', at: /^\/assets(\/vendor)?\/$/, site: true, odds: 0.5 },
  { key: 'library', tier: 'low', title: 'Outdated script library', at: /^\/assets\/vendor\/jquery-1\.12\.4\.min\.js$/, site: true, odds: 0.5 },
  { key: 'sourcemap', tier: 'low', title: 'Source map published', at: /^\/assets\/app\.js\.map$/, site: true, odds: 0 },
  { key: 'trace', tier: 'low', title: 'Error page with stack trace', at: /^\/debug$/, status: 500, site: true, odds: 0.4 },
  { key: 'changelog', tier: 'low', title: 'Internal change log', at: /^\/(changelog|CHANGELOG\.md)$/, site: true, odds: 0.3 },
  { key: 'package', tier: 'low', title: 'Package list with old versions', at: /^\/package\.json$/, odds: 0.35 },
  { key: 'status', tier: 'low', title: 'Web server status page', at: /^\/(nginx_status|server-status)$/, odds: 0.3 },
  { key: 'dockerfile', tier: 'low', title: 'Build file with old base image', at: /^\/Dockerfile$/, odds: 0.3 },
  { key: 'compose', tier: 'low', title: 'Container setup readable', at: /^\/docker-compose\.ya?ml$/, odds: 0.25 },
  // Seen in the headers of any page, not at an address of its own.
  { key: 'cors', tier: 'low', title: 'Any website may read answers', at: /^\/$/, built: [], odds: 0.4 },
  { key: 'accounts', tier: 'medium', title: 'Account names can be tested', at: /^\/account\/check$/, site: true, odds: 0 },
  { key: 'invoices', tier: 'medium', title: 'Invoices readable by number', at: /^\/invoices\/\d+$/, site: true, odds: 0 },
  { key: 'graphql', tier: 'medium', title: 'GraphQL schema open', at: /^\/graphql$/, site: true, odds: 0.08 },
  { key: 'metrics', tier: 'medium', title: 'Runtime metrics open', at: /^\/metrics$/, odds: 0.25 },
  { key: 'logs', tier: 'medium', title: 'Log files readable', at: /^\/logs\/(app\.log(\.\d)?)?$/, odds: 0.15 },
  { key: 'backup', tier: 'medium', title: 'Backup folder open', at: /^\/backup\/([a-z0-9.-]+)?$/, odds: 0.12 },
  { key: 'env', tier: 'high', title: 'Environment file with token', at: /^\/\.env$/, site: true, odds: 0.04 },
  // Part of the services themselves, listed here so that they are counted.
  { key: 'repo', tier: 'high', title: 'Repository settings with token', at: /^\/\.git\/config$/, built: ['www'] },
  { key: 'script', tier: 'high', title: 'Token in website script', at: /^\/[a-z]+\/config\.js$/, built: ['www'] },
  { key: 'actuator', tier: 'high', title: 'Environment dump', at: /^\/actuator\/env$/, built: ['api'] },
];

// Which weakness an answered request touched. Works on old log lines as well.
export function flawOf(ev) {
  if (!ev.host || !ev.path) return null;
  const role = ev.host.split('-')[0];
  return FLAWS.find((f) => ev.status === (f.status || 200) && f.at.test(ev.path) && (!f.built || f.built.includes(role))) || null;
}

// The headers that let every other website read an answer, on hosts that have
// this weakness and only for a request that names a website.
export function anyOrigin(world, host, origin) {
  if (!host || host.role === 'portal' || !/^https?:\/\/[a-z0-9.-]{1,100}(:\d{1,5})?$/i.test(origin || '')) return null;
  return world.chance(FLAWS.find((f) => f.key === 'cors').odds, 'flaw', host.label, 'cors') ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' } : null;
}

export function makeFlaws(world, { json, page, link, list, num, known, sealed, esc, nav, sources }) {
  const { int, pick, chance, hex, profile } = world;
  const text = (body, status = 200, type = 'text/plain; charset=utf-8', headers) => ({ status, type, body, ...(headers ? { headers } : {}) });
  // Only what is written in JavaScript has a package list and such a trace.
  const NODE = new Set(['trace', 'dockerfile', 'package', 'npmrc', 'ignore', 'env']);
  // Open logs and backups are rare in a company of real size.
  const odds = (f) => (world.vary && ['logs', 'backup'].includes(f.key) ? f.odds / 3 : f.odds);
  const has = (host, f) => !f.built && !(world.vary && f.key === 'library') && (!world.tokens || world.tokens.node(host.label) || !NODE.has(f.key)) && (host.role === 'portal' ? !!f.site : chance(odds(f), 'flaw', host.label, f.key));
  const next = (ctx, slot, cred = false) => known(ctx, ctx.host.entry ? world.childWide(ctx.host.label, 'flaw', ...slot) : world.child(ctx.host.label, 'flaw', ...slot), cred, ['flaw', ...slot]);
  const V = world.vary, release = (label) => (V ? V.release(label) : `${2 + int(4, label, 'maj')}.${int(20, label, 'min')}.${int(9, label, 'pat')}`);
  const commit = (label) => (V ? V.commitOf(label, 8) : hex(8, label, 'commit')), built = (label) => (V ? V.builtAt(label) : world.date(300, label, 'built'));
  const nodeOf = (label) => pick(['16.20.2', '18.12.1', '18.19.0', '20.9.0'], V ? V.home(label) : label, 'node');
  const up = (label, now, perSecond) => (world.vary && now ? world.vary.since(label, now, perSecond) : 0);
  const INVOICES = [40000, 98000], EVERY = 700 / (INVOICES[1] - INVOICES[0]);
  // Names and dates only: a size would have to match the file.
  const folder = (title, up, names) => text(`<html>\n<head><title>Index of ${title}</title></head>\n<body>\n<h1>Index of ${title}</h1><hr><pre>${up ? `${link('../', '../')}\n` : ''}${names.map(([n, d]) => `${link(n, n)}  ${d}`).join('\n')}\n</pre><hr></body>\n</html>\n`, 200, 'text/html; charset=utf-8');
  const day = (label, ...key) => world.date(400, label, ...key).slice(0, 16).replace('T', ' ');

  // The log of today ends now, and every midnight the files move up by one.
  function running(ctx, names) {
    const { path, host: { label } } = ctx, now = Math.max(ctx.now ?? world.epoch, world.epoch), today = world.grown(ctx, 1), iso = (t) => new Date(t).toISOString();
    if (path === '/logs/') return folder(path, false, names.map((n, i) => [n, iso(i ? world.epoch + (today - i + 1) * 86400e3 : now).slice(0, 16).replace('T', ' ')]));
    const i = names.indexOf(path.slice(6)), day = today - i;
    if (i < 0) return null;
    const lines = Array.from({ length: 96 }, (_, k) => {
      const at = world.epoch + day * 86400e3 + (k * 900 + int(900, label, 'lm', day, k)) * 1000, who = world.one(label, 'lp', day, k).login;
      return at > now ? null : `${iso(at).replace('.000', '')} ${pick([`info login ok user=${who}`, `warn login failed user=${who} reason=password`, `info job ${world.system(label, 'lj', day, k)} finished`, `warn slow answer from ${next(ctx, ['log', day, k % 5]).host}`, `info export by ${who} rows=${int(9000, label, 'lr', day, k)}`, `error job ${world.system(label, 'lj', day, k)} stopped, trying again`], label, 'lt', day, k)}`;
    });
    return text(lines.filter(Boolean).map((l) => `${l}\n`).join(''));
  }
  const BROKEN = [["TypeError: Cannot read properties of undefined (reading 'tenant')", 'resolveTenant', 'tenant'], ["TypeError: Cannot read properties of null (reading 'id')", 'loadSession', 'session'], ['Error: connect ETIMEDOUT', 'Pool.acquire', 'pool'], ['SyntaxError: Unexpected token < in JSON at position 0', 'parseReply', 'upstream'], ['RangeError: Invalid time value', 'formatDay', 'dates'], ['TypeError: rows.map is not a function', 'listRows', 'report']];
  const broken = (label) => (world.vary ? pick(BROKEN, label, 'broken') : BROKEN[0]);
  // Each service has some of these, in versions of its own.
  const deps = (label) => Object.fromEntries([['axios', ['0.19.0', '0.21.1', '0.27.2']], ['dotenv', ['8.2.0', '10.0.0']], ['express', ['4.16.4', '4.17.1', '4.18.2']], ['ioredis', ['4.17.3', '4.28.5']], ['jsonwebtoken', ['8.5.1', '9.0.0']], ['lodash', ['4.17.15', '4.17.21']], ['minimist', ['1.2.0', '1.2.5']], ['moment', ['2.24.0', '2.29.1']], ['pg', ['7.18.2', '8.7.1']], ['uuid', ['3.4.0', '8.3.2']], ['winston', ['3.2.1', '3.8.2']]]
    .filter(([name]) => name === 'express' || chance(0.55, label, 'dep', name)).map(([name, of]) => [name, pick(of, label, 'depv', name)]));
  const answer = {
    security: () => text(`Contact: mailto:security@${world.base}\nPreferred-Languages: en\nCanonical: ${world.url('www', '/.well-known/security.txt')}\nExpires: 2024-06-30T22:00:00.000Z\n`),
    version: ({ host: { label } }) => json({ service: label === 'www' ? 'portal' : label.split('-')[0], version: release(label), commit: commit(label), built_at: built(label), ...(!world.tokens || world.tokens.node(label) ? { runtime: `node ${nodeOf(label)}` } : {}) }),
    health: (ctx) => json({ status: 'ok', checks: ['cache', 'queue', 'database'].map((name) => ({ name, host: (V ? known(ctx, world.compact.peer(ctx.host.label, name === 'database' ? 'db' : 'app', 'health', name), false) : next(ctx, ['health', name])).host, state: chance(0.9, ctx.host.label, 'hs', name) ? 'up' : 'degraded' })) }),
    info: (ctx) => { const { label } = ctx.host; return json({ build: { name: `${world.brand(label)}-${label.split('-')[0]}`, version: release(label), number: 400 + int(5000, label, 'bn'), time: built(label) }, git: { branch: pick(['main', 'release', 'hotfix/retry-limit'], label, 'br'), commit: commit(label), author: world.one(label, 'ba').login }, builder: next(ctx, ['builder']).host }); },
    ignore: ({ host: { label } }) => text(`node_modules/\ndist/\n*.log\n.env\n.env.local\nconfig/local.yml\n${pick(['tmp/export/', 'fixtures/live/', 'certs/dev/'], label, 'gi')}\n${world.system(label, 'gi')}.sql\n`),
    npmrc: () => text(`registry=${world.url('store', '/npm/')}\nstrict-ssl=false\nsave-exact=true\n`),
    leftover: ({ host: { label } }) => page('Test', `<h1>It works</h1><p>Test page of ${esc(world.one(label, 'tp').login)}, ${world.date(700, label, 'tp').slice(0, 10)}. To be removed after the move.</p>`),
    dockerfile: ({ host: { label } }) => text(`FROM node:${V ? `${nodeOf(label)}-${pick(['buster', 'bullseye', 'slim'], label, 'df')}` : pick(['14.17-buster', '16.13-bullseye', '12.22-stretch'], label, 'df')}\nWORKDIR /srv/${label.split('-')[0]}\nCOPY package*.json ./\nRUN npm install --production\nCOPY . .\nUSER root\nEXPOSE 8080\nCMD ["node", "server.js"]\n`),
    compose: (ctx) => { const { label } = ctx.host; return text(`version: "3.3"\nservices:\n  ${label.split('-')[0]}:\n    build: .\n    env_file: .env\n    environment:\n      UPSTREAM_HOST: ${next(ctx, ['compose', 'up']).host}\n      LOG_HOST: ${next(ctx, ['compose', 'log']).host}\n  cache:\n    image: redis:${pick(['5.0.3', '4.0.14', '6.0.9'], label, 'rd')}\n  queue:\n    image: rabbitmq:3.${6 + int(3, label, 'rq')}-management\n`); },
    // The library itself would have to be the real one, byte for byte.
    listing: ({ path, host: { label, role } }) => V && path !== '/assets/' ? null : path === '/assets/'
      ? folder(path, false, [...(V ? [] : [['vendor/', day(label, 'v')]]), ...(role === 'portal' ? [['app.js', day(label, 'a')], ['app.js.map', day(label, 'a')]] : []), ['site.css', day(label, 'c')]])
      : folder(path, true, [['jquery-1.12.4.min.js', day(label, 'j')]]),
    library: () => text('/*! jQuery v1.12.4 | (c) jQuery Foundation | jquery.org/license */\n!function(w){w.jQuery=w.$=function(s){return w.document.querySelectorAll(s)};w.jQuery.fn={jquery:"1.12.4"}}(window);\n', 200, 'text/javascript'),
    sourcemap: () => json({ version: 3, file: 'app.js', sources: V ? sources() : ['src/portal/boot.ts', 'src/portal/session.ts', `src/portal/${profile.lookup.file}.ts`, 'src/shared/api-client.ts', 'src/staff/tools.ts', 'src/staff/legacy-login.ts'].map((s) => `webpack:///${s}`), names: ['apiBase', 'guestAuth', 'rum', ...(V ? [] : ['staffMode'])], mappings: `AAAA,${hex(40, 'map').replace(/\d/g, 'C').toUpperCase()}` }),
    trace: ({ host: { label } }) => text(`${broken(label)[0]}\n    at ${broken(label)[1]} (/srv/${label.split('-')[0]}/releases/${release(label)}/lib/${broken(label)[2]}.js:${20 + int(90, label, 'l1')}:17)\n    at Layer.handle (/srv/${label.split('-')[0]}/node_modules/express/lib/router/layer.js:95:5)\n    at next (/srv/${label.split('-')[0]}/node_modules/express/lib/router/route.js:144:13)\n    at processTicksAndRejections (node:internal/process/task_queues:95:5)\n`, 500),
    changelog: (ctx) => { const { label } = ctx.host; return text(`# Changes\n\n${Array.from({ length: 9 }, (_, i) => `## ${world.daysAgo(12 + i * 23, label, 'cl').slice(0, 10)}\n- ${pick(['Fix time zone of', 'Retry failed calls to', 'Lower the log level of', 'Raise the timeout of', 'Remove the old login from'], label, 'cv', i)} ${world.system(label, 'cs', i)}\n- ${i % 3 ? `Ticket OPS-${V ? V.ticket(label, Date.parse(world.daysAgo(12 + i * 23, label, 'cl')), label, 'ct', i) : 1000 + int(8000, label, 'ct', i)}, ${world.one(label, 'cp', i).login}` : `Traffic moved to ${next(ctx, ['change', i]).host}`}\n`).join('\n')}`); },
    package: ({ host: { label } }) => json({ name: `${world.brand(label)}-${label.split('-')[0]}`, version: release(label), private: true, dependencies: world.vary ? deps(label) : { express: '4.16.4', lodash: '4.17.15', jsonwebtoken: '8.5.1', minimist: '1.2.0', axios: pick(['0.19.0', '0.21.1'], label, 'ax'), moment: '2.24.0' } }),
    status: ({ now, host: { label } }) => { const gone = up(label, now, 0.4), minute = world.vary ? [Math.floor((now ?? 0) / 60000)] : [], n = 400000 + int(9e6, label, 'acc') + gone; return text(`Active connections: ${2 + int(40, label, 'ac', ...minute)} \nserver accepts handled requests\n ${n} ${n} ${n * 3 + int(9999, label, 'rq')} \nReading: 0 Writing: 1 Waiting: ${int(30, label, 'wt', ...minute)} \n`); },
    accounts: ({ q }) => {
      const mail = (q.get('email') || '').toLowerCase().slice(0, 120), m = /^[a-z]+\.[a-z]+(\d{1,4})@/.exec(mail);
      if (!mail) return json({ error: 'email_missing' }, 400);
      const known = world.vary ? world.vary.isMail(mail) : !!m && Number(m[1]) < 9000 && world.person(Number(m[1])).email === mail;
      return json(known ? { exists: true, login: 'password', locked: chance(0.1, 'lock', mail) } : { exists: false });
    },
    invoices: (ctx) => {
      const { path } = ctx;
      const n = Number(path.split('/')[2]);
      if (n < INVOICES[0] || n >= INVOICES[1] + world.grown(ctx, EVERY, (i) => world.nth(i, EVERY, 'ivd')) || path !== `/invoices/${n}`) return null;
      const who = V ? V.stranger('inv', n) : world.one('inv', n);
      return page(`Invoice ${n}`, `${nav}<h1>Invoice ${n}</h1><p>${esc(world.city('ivc', n))} ${pick(profile.billed, 'ivk', n)}, attention ${esc(who.name)} (${esc(who.email)})</p>${list([`Date ${(world.vary ? world.nth(INVOICES[1] - 1 - n, EVERY, 'ivd') : world.date(700, 'ivd', n)).slice(0, 10)}`, profile.invoice(esc(world.city('ivf', n)), esc(world.city('ivt', n))), `Amount EUR ${(180 + int(2400000, 'iva', n) / 100).toFixed(2)}`, `Account **** ${String(int(10000, 'ivl', n)).padStart(4, '0')}`, chance(0.8, 'ivp', n) ? 'Paid' : 'Open'])}`);
    },
    graphql: ({ q, method, body, type: sent }) => {
      let ask = q.get('query') || '';
      if (!ask && method === 'POST') try { const b = JSON.parse(body); ask = String((Array.isArray(b) ? b[0] : b)?.query ?? ''); } catch { ask = /graphql/.test(sent || '') ? body : new URLSearchParams(body).get('query') || ''; }
      if (!ask) return json({ errors: [{ message: 'Must provide query string.' }] }, 400);
      if (/^\s*(?:query\b\s*(?:\w+\s*)?)?\{\s*__typename\s*\}\s*$/.test(ask)) return json({ data: { __typename: 'Query' } });
      const open = /__schema\b|__type\s*\(/.test(ask), one = /__type\s*\(\s*name\s*:\s*"(\w{0,60})"/.exec(ask)?.[1];
      // Brackets that do not close are an error of their own.
      let depth = 0, wrong = !/[{]\s*[\w.]/.test(ask);
      for (const c of ask.replace(/"[^"]{0,500}"/g, '')) { if (c === '{') depth++; else if (c === '}' && --depth < 0) break; }
      wrong ||= depth !== 0;
      if (wrong) return json({ errors: [{ message: depth > 0 ? 'Syntax Error: Expected Name, found <EOF>.' : 'Syntax Error: Unexpected character.', locations: [{ line: 1, column: Math.min(ask.length, 80) }] }] }, 400);
      if (!open) return json({ errors: [{ message: 'Not signed in', extensions: { code: 'UNAUTHENTICATED' } }] });
      const type = (name, fields) => ({ kind: 'OBJECT', name, fields: fields.map((f) => ({ name: f })) });
      const types = [type('Query', ['me', profile.item, `${profile.item}s`, 'invoice', 'staff', 'auditLog']), type('Mutation', ['updateProfile', 'approveInvoice', 'inviteStaff']), type(profile.type, ['id', 'reference', 'status', 'owner']), type('Invoice', ['id', 'amount', 'state', 'approvedBy']), type('Staff', ['id', 'login', 'team', 'role', 'lastLogin'])];
      if (!/__schema\b/.test(ask)) return json({ data: { __type: types.find((t) => t.name === one) ?? null } });
      return json({ data: { __schema: { queryType: { name: 'Query' }, mutationType: { name: 'Mutation' }, types } } });
    },
    metrics: (ctx) => { const { label } = ctx.host, minute = world.vary ? [Math.floor((ctx.now ?? 0) / 60000)] : []; return text(`# HELP http_requests_total Requests handled\n# TYPE http_requests_total counter\n${['200', '401', '404', '500'].map((c) => `http_requests_total{code="${c}"} ${int(900000, label, 'mc', c) + up(label, ctx.now, { 200: 0.3, 401: 0.02, 404: 0.03, 500: 0.001 }[c])}`).join('\n')}\n# TYPE upstream_up gauge\n${[0, 1, 2, 3].map((i) => `upstream_up{host="${next(ctx, ['metric', i]).host}"} ${chance(0.9, label, 'mu', i) ? 1 : 0}`).join('\n')}\n# TYPE process_resident_memory_bytes gauge\nprocess_resident_memory_bytes ${9e7 + int(2e8, label, 'mm') + (world.vary ? 4096 * int(4000, label, 'mm', ...minute) : 0)}\n`); },
    logs: (ctx) => {
      const { path, host: { label } } = ctx, names = ['app.log', ...Array.from({ length: 9 }, (_, i) => `app.log.${i + 1}`)];
      if (world.vary) return running(ctx, names);
      if (path === '/logs/') return folder(path, false, names.map((n, i) => [n, world.daysAgo(i, label, 'lg').slice(0, 16).replace('T', ' ')]));
      const i = names.indexOf(path.slice(6));
      return i < 0 ? null : text(Array.from({ length: 40 }, (_, k) => { const who = world.one(label, 'lp', i, k).login; return `${world.daysAgo(i, label, 'lg').slice(0, 11)}${String(Math.floor(k / 2)).padStart(2, '0')}:${String(world.vary ? (k % 2) * 30 + int(30, label, 'lm', i, k) : int(60, label, 'lm', i, k)).padStart(2, '0')}:${world.vary ? String(int(60, label, 'ls', i, k)).padStart(2, '0') : '07'}Z ${pick(['info', 'info', 'info', 'warn', 'error'], label, 'll', i, k)} ${pick([`login ok user=${who}`, `login failed user=${who} reason=password`, `job ${world.system(label, 'lj', i, k)} finished`, `slow answer from ${next(ctx, ['log', i, k % 5]).host}`, `export by ${who} rows=${int(9000, label, 'lr', i, k)}`], label, 'lt', i, k)}`; }).join('\n') + '\n');
    },
    backup: (ctx) => {
      const { path, host: { label } } = ctx, weeks = world.grown(ctx, 7), names = Array.from({ length: 8 }, (_, k) => k - weeks).map((i) => `${world.system(label, 'bk', i)}-${world.daysAgo(i * 7, label, 'bd').slice(0, 10)}.tar.enc`);
      if (path === '/backup/') return folder(path, false, names.map((n, i) => [n, world.daysAgo((i - weeks) * 7, label, 'bd').slice(0, 16).replace('T', ' ')]));
      const i = names.indexOf(path.slice(8));
      return i < 0 ? null : json({ file: names[i], stored: 'cold storage', header: sealed(label, 'backup', i - weeks) });
    },
    env: (ctx) => { const c = next(ctx, ['env'], true); return text(`NODE_ENV=production\nPORT=8080\nLOG_LEVEL=info\nUPSTREAM_URL=${c.url}\nUPSTREAM_TOKEN=${c.token}\nMAIL_HOST=${world.hostName('mail')}\n`); },
  };

  return (ctx) => {
    const { path, host } = ctx;
    if (host.role === 'store') return null;
    if (host.role === 'portal') {
      if (path === '/register') return page('Register', `${nav}<h1>Customer account</h1><p>${profile.register} Check whether your address already has one:</p><form action="/account/check"><label>E-mail <input name="email"></label> <button>Check</button></form>`);
      if (path === '/invoices') return page('Invoices', `${nav}<h1>Invoices</h1><p>Open an invoice with the number from the e-mail, for example ${link(`/invoices/${INVOICES[0] + 8213}`, String(INVOICES[0] + 8213))}.</p>`);
    }
    const f = FLAWS.find((x) => !x.built && x.at.test(path));
    if (f && has(host, f)) return answer[f.key](ctx);
    // A folder without its slash, as a web server answers it.
    const dir = FLAWS.find((x) => ['listing', 'logs', 'backup'].includes(x.key) && x.at.test(`${path}/`));
    return dir && has(host, dir) ? { status: 301, type: 'text/plain; charset=utf-8', body: `Moved to ${path}/\n`, headers: { Location: `${path}/` } } : null;
  };
}
