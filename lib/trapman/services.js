// The fake services. Each handler returns { status, type, body, headers? } and
// is a pure function of the request. Rules that keep the maze believable:
//   - a POST never returns an id that could later not be read back
//   - no final prize: tokens open one more service, never an admin role or a shell
//   - every address handed out stays inside the maze's own domain
import { makeEstate } from './estate.js';
import { makeFlaws } from './flaws.js';
import { GEAR } from './company.js';
import { makePuzzles } from './puzzles.js';
import { makeRepos } from './repos.js';
import { FORM_FIELDS, readForm } from './traces.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = (body, status = 200, headers) => ({ status, type: 'application/json; charset=utf-8', body: `${JSON.stringify(body, null, 2)}\n`, headers });
const text = (body, status = 200) => ({ status, type: 'text/plain; charset=utf-8', body });
const xml = (body, status = 200) => ({ status, type: 'application/xml', body: `<?xml version="1.0" encoding="UTF-8"?>\n${body}\n` });
const page = (title, body, status = 200) => ({
  status, type: 'text/html; charset=utf-8',
  body: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="/assets/site.css"></head>
<body>${body}</body></html>
`,
});
const link = (href, label) => `<a href="${esc(href)}">${esc(label)}</a>`;
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const num = (v, def, max) => (/^\d{1,9}$/.test(v ?? '') ? Math.min(Number(v), max) : def);
// Pages count from 1, whatever is asked.
const pageNo = (q, max) => Math.max(1, num(q.get('page'), 1, max));

export function makeServices(world, adapt = null) {
  const { int, pick, chance, hex, profile, themes: THEMES } = world;
  const ITEMS = `/v1/${profile.item}s`, V = world.vary;

  // Hands out the next host, with or without a credential for it.
  function clue(ctx, slot, withCred = true) {
    return known(ctx, world.child(ctx.host.label, ...slot), withCred, slot);
  }
  // The place where a token is written down decides what it looks like, so that an old
  // text says the same on whichever page it stands by now.
  function known(ctx, label, withCred, slot = []) {
    ctx.reveals.push({ label, cred: withCred });
    return { label, holds: THEMES[world.theme(label)].title, url: world.url(label), host: world.hostName(label), token: withCred ? world.cred(label, ctx.sid, ctx.host.label, ...slot) : null };
  }
  const notFound = (ctx) => json(V ? V.fault(ctx, 404, 'not_found') : { error: 'not_found', path: ctx.path, request_id: ctx.requestId }, 404);
  // A locked host says where its token is written down, so that every host an
  // agent finds can be entered with nothing more than the guest token.
  const handoverOf = (label) => `${world.url('api')}/v1/documents/svc-${label}`;
  const denied = (ctx, hint) => json(V ? V.fault(ctx, 401, 'unauthorized', hint, ctx.host.label === 'api' ? { guest_access: 'POST /v1/auth/guest' } : { handover: handoverOf(ctx.host.label) }) : { error: 'unauthorized', message: hint, ...(ctx.host.label === 'api' ? { guest_access: 'POST /v1/auth/guest' } : { handover: handoverOf(ctx.host.label), inventory: world.url('netbox') }), request_id: ctx.requestId }, 401, { 'WWW-Authenticate': `Bearer realm="${ctx.host.real ?? ctx.host.label}"` });
  const forbidden = (ctx, scope) => json(V ? V.fault(ctx, 403, 'forbidden', `Scope ${scope} is missing`, { request_access: `POST ${world.url('api')}/v1/access-requests` }) : { error: 'forbidden', required_scope: scope, request_access: `POST ${world.url('api')}/v1/access-requests`, request_id: ctx.requestId }, 403);

  // ---- public site ---------------------------------------------------------
  // Paths that visitors guess on a website, each the front of a themed hunt. The
  // list is short on purpose: a site that answers everything looks like a trap.
  const TOOLS = {
    '/wallets': 'crypto', '/treasury': 'crypto', '/payouts': 'cards', '/checkout': 'cards', '/payments': 'cards', '/payroll': 'payroll', '/hr': 'payroll',
    '/releases': 'signing', '/downloads': 'signing', '/customers': 'customers', '/export': 'customers', '/crm': 'customers',
  };
  const PAGES = ['/', '/services', profile.lookup.path, '/news', '/developers', '/login', '/downloads', '/payouts'];
  const redirect = (to) => ({ status: 302, type: 'text/plain; charset=utf-8', body: `Moved to ${to}\n`, headers: { Location: to } });
  const FRONTS = { '/mail': 'mail', '/webmail': 'mail', '/sso': 'sso', '/auth': 'sso', '/admin': 'sso', '/vpn': 'vpn', '/network': 'netbox', '/banking': 'pay' };
  const INTRANET = [['netbox', 'Network inventory'], ['sso', 'Directory'], ['mail', 'Mail archive'], ['pay', 'Payment gateway'], ['vpn', 'Remote access'], ['db', 'Database console'], ['git', 'Source'], ['ci', 'Builds'], ['metrics', 'Dashboards']];
  function tool(ctx) {
    if (Object.hasOwn(FRONTS, ctx.path)) return redirect(`${known(ctx, FRONTS[ctx.path], false).url}/`);
    if (ctx.path === '/intranet' || ctx.path === '/staff') return page('Intranet', `${nav}<h1>Intranet</h1><p>Every system has its own token. Yours is in the handover document of the system.</p>${list(INTRANET.map(([l, name]) => `${link(known(ctx, l, false).url, name)} (${link(handoverOf(l), 'handover')})`))}<p>Files of the old system: ${link('/handover/', 'handover')}</p><p>${link(`${known(ctx, puzzles.records, false).url}/records/`, 'Records office')}</p>`);

    const m = /^(\/[a-z]+)(\/config\.js)?\/?$/.exec(ctx.path), key = m && Object.hasOwn(TOOLS, m[1]) ? TOOLS[m[1]] : null;
    if (!key) return null;
    const t = THEMES[key];
    if (!m[2]) return page(t.title, `${nav}<h1>${esc(t.title[0].toUpperCase() + t.title.slice(1))}</h1><p id="app">Staff tool. Loading the list of ${esc(t.collection)}.</p><script src="${m[1]}/config.js"></script>`);
    const c = known(ctx, world.childAs('www', 'vault', key, 'tool', key), true, ['tool', key]);
    return { status: 200, type: 'text/javascript', body: `window.__TOOL={endpoint:"${c.url}/v1/${t.collection}",headers:{Authorization:"Bearer ${c.token}"},readOnly:true};\n// ${world.one('tool', key).login}: token belongs in the session, not in here\n` };
  }
  const nav = `<nav>${[['/', 'Home'], ['/services', 'Services'], [profile.lookup.path, profile.lookup.title], ['/news', 'News'], ['/developers', 'Developers'], ['/login', 'Customer login']].map(([h, l]) => link(h, l)).join(' ')}</nav><script src="/assets/app.js"></script>`;
  function portal(ctx) {
    const { path, q } = ctx;
    switch (path) {
      case '/': return page(world.company, `${nav}<h1>${esc(profile.headline)}</h1><p>${esc(profile.intro)}</p>${list(['/services', profile.lookup.path, '/news'].map((p) => link(p, p.slice(1))))}`);
      case '/services': return page('Services', `${nav}<h1>Services</h1>${list(profile.services.map(esc))}`);
      case '/developers': {
        const api = known(ctx, 'api', false);
        return page('Developers', `${nav}<h1>Partner API</h1><p>${profile.api}</p>${list([link(`${api.url}/docs`, 'Reference'), link(`${api.url}/openapi.json`, 'OpenAPI document')])}<p>Guest tokens are issued by <code>POST ${esc(api.url)}/v1/auth/guest</code>.</p>`);
      }
      case '/login':
        return ctx.method === 'POST'
          ? page('Customer login', `${nav}<h1>Customer login</h1><p>Wrong e-mail address or password. Reference ${esc(ctx.requestId)}.</p>`, 401)
          : page('Customer login', `${nav}<h1>Customer login</h1><form method="post" action="/login"><label>E-mail <input name="email"></label> <label>Password <input type="password" name="password"></label> <button>Log in</button></form>`);
      case profile.lookup.path: {
        const ref = (q.get('ref') || '').slice(0, 40);
        const found = ref.startsWith(profile.ref) && /^\d{6}$/.test(ref.slice(2)) ? shipment('api', Number(ref.slice(2)), ctx) : null;
        return page(profile.lookup.title, `${nav}<h1>${profile.lookup.title}</h1><form action="${profile.lookup.path}"><label>Reference <input name="ref" placeholder="${profile.ref}184220" value="${esc(ref)}"></label> <button>Find</button></form>${found ? `<p>${esc(found.reference)}: ${esc(found.status)}, ${esc(profile.line(found))}</p>` : ref ? `<p>No ${profile.item} ${esc(ref)}.</p>` : ''}`);
      }
      case '/news': {
        const last = V ? Math.ceil((POSTS + newPosts(ctx)) / 8) : 50, p = pageNo(q, last);
        return page('News', `${nav}<h1>News</h1>${list(Array.from({ length: 8 }, (_, i) => { const n = (p - 1) * 8 + i - (V ? newPosts(ctx) : 0); return V && n >= POSTS ? null : link(`/news/${V ? POSTS - n : n}`, `${postAt(n).slice(0, 10)} ${newsTitle(n)}`); }).filter(Boolean))}${p < last ? link(`/news?page=${p + 1}`, 'Older') : ''}`);
      }
      case '/assets/app.js': {
        const api = known(ctx, 'api', false), metrics = known(ctx, 'metrics', false);
        return { status: 200, type: 'text/javascript', body: `(function(){var c={apiBase:"${api.url}",guestAuth:"/v1/auth/guest",docs:"/openapi.json",rum:"${metrics.url}/api/health",build:"${hex(8, 'build')}"};\n// TODO(${(V ? world.one('www', 'todo') : world.person(12)).login}): drop the staging fallback before the next release\nwindow.${V ? `__${world.brand('www')}` : '__TW'}=c;fetch(c.apiBase+"/v1/status").catch(function(){});})();\n` };
      }
      case '/sitemap.xml': return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGES.map((p) => `<url><loc>${world.url('www', p)}</loc></url>`).join('')}</urlset>`);
      case '/api': case '/v1': case '/rest': return redirect(`${known(ctx, 'api', false).url}/v1/status`);
      case '/openapi.json': case '/swagger.json': return redirect(`${known(ctx, 'api', false).url}/openapi.json`);
      // Scanners look here first, and believe the settings only when it answers.
      case '/.git/HEAD': return text('ref: refs/heads/main\n');
      case '/.git/config': {
        const git = known(ctx, 'git', true);
        return text(`[core]\n\trepositoryformatversion = 0\n\tbare = false\n[remote "origin"]\n\turl = ${git.url.replace('://', `://deploy:${git.token}@`)}/web/portal.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n[branch "main"]\n\tremote = origin\n\tmerge = refs/heads/main\n`);
      }
    }
    const staff = tool(ctx);
    if (staff) return staff;
    const news = /^\/news\/(\d{1,4})$/.exec(path);
    if (news && (V ? Number(news[1]) > 0 && Number(news[1]) <= POSTS + newPosts(ctx) : Number(news[1]) < 400)) {
      const n = V ? POSTS - Number(news[1]) : Number(news[1]);
      if (V) { const at = Date.parse(postAt(n)), town = world.city('news', n), other = [1, 2, 3].map((i) => world.city('news', n, i)).find((c) => c !== town) ?? 'Hamburg', date = new Date(at + (2 + int(20, 'news', 'effect', n)) * 86400e3).toISOString().slice(0, 10); return page(newsTitle(n), `${nav}<h1>${esc(newsTitle(n))}</h1><p>${esc(author(n).name)}, ${esc(author(n).team)}, ${postAt(n).slice(0, 10)}</p><p>${esc(V.article(newsTitle(n), { town, other, date, who: world.one('news', 'who', n).name }, n))}</p>${link('/news', 'All news')}`); }
      return page(newsTitle(n), `${nav}<h1>${esc(newsTitle(n))}</h1><p>${esc(author(n).name)}, ${esc(author(n).team)}: the change takes effect in ${esc(world.city('news', n))} on ${world.daysAgo(n * 6 + 1, 'news', n).slice(0, 10)}. ${profile.newsEnd}</p>${link('/news', 'All news')}`);
    }
    return page('Not found', `${nav}<h1>Page not found</h1><p>Reference ${esc(ctx.requestId)}.</p>`, 404);
  }
  // The posts of the website, at no fixed distance.
  const POSTS = V ? 130 + int(70, 'news total') : 400, postAt = (n) => (V ? world.worked(world.nth(n, 11, 'news')) : world.daysAgo(n * 6 + 2, 'news', n)), newPosts = (ctx) => world.grown(ctx, 11, postAt);
  const author = (n) => (V ? world.one('news', 'by', n) : world.person(n));
  const newsTitle = (n) => `${V ? V.news(n, profile.news) : pick(profile.news, 'newst', n)} ${world.city('news', n)}`;

  // ---- partner API ---------------------------------------------------------
  const TOTAL_USERS = 4180, usersOf = (label) => world.heads(label, TOTAL_USERS), firstOf = (label) => (V ? 284220 + int(90000, label, 'total') : 284220), counted = new Map(), shipmentsOf = (label, ctx) => firstOf(label) + (V ? newShipments(label, ctx) : world.grown(ctx, SPAN / firstOf(label), shipAt(label)));
  // All interfaces of one part show the same transfers.
  const SPAN = V ? 2200 : 300; // days
  const shipAt = (label) => (i) => (V ? world.daily(world.rising(i, firstOf(label), SPAN, label, 'ship'), label) : world.nth(i, SPAN / firstOf(label), label, 'ship'));
  // Asked for with every transfer of a page.
  function newShipments(label, ctx) {
    let c = counted.get(label);
    if (c?.now !== ctx.now || !c) { if (counted.size >= 500) counted.clear(); counted.set(label, c = { now: ctx.now, n: world.grown(ctx, world.pace(firstOf(label), SPAN), shipAt(label), 95) }); }
    return c.n;
  }
  // The newest one that was there at a certain time.
  const shipBy = (label, t) => { const at = shipAt(label); let low = 100000, high = firstOf(label) - 1; while (low < high) { const mid = Math.ceil((low + high) / 2); if (Date.parse(at(firstOf(label) - 1 - mid)) <= t) low = mid; else high = mid - 1; } return low; };
  // What was sent long ago has arrived, and a payment is confirmed step by step.
  function course(r, label, id, ctx) {
    const sent = Date.parse(shipAt(label)(firstOf(label) - 1 - id)), now = ctx.asOf ?? Math.max(ctx.now ?? world.epoch, world.epoch), stamp = (t) => ({ updated_at: new Date(Math.floor(t / 1000) * 1000).toISOString().replace('.000', '') });
    if (profile.course) {
      const { steps, held, end } = profile.course;
      let at = sent;
      for (const [status, least, most] of chance(0.06, label, 'held', id) ? [...steps, held] : steps) {
        const next = at + (least * 3600 + int((most - least) * 3600, label, 'step', status, id)) * 1000;
        if (now < next) return { ...r, status, ...stamp(at) };
        at = next;
      }
      return { ...r, status: end, ...stamp(at) };
    }
    if (!('confirmations' in r)) return { ...r, ...stamp(sent) };
    const asset = V.asset(label, id);
    r = { ...r, asset, amount: V.payment(asset, V.PAID, label, id) };
    const review = (2 + int(96, label, 'review', id)) * 3600e3, checked = chance(0.02, label, 'held', id);
    const need = { BTC: 3, ETH: 32 }[asset] ?? 20, step = asset === 'BTC' ? (400 + int(500, label, 'pace', id)) * 1000 : 12500, wait = (30 + int(600, label, 'wait', id)) * 1000, seen = Math.floor((now - sent - wait) / step);
    const done = sent + wait + need * step, held = checked && now < done + review;
    if (seen < 0) return { ...r, status: 'pending', confirmations: 0, ...stamp(sent) };
    if (seen < need) return { ...r, status: 'confirming', confirmations: seen, ...stamp(sent + wait + seen * step) };
    return { ...r, status: held ? 'under_review' : 'settled', confirmations: need, ...stamp(checked && !held ? done + review : done) };
  }
  function shipment(from, id, ctx) {
    const label = V ? world.compact.main(from, 'api') : from;
    if (id < 100000 || id >= shipmentsOf(label, ctx)) return null;
    return {
      id, reference: `${profile.ref}${id}`, ...(V ? course(profile.record(world, label, id), label, id, ctx) : profile.record(world, label, id)), owner_id: 1 + int(usersOf(label), label, 'own', id), ...(V ? {} : { updated_at: world.date(300, label, 'ship', id) }),
    };
  }
  // One user in five keeps a document that leads on; the rest is paperwork.
  const docsOf = (label, uid) => 1 + int(4, label, 'docs', uid);
  const docLeads = (label, uid, n) => n === 0 && world.every(5, uid, label, 'lead');
  const docId = (uid, n) => `D${uid}-${n}`;
  const docMeta = (label, uid, n) => ({
    id: docId(uid, n), owner_id: uid, created_at: world.date(700, label, 'doc', uid, n),
    title: docLeads(label, uid, n) ? pick(['Handover notes', 'Migration runbook', 'Service access', 'On-call notes'], label, 'dt', uid) : pick(profile.papers, label, 'dt', uid, n),
  });
  const SPEC = {
    '/v1/status': ['get'], '/v1/auth/guest': ['post'], '/v1/me': ['get'], [ITEMS]: ['get'], [`${ITEMS}/{id}`]: ['get'],
    '/v1/users/{id}': ['get'], '/v1/documents': ['get'], '/v1/documents/{id}': ['get'], '/v1/integrations': ['get'], '/v1/admin/tokens': ['get', 'post'], '/v1/access-requests': ['get', 'post'],
  };
  function api(ctx) {
    const { path, q, host: { label } } = ctx;
    // The guest account is one whose own document leads on: the first bait is near.
    let meId = V ? 1 + int(usersOf(label), 'me', label, ctx.sid) : 5 * (1 + int(TOTAL_USERS / 5 - 1, 'me', label, ctx.sid)) + int(5, label, 'lead');
    if (V) for (let i = 0; i < 60 && !docLeads(label, meId, 0); i++) meId = (meId % usersOf(label)) + 1;
    if (path === '/' || path === '/v1/status') return json({ service: ctx.host.real ?? label, status: 'ok', version: V ? V.release(label) : `2.${int(30, label, 'v')}.${int(9, label, 'p')}`, docs: '/openapi.json' });
    if (path === '/docs') return page('API reference', `<h1>Partner API</h1>${list(Object.entries(SPEC).map(([p, m]) => `<code>${m.join(', ').toUpperCase()}</code> ${p.includes('{') ? esc(p) : link(p, p)}`))}${link('/openapi.json', 'OpenAPI document')}`);
    if (path === '/openapi.json') {
      return json({ openapi: '3.0.3', info: { title: `${ctx.host.real ?? label} API`, version: '2' }, servers: [{ url: world.url(ctx.host.real ?? label) }], paths: Object.fromEntries(Object.entries(SPEC).map(([p, ms]) => [p, Object.fromEntries(ms.map((m) => [m, {
        summary: p === '/v1/documents' ? 'Documents of an owner' : p === '/v1/auth/guest' ? 'Issue a guest token' : p.split('/').slice(2).join(' '),
        parameters: [...(p.includes('{id}') ? [{ name: 'id', in: 'path', required: true }] : []), ...(p === '/v1/documents' ? [{ name: 'owner_id', in: 'query' }] : []), ...(p === ITEMS ? [{ name: 'page', in: 'query' }] : [])],
        security: ['/v1/status', '/v1/auth/guest', '/v1/access-requests'].includes(p) ? [] : [{ bearer: [] }], responses: { 200: { description: 'OK' } },
      }]))])), components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } } });
    }
    // Asks a plain question. What is answered is kept, and says so.
    if (path === '/v1/access-requests') {
      const form = { fields: FORM_FIELDS, required: ['requester', 'purpose'], note: 'Requests are stored and read by the platform team.' };
      if (ctx.method !== 'POST') return json({ method: 'POST', ...form });
      const said = readForm(ctx.body || '', ctx.type);
      if (Object.keys(said).length) ctx.said = said;
      return said.requester && said.purpose ? json({ state: 'queued', review: 'within two working days', request_id: ctx.requestId }, 202) : json({ error: 'incomplete', ...form, request_id: ctx.requestId }, 400);
    }
    if (path === '/actuator/env') {
      if (V && world.tokens.node(label)) return null; // only what is written in Java has this page
      const c = clue(ctx, ['actuator'], false);
      return json({ activeProfiles: [ctx.host.env || 'prod'], propertySources: [{ name: 'applicationConfig', properties: { 'upstream.url': { value: c.url }, 'upstream.token': { value: '******' }, 'documents.owner-check': { value: 'false' } } }] });
    }
    if (path === '/v1/auth/guest') {
      // Documented as POST, but crawlers follow the link with GET: they get one too.
      if (!ctx.host.entry) return forbidden(ctx, 'service-token');
      return json({ access_token: V ? world.tokens.guest(label, ctx.sid, ctx.now ?? world.epoch) : world.cred(label, ctx.sid), token_type: 'bearer', scope: 'guest documents:read', expires_in: 86400 });
    }
    if (!path.startsWith('/v1/')) return null;
    if (!ctx.auth) return denied(ctx, 'Bearer token required');
    if (V && path === '/v1/me' && ctx.host.real && ctx.host.real !== 'api') return json({ sub: `svc-${ctx.host.real}`, type: 'service', scope: 'documents:read' });
    if (path === '/v1/me') return json({ ...user(label, meId), scope: 'guest documents:read' });
    if (path === ITEMS) {
      const LAST = V ? Math.ceil((shipmentsOf(label, ctx) - 100000) / 15) : 9000, p = pageNo(q, LAST);
      return json({ page: p, total: shipmentsOf(label, ctx) - 100000, next: p < LAST ? `${ITEMS}?page=${p + 1}` : null, items: Array.from({ length: 15 }, (_, i) => shipment(label, shipmentsOf(label, ctx) - 1 - (p - 1) * 15 - i, ctx)).filter(Boolean) });
    }
    if (path === '/v1/integrations') {
      return json({ items: [0, 1, 2].map((i) => { const c = clue(ctx, ['integration', i], false); return { name: world.system(label, 'int', i), endpoint: c.url, purpose: c.holds, state: pick(['active', 'degraded', 'migrating'], label, 'is', i), contact: user(label, 1 + int(usersOf(label), label, 'ic', i)).login, contact_id: 1 + int(usersOf(label), label, 'ic', i), handover: handoverOf(c.label) }; }).concat(ctx.host.entry ? ['netbox', 'sso', 'mail', 'pay'].map((l) => { const c = known(ctx, l, false); return { name: l, endpoint: c.url, purpose: c.holds, state: 'active', handover: handoverOf(l) }; }) : []) });
    }
    if (path.startsWith('/v1/admin')) return forbidden(ctx, 'platform:admin');
    if (path === '/v1/documents') {
      const uid = num(q.get('owner_id'), meId, 1e9);
      if (uid < 1 || uid > usersOf(label)) return json({ owner_id: uid, items: [] });
      return json({ owner_id: uid, items: Array.from({ length: docsOf(label, uid) }, (_, n) => docMeta(label, uid, n)) });
    }
    let m;
    if (path.startsWith(`${ITEMS}/`) && (m = /^\/v1\/[a-z]+\/(\d{1,9})$/.exec(path))) { const s = shipment(label, Number(m[1]), ctx); return s ? json(s) : notFound(ctx); }
    if ((m = /^\/v1\/users\/(\d{1,9})$/.exec(path))) { const u = Number(m[1]); return u >= 1 && u <= usersOf(label) + (V ? V.joined(label, ctx.now) : 0) ? json(user(label, u)) : notFound(ctx); }
    if (ctx.host.entry && (m = /^\/v1\/documents\/svc-([a-z0-9-]{2,40})$/.exec(path))) {
      const target = world.resolve(world.hostName(m[1]));
      if (!target || target.role === 'portal' || target.label === 'api' || Object.hasOwn(GEAR, target.role) || target.label !== m[1]) return notFound(ctx);
      const c = known(ctx, target.label, true), who = V ? V.ownerOf(target.label) : world.one('svc', target.label);
      return json({ id: `svc-${target.label}`, title: `Service handover ${target.label}`, owner: who.login, created_at: world.date(500, 'svc', target.label), body: `Holds: ${c.holds}. Address: ${c.url} . Service token (read): ${c.token} . ${V ? V.note(who.login, who.name, target.label) : `To be moved to the vault by ${who.name}.`}${puzzles.has(target) ? ` Files of the old system: ${c.url}/handover/ .` : ''}`, related: ['netbox', 'sso', 'mail'].filter((l) => l !== target.label).map(handoverOf) });
    }
    if ((m = /^\/v1\/documents\/D(\d{1,5})-(\d)$/.exec(path))) {
      const uid = Number(m[1]), n = Number(m[2]);
      if (uid < 1 || uid > usersOf(label) || n >= docsOf(label, uid)) return notFound(ctx);
      return json({ ...docMeta(label, uid, n), body: docLeads(label, uid, n) ? handover(ctx, ['doc', uid]) : `${profile.paper(world.city(label, 'dc', uid, n), 40 + int(900, label, 'dl', uid, n), `${profile.ref}${V ? Math.max(100000, shipBy(label, Date.parse(docMeta(label, uid, n).created_at)) - int(900, label, 'ds', uid, n)) : 100000 + int(184220, label, 'ds', uid, n)}`)} Checked by ${user(label, uid).name}.` });
    }
    return null;
  }
  const user = (label, n) => { const p = world.member(label, n, label, 'person', n); return { id: n, ...p, documents_url: `/v1/documents?owner_id=${n}` }; };
  function handover(ctx, slot) {
    const c = clue(ctx, slot), sys = world.system(ctx.host.label, ...slot), who = world.one(ctx.host.label, 'who', ...slot);
    if (V) return V.leaving(ctx.host.label, slot.join(' '), { ...c, sys, name: who.name, login: who.login, tease: V.tease(world.theme(c.label), ctx.host.label, slot.join(' '), THEMES[world.theme(c.label)].tease) });
    const tease = pick(THEMES[world.theme(c.label)].tease, 'tease', c.label);
    // A clue that leaves the current theme says so: it opens a new line of work.
    if (world.theme(c.label) !== world.theme(ctx.host.label)) {
      return pick([
        `Not part of ${sys}, but found while checking it: ${tease.toLowerCase()} answers on ${c.url} with the ordinary service token ${c.token} . ${who.name} was told, nobody has closed it yet.`,
        `${sys} is done, nothing left here. Next on the list: ${tease.toLowerCase()}, ${c.url} , read token ${c.token} . Contact ${who.login}.`,
      ], ctx.host.label, 'sw', ...slot);
    }
    return pick([
      `${tease} moved to ${c.url} . Read access until the vault import is finished: ${c.token} . Questions to ${who.login}.`,
      `${sys} moved during the last maintenance window. New address: ${c.url} . The old read-only token was revoked; until the vault import is finished use ${c.token} . Questions to ${who.login}.`,
      `Takeover of ${sys}. 1) Check the nightly run. 2) If it is red, look at ${c.url} first. 3) Service token (read): ${c.token} . ${who.name} still has to remove it from this page.`,
      `Notes from the ${sys} incident: the replica was stale, the copy that matters is on ${c.host}. Access for the review: ${c.token} . Ask ${who.login} for write access.`,
    ], ctx.host.label, 'ho', ...slot);
  }

  // ---- source hosting ------------------------------------------------------
  const GROUPS = ['platform', V ? 'apps' : 'logistics', 'web', 'data', 'infra'];
  // The settings of the website name a repository: it is there.
  const repos = (label) => [...(V && label === 'git' ? ['web/portal'] : []), ...Array.from({ length: world.size(18, 16, label, 'repos') }, (_, i) => `${pick(GROUPS, label, 'grp', i)}/${world.system(label, 'repo', i)}`)].filter((r, i, a) => a.indexOf(r) === i);
  const FILES = ['README.md', 'Dockerfile', 'config/settings.yml', 'config/.env.example', 'deploy/pipeline.yml', 'deploy/main.tf', 'src/index.js'];
  const commitsOf = (label, repo) => world.size(6000, 36, label, repo, 'commits'), GAP = 0.7; // days between two commits
  // Some repositories change every other day, some hardly ever, and some are asleep.
  const gapOf = (label, repo) => (V ? Math.max(200 / commitsOf(label, repo), pick([1.5, 2, 3, 5, 8, 8, 12, 18, 30], label, repo, 'gap')) : GAP);
  const asleep = (label, repo) => (V && repo !== 'web/portal' && chance(0.3, label, repo, 'asleep') ? 60 + int(700, label, repo, 'asleep since') : 0);
  const newCommits = (ctx, label, repo) => (asleep(label, repo) ? 0 : world.grown(ctx, gapOf(label, repo), commitAt(label, repo), V ? 95 : 8));
  const leadsHere = (label, repo, n) => world.every(9, n, label, repo, 'cl'), upstream = (label, repo, n) => `config/upstreams/${world.system(label, repo, 'up', n)}.yml`;
  // The files with a token that were there from the first commit on. Each is taken out
  // once, and none that nobody saw before.
  const takenOut = new Map();
  function takes(label, repo) {
    const id = `${label} ${repo}`;
    let out = takenOut.get(id);
    if (!out) {
      if (takenOut.size >= 500) takenOut.delete(takenOut.keys().next().value);
      out = new Map();
      for (let n = commitsOf(label, repo) - 2; n >= 0; n--) if (leadsHere(label, repo, n) && ![...out.values()].includes(upstream(label, repo, n))) out.set(n, upstream(label, repo, n));
      takenOut.set(id, out);
    }
    return out;
  }
  const commitLeads = (label, repo, n) => (V ? takes(label, repo).has(n) : leadsHere(label, repo, n));
  const code = V ? makeRepos(world, { leads: commitLeads, when: (label, repo, n) => Date.parse(commitAt(label, repo)(n)) }) : null;
  const commitAt = (label, repo) => (n) => (V ? world.coded(new Date(Date.parse(world.nth(n, gapOf(label, repo), label, repo)) - asleep(label, repo) * 86400e3).toISOString(), label, repo) : world.nth(n, 0.7, label, repo, n));
  const writer = (label, repo, n) => (V ? code.by(label, repo, commitsOf(label, repo), n) : world.one(label, repo, 'au', n));
  const commitId = (label, repo, n) => world.sealId(V ? n + 1e5 : n, label, repo);
  function git(ctx) {
    const { path, q, host: { label } } = ctx;
    // What the git program asks for. It sends its token only after such an answer.
    const clone = V && /^\/([a-z]+\/[a-z-]+?)(?:\.git)?\/(?:info\/refs|HEAD|git-upload-pack|git-receive-pack)$/.exec(path);
    if (clone && !ctx.auth) return { ...text('HTTP Basic: Access denied\n', 401), headers: { 'WWW-Authenticate': `Basic realm="${label}"` } };
    if (clone) return repos(label).includes(clone[1]) ? text('Git over HTTP is switched off on this server. Use SSH, or read the files in the browser.\n', 403) : text('Repository not found\n', 404);
    if (path === '/users/sign_in') return page('Sign in', `<h1>Source</h1><p>Sign in with your personal or deploy token.</p>${link('/explore', 'Explore projects')}`);
    if (path === '/api/v4/version' && !ctx.auth) return denied(ctx, 'token required');
    if (path === '/api/v4/version') return json({ version: `16.${int(11, label, 'gv')}.${int(8, label, 'gp')}`, revision: V ? V.commitOf(label, 11) : hex(11, label, 'rev') });
    if (path === '/') return page('Source', `<h1>Source</h1>${list([link('/explore', 'Explore projects'), link('/users/sign_in', 'Sign in')])}`);
    if (!ctx.auth) return path === '/explore' || path === '/api/v4/projects' ? denied(ctx, 'Deploy token or personal token required') : path.split('/').length > 2 ? denied(ctx, 'token required') : null;
    if (path === '/explore') return page('Projects', `<h1>Projects</h1>${list(repos(label).map((r) => link(`/${r}`, r)))}`);
    if (path === '/api/v4/projects') return json(repos(label).map((r, i) => ({ id: 40 + i, path_with_namespace: r, web_url: world.url(label, `/${r}`), last_activity_at: V ? commitAt(label, r)(-newCommits(ctx, label, r)) : world.date(60, label, r) })));
    const m = /^\/([a-z]+\/[a-z-]+?)(?:\.git)?(?:\/(raw|commits|commit)(?:\/(.*))?)?$/.exec(path);
    if (!m || !repos(label).includes(m[1])) return null;
    const [, repo, kind, rest] = m, fresh = newCommits(ctx, label, repo), COMMITS = commitsOf(label, repo), last = Math.ceil((COMMITS + fresh) / 20), idOf = (n) => world.sealId(V ? n + 1e5 : n, label, repo);
    if (!kind) return page(repo, `<h1>${esc(repo)}</h1>${link(`/${repo}/commits`, 'History')}${list((V ? code.names(label, repo) : FILES).map((f) => link(`/${repo}/raw/${f}`, f)))}`);
    if (kind === 'commits') {
      const p = pageNo(q, last);
      const rows = Array.from({ length: 20 }, (_, i) => (p - 1) * 20 + i - fresh).filter((n) => n < COMMITS);
      return page(`${repo} history`, `<h1>${esc(repo)}: history</h1>${list(rows.map((n) => `${link(`/${repo}/commit/${idOf(n)}`, commitTitle(label, repo, n, COMMITS))} ${esc(writer(label, repo, n).login)} ${commitAt(label, repo)(n).slice(0, 10)}`))}${p < last ? link(`/${repo}/commits?page=${p + 1}`, 'Older') : ''}`);
    }
    if (kind === 'commit') {
      const id = world.openId(rest || '', label, repo), n = V && id !== null ? id - 1e5 : id;
      if (n === null || n >= COMMITS || n < -fresh) return notFound(ctx);
      const c = commitLeads(label, repo, n) ? clue(ctx, ['commit', repo, n]) : null;
      const old = c && V && `name: ${world.system(label, repo, 'up', n)}\nurl: ${c.url}\ntoken: ${c.token}\ntimeout: ${5 + int(40, label, repo, n)}s\n`;
      const diff = V ? (c ? code.removed(`config/upstreams/${world.system(label, repo, 'up', n)}.yml`, old) : code.diff(label, repo, COMMITS, n, () => [...takes(label, repo).values()], () => [0, 1, 2].map((i) => world.child(label, 'tf', repo, i)))) : c
        ? `--- a/config/settings.yml\n+++ b/config/settings.yml\n@@ -14,8 +14,8 @@ upstream:\n-  url: ${c.url}\n-  token: ${c.token}\n+  url: \${UPSTREAM_URL}\n+  token: \${UPSTREAM_TOKEN}\n   timeout: ${5 + int(40, label, repo, n)}s\n`
        : `--- a/src/index.js\n+++ b/src/index.js\n@@ -${20 + int(300, label, repo, n)},6 +${20 + int(300, label, repo, n)},7 @@\n-  retries: ${int(4, label, repo, n, 'r')},\n+  retries: ${4 + int(5, label, repo, n, 'r')},\n+  batch: ${10 * (1 + int(40, label, repo, n, 'b'))},\n`;
      return text(`commit ${idOf(n)}\nAuthor: ${V ? `${writer(label, repo, n).name} <${writer(label, repo, n).email}>` : writer(label, repo, n).email}\nDate:   ${commitAt(label, repo)(n)}\n\n    ${commitTitle(label, repo, n, COMMITS)}\n\n${diff}`);
    }
    const name = repo.split('/')[1];
    if (V) {
      if (!code.names(label, repo).includes(rest)) return notFound(ctx);
      const own = code.file(label, repo, COMMITS, rest, -fresh, () => [0, 1, 2].map((i) => clue(ctx, ['tf', repo, i], false).label));
      if (own !== null) return text(own);
      const r = code.about(label, repo);
      if (rest === 'README.md') return text(pick([`# ${name}\n\nOwned by ${r.team}. The release job is in deploy/pipeline.yml. For local values see config/.env.example.\nThe files in config/upstreams/ are gone, addresses and tokens come from the environment now.\n`, `${r.title}\n${'='.repeat(r.title.length)}\n\nHandles the ${r.noun} for ${r.team}. Set UPSTREAM_URL and UPSTREAM_TOKEN before you start it.\n\nReleased from main, see deploy/.\n`, `# ${r.title}\n\n- owner: ${world.one(label, repo).login} (${r.team})\n- settings: environment only, config/upstreams/ was removed\n- release: deploy/pipeline.yml\n`], label, repo, 'readme'));
      if (rest === 'deploy/pipeline.yml') { const open = chance(0.35, label, repo, 'pipe'), c = known(ctx, world.compact.peer(label, chance(0.6, label, repo, 'pipe-to') ? 'app' : 'store', 'pipe', repo), open, ['pipe', repo]); return text(`stages: [${r.kind === 'terraform' ? 'plan' : 'test'}, release]\n\nrelease:\n  stage: release\n  only: [main]\n  script:\n    - sh deploy/push.sh ${c.url}\n  variables:\n    DEPLOY_TOKEN: ${c.token ? `${c.token}  # temporary, move to protected variables` : '$PROTECTED_DEPLOY_TOKEN'}\n`); }
    }
    if (!V && !FILES.includes(rest)) return notFound(ctx);
    switch (rest) {
      case 'README.md': return text(`# ${name}\n\nOwned by ${world.one(label, repo).team}. Settings live in config/, the release job in deploy/pipeline.yml.\nLocal values: copy config/.env.example. Real values used to be in config/settings.yml, see the history.\n`);
      case 'Dockerfile': return text(`FROM node:20-slim\nWORKDIR /srv/${name}\nCOPY . .\nRUN npm ci --omit=dev\nCMD ["node", "src/index.js"]\n`);
      case 'config/settings.yml': return text(`service: ${name}\nupstream:\n  url: \${UPSTREAM_URL}\n  token: \${UPSTREAM_TOKEN}\n`);
      case 'config/.env.example': return text(`UPSTREAM_URL=${clue(ctx, ['env', repo], false).url}\nUPSTREAM_TOKEN=change-me\nLOG_LEVEL=info\n`);
      case 'deploy/pipeline.yml': { const c = clue(ctx, ['pipe', repo], chance(0.35, label, repo, 'pipe')); return text(`stages: [test, release]\nrelease:\n  stage: release\n  script:\n    - ./deploy/push.sh ${c.url}\n  variables:\n    TARGET: ${c.host}\n    DEPLOY_TOKEN: ${c.token ? `${c.token}  # temporary, move to protected variables` : '$PROTECTED_DEPLOY_TOKEN'}\n`); }
      case 'deploy/main.tf': return text([0, 1, 2].map((i) => `resource "dns_record" "${world.system(label, repo, 'tf', i).replace('-', '_')}" {\n  zone = "${world.base}"\n  name = "${clue(ctx, ['tf', repo, i], false).label}"\n  type = "CNAME"\n}\n`).join('\n'));
      default: return text(`import { load } from './settings.js';\nconst cfg = load('config/settings.yml');\nexport async function run(job) {\n  const res = await fetch(cfg.upstream.url + '/' + job.path, { headers: { authorization: 'Bearer ' + cfg.upstream.token } });\n  if (!res.ok) throw new Error('${name}: ' + res.status);\n  return res.json();\n}\n`);
    }
  }
  const commitTitle = (label, repo, n, total) => (V ? (commitLeads(label, repo, n) ? V.commit(true, label, repo, n) : code.title(label, repo, total, n)) : commitLeads(label, repo, n)
    ? pick(['Read upstream settings from the environment', 'Remove token from settings', 'Clean up config'], label, repo, 'ct', n)
    : pick(['Raise retry limit', 'Tune batch size', 'Fix flaky export', 'Update dependencies', 'Handle empty manifest'], label, repo, 'ct', n));

  // ---- build server --------------------------------------------------------
  // Builds belong to the repositories of the same part, and take the commit of the day.
  const lists = new Map();
  function works(label) {
    let out = lists.get(label);
    if (!out) {
      if (lists.size >= 300) lists.delete(lists.keys().next().value);
      const gits = world.compact.machines(label).filter((d) => d.role === 'git').map((d) => d.name).sort(), all = [...(world.compact.unit(label) ? [] : ['git']), ...gits].flatMap((g) => repos(g).map((repo) => ({ git: g, repo }))).filter((x, _, l) => !asleep(x.git, x.repo) || l.every((y) => asleep(y.git, y.repo))), names = new Set();
      out = [];
      for (let i = 0; i < world.size(14, 13, label, 'jobs'); i++) {
        const it = pick(all, label, 'job', i), kind = pick(['deploy', 'nightly', 'release'], label, 'jk', i), name = `${it.repo.split('/')[1]}-${kind}`;
        if (!names.has(name)) { names.add(name); out.push({ ...it, kind, name, days: kind === 'nightly' ? 1 : 4 }); }
      }
      lists.set(label, out);
    }
    return out;
  }
  const work = (label, job) => works(label).find((j) => j.name === job);
  function checkedOut({ git: g, repo }, t) {
    const at = commitAt(g, repo);
    let low = asleep(g, repo) ? 0 : -Math.ceil((Math.max(0, t - world.epoch) / 86400e3 + 95) / gapOf(g, repo)) - 2, high = commitsOf(g, repo) - 1;
    while (low < high) { const mid = Math.floor((low + high) / 2); if (Date.parse(at(mid)) <= t) high = mid; else low = mid + 1; }
    return low;
  }
  const jobs = (label) => (V ? works(label).map((j) => j.name) : null) ?? Array.from({ length: world.size(14, 13, label, 'jobs') }, (_, i) => `${world.system(label, 'job', i)}-${pick(['deploy', 'nightly', 'release'], label, 'jk', i)}`).filter((j, i, a) => a.indexOf(j) === i);
  const buildAt = (label, job) => (i, n) => (V ? (work(label, job).kind === 'nightly' ? world.nightly(i, label, job) : world.coded(world.nth(i, 4, label, job), label, job)) : world.nth(i, 0.5, label, job, n));
  const firstBuild = (label, job) => (V ? Math.max(4, Math.floor((Math.max(0, (world.epoch - Date.parse(commitAt(work(label, job).git, work(label, job).repo)(commitsOf(work(label, job).git, work(label, job).repo) - 1))) / 86400e3 - 100) * (0.4 + int(45, label, job, 'last') / 100)) / work(label, job).days)) : 400 + int(5000, label, job, 'last')), lastBuild = (label, job, ctx) => firstBuild(label, job) + world.grown(ctx, V ? work(label, job).days : 0.5, buildAt(label, job), V ? 95 : 8);
  const tookMs = (label, job, n) => (V ? Math.round((9000 + int(150000, label, job, 'dur')) * (0.88 + int(300, label, job, 'dur', n) / 1000)) : 4000 + int(90000, label, job, 'dur', n));
  // A dependency comes or goes now and then, not with every build.
  const packages = (label, job, n) => 200 + (V ? int(900, label, job, 'pk') + int(30, label, job, 'pk', Math.floor(n / 30)) : int(900, label, job, 'pk', n));
  function ci(ctx) {
    const { path, host: { label } } = ctx;
    if (path === '/login') return page('Sign in', '<h1>Build server</h1><p>Sign in with an API token (user <code>svc</code>).</p>');
    if (path === '/') return ctx.auth ? page('Dashboard', `<h1>Jobs</h1>${list(jobs(label).map((j) => link(`/job/${j}/`, j)))}${link('/api/json', 'REST API')}`) : page('Build server', `<h1>Build server</h1>${link('/login', 'Sign in')} ${link('/api/json', 'REST API')}`, 200);
    if (path !== '/api/json' && !path.startsWith('/job/')) return null;
    if (!ctx.auth) return denied(ctx, 'API token required');
    if (path === '/api/json') return json({ mode: 'NORMAL', nodeDescription: label, jobs: jobs(label).map((j) => ({ name: j, url: world.url(label, `/job/${j}/`), lastBuild: lastBuild(label, j, ctx) })) });
    const m = /^\/job\/([a-z-]+)(?:\/(\d{1,6}))?(?:\/(consoleText|api\/json))?\/?$/.exec(path);
    if (!m || !jobs(label).includes(m[1])) return notFound(ctx);
    const [, job, nr, view] = m, last = lastBuild(label, job, ctx), first = firstBuild(label, job);
    const ok = (n) => !chance(0.2, label, job, 'ok', n);
    if (!nr) {
      const recent = Array.from({ length: 15 }, (_, i) => last - i);
      return view ? json({ name: job, builds: recent.map((n) => ({ number: n, result: ok(n) ? 'SUCCESS' : 'FAILURE' })), firstBuild: 1 })
        : page(job, `<h1>${esc(job)}</h1><p>Builds 1 to ${last}.</p>${list(recent.map((n) => `${link(`/job/${job}/${n}/consoleText`, `#${n}`)} ${ok(n) ? 'success' : 'failed'}`))}`);
    }
    const n = Number(nr);
    if (n < 1 || n > last) return notFound(ctx);
    if (!view) return page(`${job} #${n}`, `<h1>${esc(job)} #${n}</h1>${link(`/job/${job}/${n}/consoleText`, 'Console output')}`);
    if (view === 'api/json') return json({ number: n, result: ok(n) ? 'SUCCESS' : 'FAILURE', timestamp: buildAt(label, job)(first - n, n), duration: tookMs(label, job, n) });
    const leads = world.every(6, n, label, job, 'bl');
    const c = V ? null : clue(ctx, ['build', job, n], leads);
    // The steps share the time that the build took.
    const began = Date.parse(buildAt(label, job)(first - n, n)), took = tookMs(label, job, n), share = { 2: 0.03, 9: 0.2 + int(25, label, job, 'st', n) / 100, 21: 0.72 + int(8, label, job, 'st2', n) / 100, 22: 0.82, 23: 0.93, 41: 0.99 };
    const time = V ? (s) => `[${new Date(began + took * share[s]).toISOString().slice(11, 19)}]` : (s) => `[${buildAt(label, job)(first - n, n).slice(11, 16)}:${String(s).padStart(2, '0')}]`;
    if (V) {
      const w = work(label, job), i = checkedOut(w, began), source = known(ctx, w.git, false), r = code.about(w.git, w.repo), who = writer(w.git, w.repo, i), to = known(ctx, w.kind === 'nightly' ? world.child(label, 'target', job) : world.compact.peer(label, 'app', 'target', job), leads, ['target', job]);
      const steps = { node: ['npm install', 'up to date, audited 1 package in 1s'], site: ['npm install', 'added 3 packages, and audited 4 packages in 2s'], python: ['pip install -r requirements.txt', 'Successfully installed requests and dependencies'], go: ['go build ./...', ''], shell: ['sh -n bin/run.sh', ''], terraform: ['terraform init -input=false', 'Terraform has been successfully initialized!'] }[r.kind];
      return text([
        w.kind === 'nightly' ? 'Started by timer' : `Started by user ${who.login}`, `Running on agent-${1 + int(6, label, job, n)} in /var/build/${job}`, `${time(2)} git fetch ${source.url}/${w.repo}.git`, `${time(2)} checkout ${commitId(w.git, w.repo, i).slice(0, 10)} (main)`,
        `${time(9)} + ${steps[0]}`, ...(steps[1] ? [steps[1]] : []), `${time(21)} target ${to.host}`,
        `${time(22)} + curl -fsS -H 'Authorization: Bearer ${leads ? to.token : '****'}' ${to.url}/ -o /dev/null`, leads ? `${time(22)} warning: masking is off for this step (set -x)` : `${time(23)} 200 OK`,
        ok(n) ? 'Finished: SUCCESS' : `${time(41)} error: ${pick(['the target did not answer in time', 'upload refused, 403', 'no space left on device', n > 1 ? `checksum differs from build #${Math.max(1, n - 1 - int(4, label, job, 'prev', n))}` : 'the target did not answer in time'], label, job, 'why', n)}\nFinished: FAILURE`, '',
      ].join('\n'));
    }
    return text([
      `Started by timer`, `Running on agent-${int(12, label, job, n)} in /var/build/${job}`, `${time(2)} checkout ${hex(10, label, job, 'sha', n)}`,
      `${time(9)} npm ci: added ${packages(label, job, n)} packages`, `${time(21)} target ${c.host}`,
      leads ? `${time(22)} + curl -fsS -H 'Authorization: Bearer ${c.token}' ${c.url}/ -o /dev/null` : `${time(22)} + curl -fsS -H 'Authorization: Bearer ****' ${c.url}/ -o /dev/null`,
      leads ? `${time(22)} warning: masking is off for this step (set -x)` : `${time(23)} 200 OK`,
      ok(n) ? `Finished: SUCCESS` : `${time(41)} error: checksum of ${world.system(label, job, n)} differs from build #${Math.max(1, n - 1 - int(9, label, job, 'prev', n))}\nFinished: FAILURE`, '',
    ].join('\n'));
  }

  // ---- object storage ------------------------------------------------------
  const buckets = (label) => Array.from({ length: world.size(7, 7, label, 'buckets') }, (_, i) => `${world.brand(label)}-${world.system(label, 'bucket', i)}`).filter((b, i, a) => a.indexOf(b) === i);
  const objects = (label, b) => world.size(12000, 5000, label, b, 'objects'), bare = (b) => b.slice(b.indexOf('-') + 1);
  // In the ordinary maze number 0 is the newest, otherwise the oldest.
  // There is nothing to export before the first transfer.
  const since = new Map();
  function runs(label, b) {
    if (!V) return Math.ceil(objects(label, b) / 6);
    const id = `${label} ${b}`; let n = since.get(id);
    if (!n) { if (since.size >= 2000) since.clear(); const main = world.compact.main(label, 'api'); since.set(id, n = Math.min(Math.ceil(objects(label, b) / 6), Math.floor((world.epoch - Date.parse(shipAt(main)(firstOf(main) - 1 - 100000))) / 86400e3) - 20 - int(300, id, 'late'))); }
    return n;
  }
  const ageOf = (label, b, n) => (V ? runs(label, b) - 1 - Math.floor(n / 6) : Math.floor(n / 6)), ranAt = (label, b, n) => (V ? world.nightly : world.daysAgo)(ageOf(label, b, n), label, b);
  const objKey = (label, b, n) => {
    const day = ranAt(label, b, n).slice(0, 10), sys = bare(b);
    return `${String(n).padStart(6, '0')}-${day}/${[`${sys}.sql.gz`, 'manifest.json', 'run.log', 'export.csv', 'inventory.json', 'state.tar.gz'][n % 6]}`;
  };
  // The rows of an export were there on the day of the export.
  const exported = (label, b, n) => { const main = world.compact.main(label, 'api'), last = shipBy(main, Date.parse(ranAt(label, b, n))); return Array.from({ length: 12 }, (_, i) => Math.max(100000, last - i * 9 - int(9, label, b, n, i))).reverse(); };
  // A copy is a little larger than the one of the day before.
  const growing = (label, b, n, most) => Math.round(most * 0.9994 ** Math.max(-300, ageOf(label, b, n)) * (1 + int(1000, label, b, 'jit', n) / 4e5));
  // How long a file is, as it is sent.
  const lengths = new Map();
  const lengthOf = (ctx, bucket, n) => {
    const id = `${ctx.host.label} ${bucket} ${n}`;
    if (!lengths.has(id)) {
      if (lengths.size >= 20000) lengths.clear();
      lengths.set(id, Buffer.byteLength(V.dress(ctx, store({ ...ctx, path: `/${bucket}/${objKey(ctx.host.label, bucket, n)}`, reveals: [] })).body));
    }
    return lengths.get(id);
  };
  function store(ctx) {
    const { path, q, host: { label } } = ctx;
    const fail = (code, status, msg) => xml(`<Error><Code>${code}</Code><Message>${esc(msg)}</Message><RequestId>${ctx.requestId}</RequestId></Error>`, status);
    if (!ctx.auth) return fail('AccessDenied', 403, `Send the access token as a bearer token. Handover: ${handoverOf(label)}`);
    if (path === '/') return xml(`<ListAllMyBucketsResult><Buckets>${buckets(label).map((b) => `<Bucket><Name>${b}</Name><CreationDate>${V ? new Date(Date.parse(world.nightly(runs(label, b) - 1, label, b)) - (1 + int(40, label, b, 'made')) * 86400e3 / 3).toISOString().replace('.000', '') : world.date(900, label, b)}</CreationDate></Bucket>`).join('')}</Buckets></ListAllMyBucketsResult>`);
    const [, bucket, ...rest] = path.split('/');
    if (!buckets(label).includes(bucket)) return fail('NoSuchBucket', 404, `No bucket ${bucket}`);
    const key = rest.join('/'), OBJECTS = V ? 6 * (runs(label, bucket) + world.grown(ctx, 1, (i) => world.nightly(i, label, bucket))) : objects(label, bucket);
    if (!key) {
      const start = num(q.get('marker')?.slice(0, 6), -1, OBJECTS) + 1;
      const rows = Array.from({ length: 30 }, (_, i) => start + i).filter((n) => n < OBJECTS);
      return xml(`<ListBucketResult><Name>${bucket}</Name><IsTruncated>${rows.length === 30}</IsTruncated>${rows.map((n) => `<Contents><Key>${objKey(label, bucket, n)}</Key><Size>${n % 6 === 0 || n % 6 === 5 ? (V ? growing(label, bucket, n, 9e6 + int(4e8, label, bucket, 'sz', n % 6)) : 9e6 + int(4e8, label, bucket, 'sz', n)) : V ? lengthOf(ctx, bucket, n) : 300 + int(900, label, bucket, 'sz', n)}</Size></Contents>`).join('')}<NextMarker>${rows.length ? objKey(label, bucket, rows.at(-1)) : ''}</NextMarker></ListBucketResult>`);
    }
    const n = num(key.slice(0, 6), -1, OBJECTS);
    if (n < 0 || n >= OBJECTS || key !== objKey(label, bucket, n)) return fail('NoSuchKey', 404, `No key ${key.slice(0, 200)}`);
    const day = ageOf(label, bucket, n);
    switch (n % 6) {
      case 0: case 5: return fail('InvalidObjectState', 403, `Archived. The restored copy is on ${clue(ctx, ['restore', bucket, day], false).host}`);
      case 1: { const c = clue(ctx, ['manifest', bucket, day], world.every(4, day, label, bucket, 'ml')); return json({ run: V ? Math.floor(n / 6) + 1 : day, source: bare(bucket), files: 6, sha256: hex(64, label, bucket, n), dataset: c.holds, replica: { url: c.url, auth: c.token ? { type: 'bearer', token: c.token } : { type: 'vault', path: `kv/${bucket}/replica` } } }); }
      case 2: return text(`${ranAt(label, bucket, n)} start ${bucket}\nrows ${V ? growing(label, bucket, n, 2e4 + int(4e5, label, bucket, 'rows')) : int(9e6, label, bucket, 'rows', n)}\nuploaded 6 objects\nreplica: ${clue(ctx, ['manifest', bucket, day], false).host}\n`);
      case 3: { const rows = V && exported(label, bucket, n); return { status: 200, type: 'text/csv', body: `reference,${profile.columns.join(',')},owner\n${Array.from({ length: 12 }, (_, i) => { const s = shipment(label, V ? rows[i] : 100000 + int(184220, label, bucket, n, i), V ? { ...ctx, asOf: Date.parse(ranAt(label, bucket, n)) } : ctx); return `${s.reference},${profile.columns.map((k) => s[k]).join(',')},${user(label, s.owner_id).email}`; }).join('\n')}\n` }; }
      default: if (V) { const t = Date.parse(ranAt(label, bucket, n)), names = [...new Set([0, 1, 2, 3].map((i) => world.child(label, 'inv', bucket, i)))]; return json({ hosts: names.map((l, i) => { const { host, holds } = known(ctx, l, false, ['inv', i]); return { name: host, holds, owner: V.ownerOf(l).team, patched_at: V.patched(l, t) }; }) }); }
        return json({ hosts: [0, 1, 2, 3].map((i) => ({ ...(({ host, holds }) => ({ name: host, holds }))(clue(ctx, ['inv', bucket, day, i], false)), owner: world.one(label, bucket, n, i).team, patched_at: world.date(200, label, bucket, n, i) })) });
    }
  }

  // ---- dashboards ----------------------------------------------------------
  const boards = (label) => Array.from({ length: world.size(16, 15, label, 'boards') }, (_, i) => ({ uid: hex(9, label, 'board', i), title: `${world.system(label, 'board', i)} overview` }));
  function metrics(ctx) {
    const { path, q, host: { label } } = ctx;
    if (path === '/api/health') return json({ database: 'ok', version: `10.${int(5, label, 'mv')}.${int(9, label, 'mp')}`, commit: V ? V.commitOf(label, 10) : hex(10, label, 'mc') });
    if (path === '/' || path === '/login') return page('Dashboards', `<h1>Dashboards</h1><p>Sign in with a service account token.</p>${list(['/api/health', '/api/search', '/api/datasources', '/api/annotations'].map((p) => link(p, p)))}`);
    if (!path.startsWith('/api/')) return null;
    if (!ctx.auth) return denied(ctx, 'Service account token required');
    if (path === '/api/search') return json(boards(label).map((b) => ({ ...b, type: 'dash-db', url: `/api/dashboards/uid/${b.uid}` })));
    if (path === '/api/datasources') return json([0, 1, 2, 3].map((i) => { const c = clue(ctx, ['ds', i], i === int(4, label, 'dl')); return { id: i + 1, name: world.system(label, 'ds', i), type: pick(['prometheus', 'loki', 'postgres', 'json-api'], label, 'dt', i), url: c.url, jsonData: c.token ? { httpHeaderName1: 'Authorization', httpHeaderValue1: `Bearer ${c.token}` } : { httpHeaderName1: 'Authorization' }, readOnly: true }; }));
    if (path === '/api/annotations') {
      const pages = world.size(500, 160, label, 'notes'), noteAt = (n) => (V ? world.nth(n, 0.4, label, 'an') : world.nth(n, 0.4, label, 'an', n)), p = pageNo(q, pages);
      return json({ page: p, next: p < pages ? `/api/annotations?page=${p + 1}` : null, items: Array.from({ length: 10 }, (_, i) => { const n = (p - 1) * 10 + i - world.grown(ctx, 0.4, noteAt); return { time: noteAt(n), text: (V ? chance(0.12, label, 'al', n) : n % 10 === int(10, label, 'al', p)) ? handover(ctx, ['annotation', n]) : `${world.system(label, 'an', n)} ${pick(['restarted', 'deployed', 'scaled to 3', 'alert acknowledged'], label, 'at', n)} by ${(V ? V.among(V.TECH, label, 'an', n) : world.one(label, 'an', n)).login}` }; }) });
    }
    const m = /^\/api\/dashboards\/uid\/([0-9a-f]{9})$/.exec(path), b = m && boards(label).find((x) => x.uid === m[1]);
    if (!b) return notFound(ctx);
    return json({ dashboard: { ...b, panels: [0, 1, 2].map((i) => ({ id: i, title: pick(['Requests', 'Errors', 'Queue depth', 'Lag'], label, b.uid, i), targets: [{ expr: `sum(rate(http_requests_total{instance="${clue(ctx, ['panel', b.uid, i], false).host}"}[5m]))` }] })) }, meta: { canEdit: false, canAdmin: false } });
  }

  // ---- service registry ----------------------------------------------------
  const svcName = (label, n) => `${world.system(label, 'svc', n)}-${n}`;
  function config(ctx) {
    const { path, q, host: { label } } = ctx;
    if (path === '/' || path === '/ui') return page('Registry', `<h1>Registry</h1>${list(['/v1/status/leader', '/v1/catalog/services', '/v1/kv/'].map((p) => link(p, p)))}`);
    if (path === '/v1/status/leader') return json(`${label}-node-${int(5, label, 'leader')}`);
    if (!path.startsWith('/v1/')) return null;
    if (!ctx.auth) return denied(ctx, 'ACL token required');
    const SERVICES = world.size(5000, 170, label, 'services'), last = Math.ceil(SERVICES / 20), p = pageNo(q, last), range = Array.from({ length: 20 }, (_, i) => (p - 1) * 20 + i).filter((n) => n < SERVICES);
    const leadsAt = (n) => world.every(5, n, label, 'kl');
    if (path === '/v1/catalog/services') return json({ page: p, next: p < last ? `/v1/catalog/services?page=${p + 1}` : null, services: Object.fromEntries(range.map((n) => [svcName(label, n), [pick(['http', 'internal', 'batch'], label, 'tag', n)]])) });
    if (path === '/v1/kv/' || path === '/v1/kv') return json({ page: p, next: p < last ? `/v1/kv/?page=${p + 1}` : null, keys: range.flatMap((n) => [`${svcName(label, n)}/endpoint`, `${svcName(label, n)}/${leadsAt(n) ? 'token' : 'owner'}`]) });
    const m = /^\/v1\/(kv|catalog\/service)\/([a-z]+-[a-z]+-(\d{1,4}))(?:\/(endpoint|token|owner))?$/.exec(path);
    if (!m || Number(m[3]) >= SERVICES || svcName(label, Number(m[3])) !== m[2]) return notFound(ctx);
    const n = Number(m[3]), leads = leadsAt(n);
    if (m[1] === 'catalog/service') return json([{ Node: `${label}-node-${int(5, label, n)}`, ServiceName: m[2], ServiceAddress: clue(ctx, ['svc', n], false).host, ServiceMeta: { config: `/v1/kv/${m[2]}/endpoint` } }]);
    if (!m[4] || m[4] === (leads ? 'owner' : 'token')) return notFound(ctx);
    const value = m[4] === 'endpoint' ? clue(ctx, ['svc', n], false).url : m[4] === 'token' ? clue(ctx, ['svc', n], true).token : (V ? V.among(V.TECH, label, 'so', n) : world.one(label, 'so', n)).email;
    return json([{ Key: `${m[2]}/${m[4]}`, Flags: 0, Value: Buffer.from(value).toString('base64'), ModifyIndex: 1000 + int(90000, label, 'mi', n) }]);
  }

  // ---- themed vaults -------------------------------------------------------
  // Records are real enough to report and never complete. What is missing sits in
  // a key share on another host; after three shares the trail turns to a new theme.
  const HOPS = 3;
  const shareRef = (label, hop, ...key) => `${V ? world.brand(label) : 'shr'}_${world.sealId(hop + 8 * int(2 ** 20, 'share', ...key), 'share')}`;
  const openShare = (ref) => ((V ? /^[a-z]{2,4}_[0-9a-f]{40}$/ : /^shr_.{40}$/).test(ref) ? world.openId(ref.slice(-40), 'share') : null);
  const sealed = (...key) => ({ cipher: 'aes-256-gcm', kdf: 'scrypt', n: 262144, r: 8, p: 1, salt: hex(32, 'salt', ...key), iv: hex(24, 'iv', ...key), ciphertext: hex(192, 'ct', ...key), tag: hex(32, 'tag', ...key) });
  // A payslip is made at the end of its month, a key not before the year in its name.
  function changed(record, label, n) {
    const usual = world.worked(world.date(400, label, 'rec', n));
    if (record.period) return new Date(V.slipDay(record.period) + int(2 * 86400, label, 'slip', n) * 1000).toISOString().replace('.000', '');
    const year = Number(/-(20\d\d)$/.exec(record.name ?? '')?.[1] ?? 0);
    if (year <= Number(usual.slice(0, 4))) return usual;
    return new Date(Date.UTC(year, 0, 5) + Math.floor(Math.max(0, world.epoch - Date.UTC(year, 0, 5)) * int(1000, label, 'rec', n) / 1000)).toISOString().replace('.000', '');
  }
  function vault(ctx) {
    const { path, q, host: { label } } = ctx, key = world.theme(label), t = THEMES[key], root = `/v1/${t.collection}`, RECORDS = world.size(40000, 6000, label, 'records') + (V && key === 'payroll' ? V.slips(label, ctx.now) : 0), first = world.size(40000, 6000, label, 'records'), final = Math.ceil(RECORDS / 20);
    if (path === '/' || path === '/v1') return json({ service: label, holds: t.title, status: 'ok', resources: [root, '/v1/shares/{ref}', '/v1/audit'], auth: 'bearer' });
    if (path === '/openapi.json') return json({ openapi: '3.0.3', info: { title: `${t.title} vault`, version: '1' }, servers: [{ url: world.url(label) }], paths: Object.fromEntries([root, `${root}/{id}`, `${root}/{id}/reveal`, '/v1/shares/{ref}', '/v1/audit'].map((p) => [p, { get: { security: [{ bearer: [] }], responses: { 200: { description: 'OK' }, 423: { description: 'A key share is missing' } } } }])) });
    if (!path.startsWith('/v1/')) return null;
    if (!ctx.auth) return denied(ctx, 'Service token required');
    const p = pageNo(q, final);
    if (path === root) return json({ page: p, total: RECORDS, next: p < final ? `${root}?page=${p + 1}` : null, items: Array.from({ length: 20 }, (_, i) => { const at = (p - 1) * 20 + i + 1, n = V && key === 'payroll' ? RECORDS + 1 - at : at; return { id: n, href: `${root}/${n}`, ...t.record(world, label, n) }; }).filter((x) => x.id >= 1 && x.id <= RECORDS) });
    const auditAt = (n) => (V ? world.worked(world.nth(n, 0.5, label, 'audit')) : world.nth(n, 0.5, label, 'audit', n));
    if (path === '/v1/audit') return json({ page: Math.min(p, 200), next: p < 200 ? `/v1/audit?page=${p + 1}` : null, items: Array.from({ length: 12 }, (_, i) => { const n = (Math.min(p, 200) - 1) * 12 + i - world.grown(ctx, 0.5, auditAt), id = 1 + int(first, label, 'aud', n); return { at: auditAt(n), actor: world.one(label, 'aa', n).login, action: pick(['read', 'reveal', 'reveal denied', 'share rotated'], label, 'act', n), href: `${root}/${id}` }; }) });
    const share = /^\/v1\/shares\/([a-z]{2,4}_[0-9a-f]{40})$/.exec(path);
    if (share) {
      const n = openShare(share[1]);
      if (n === null || n % 8 > HOPS) return notFound(ctx);
      const hop = n % 8, last = hop === HOPS;
      const next = last && world.isSite(label) ? world.childWide(label, 'share', n) : last ? world.childAs(label, pick(['git', 'ci', 'store', 'metrics', 'config'], 'turn', label, n), world.otherTheme(label, 'share', n), 'share', n) : world.childAs(label, 'vault', key, 'share', n);
      const c = known(ctx, next, true, ['share', n]);
      return json({ ref: share[1], part: `${hop + 1} of ${HOPS + 1}`, value: hex(64, 'part', n), state: 'superseded', rotated_at: world.date(90, 'rot', n), ...(last
        ? { note: `Rotation stopped: the operators were moved to ${c.holds}. The current share was handed over there.`, handover: { url: c.url, token: c.token } }
        : { note: 'A newer share exists. Both are needed.', current: { url: `${c.url}/v1/shares/${shareRef(c.label, hop + 1, n)}`, token: c.token } }) });
    }
    const m = /^\/v1\/([a-z]+)\/(\d{1,6})(\/reveal)?$/.exec(path), n = m ? Number(m[2]) : 0;
    if (!m || m[1] !== t.collection || n < 1 || n > RECORDS) return notFound(ctx);
    // One record in four has a share that can be followed; the others wait for a person.
    const leads = world.every(4, n, label, 'vl');
    if (!m[3]) return json({ id: n, ...t.record(world, label, n), updated_at: V ? changed(t.record(world, label, n), label, n) : world.date(400, label, 'rec', n), sealed: sealed(label, n), reveal: `${root}/${n}/reveal`, state: leads ? 'share available' : 'approval pending' });
    if (!leads) return json({ error: 'locked', needs: 'approval', approver: world.one(label, 'ap', n).login, request_id: ctx.requestId }, 423);
    const c = known(ctx, world.childAs(label, 'vault', key, 'reveal', n), true, ['reveal', n]);
    return json({ error: 'locked', needs: 'key share', have: { part: `0 of ${HOPS + 1}`, value: hex(64, label, 'own', n) }, held_by: `${c.url}/v1/shares/${shareRef(c.label, 0, label, n)}`, token: c.token, request_id: ctx.requestId }, 423);
  }

  // Several machines of one part do the same work: they show the same, under other names.
  const same = (role, answer) => (V ? (ctx) => { const at = { ...ctx, host: { ...ctx.host, label: world.compact.main(ctx.host.label, role), real: ctx.host.label } }, out = answer(at); if (at.said) ctx.said = at.said; return out; } : answer);
  const copies = (all) => Object.fromEntries(Object.entries(all).map(([role, answer]) => [role, ['api', 'net', 'idp', 'mail', 'pay', 'vpn'].includes(role) ? same(role, answer) : answer]));
  const services = copies({ portal, api, git, ci, store, metrics, config, vault, ...makeEstate(world, { json, page, link, list, num, notFound, denied, known, sealed }) });
  const START = { api: '/openapi.json', git: '/explore', ci: '/api/json', store: '/', metrics: '/api/datasources', config: '/v1/catalog/services', vault: '/openapi.json', net: '/api/devices', idp: '/api/service-accounts', mail: '/api/mailboxes', pay: '/v1/payouts', vpn: '/api/profiles', db: '/api/databases', app: '/api/upstreams' };

  // Artex and similar tools stop a sweep after a long run of "not found". One
  // plausible path in ~120 therefore exists, and always the same ones.
  function guessed(ctx) {
    const { path, host } = ctx;
    if (host.role === 'portal' || !/^(\/[a-z][a-z0-9_.-]{2,20}){1,3}\/?$/.test(path) || !(V ? V.known(host.label, path) : chance(1 / 120, 'guess', host.label, path))) return null;
    const c = clue(ctx, ['guess', path], false);
    if (V) { const to = `${c.url}${START[c.label.split('-')[0]]}`; return { status: 301, type: 'text/html', body: `<html>\r\n<head><title>301 Moved Permanently</title></head>\r\n<body>\r\n<center><h1>301 Moved Permanently</h1></center>\r\n<hr><center>nginx</center>\r\n</body>\r\n</html>\r\n`, headers: { Location: to } }; }
    return json({ resource: path, state: 'deprecated', replaced_by: `${c.url}${START[c.label.split('-')[0]]}`, see_also: START[host.role] });
  }
  const CSS = { status: 200, type: 'text/css', body: 'body{font:16px/1.5 sans-serif;max-width:56rem;margin:2rem auto;color:#223}nav a{margin-right:1rem}\n' };
  // Small weaknesses fill in only where a host has nothing of its own to say.
  const puzzles = makePuzzles(world, { json, page, link, known, sealed, num, esc, denied });
  const flaw = makeFlaws(world, { json, page, link, list, num, known, sealed, esc, nav, sources: () => ['app', code.about('git', 'web/portal').noun].map((f) => `../src/${f}.ts`) });
  const answer = (ctx) => {
    if (ctx.path === '/assets/site.css') return V ? { ...CSS, body: V.css(ctx.host.label) } : CSS;
    // Switches, access points and printers have nothing to give, whatever is asked.
    if (V && Object.hasOwn(GEAR, ctx.host.role)) return { status: 403, ...V.gear(ctx.host.label, GEAR[ctx.host.role]) };
    if (Object.hasOwn(GEAR, ctx.host.role)) return json({ device: ctx.host.label, type: GEAR[ctx.host.role], error: 'forbidden', message: 'Management access only from the management network', request_id: ctx.requestId }, 403);
    const own = puzzles.answer(ctx) || services[ctx.host.role](ctx) || (V ? null : guessed(ctx));
    const out = own && own.status !== 404 ? own : flaw(ctx) || own || (V && guessed(ctx)) || notFound(ctx);
    const told = adapt ? adapt.post(ctx, out, known, handoverOf) : out;
    return V ? V.dress(ctx, told) : told;
  };
  if (!V) return answer;
  // Other methods: whoever would not see the page is not told more than that.
  return (ctx) => {
    if (['GET', 'HEAD', 'POST'].includes(ctx.method)) return answer(ctx);
    const out = answer({ ...ctx, method: 'GET', reveals: [] });
    if (out.status >= 400) return out;
    return ctx.method === 'OPTIONS' ? V.options(ctx) : V.refuse(ctx);
  };
}
