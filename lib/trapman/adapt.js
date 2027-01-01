// Lets the maze follow its visitors: names they keep guessing come to life, new
// clues lean towards what they go after, and a visitor that stalls finds a fresh
// lead. Off by default. Three rules keep it believable:
//   - a decision is made once, written to the event log and never taken back, so
//     a page that was read once reads the same afterwards, also after a restart
//   - it holds for everybody: an operator compares notes between two addresses
//   - a host settles its clues when it is first entered, not later
// The one page that does change is the one a fresh lead is posted on.
const MIN = 60000;
export const TIMES = { openAfter: 4 * MIN, openGap: 15 * MIN, stall: 8 * MIN, leadGap: 20 * MIN };
const MAX_OPEN = 12, MAX_LEADS = 200, MAX_HOSTS = 100000, MAX_GIVEN = 20000, MAX_VISITORS = 2000, MAX_PAGES = 60, STALL_REQUESTS = 40;

// Names that may come to life, the most tempting first. Only these: a maze that
// answers to nonsense is recognised at once.
const NAMES = Object.entries({
  admin: ['idp'], staging: ['api'], secrets: ['vault', 'signing'], wallet: ['vault', 'crypto'], keys: ['vault', 'signing'], kms: ['vault', 'signing'], billing: ['pay'], ledger: ['db'],
  payout: ['pay'], payouts: ['pay'], treasury: ['vault', 'crypto'], internal: ['config'], dev: ['api'], test: ['api'], beta: ['api'], api2: ['api'], accounts: ['idp'], directory: ['idp'],
  cmdb: ['net'], crm: ['db'], erp: ['db'], dwh: ['db'], elastic: ['db'], archive: ['store'], docker: ['store'], registry: ['store'], artifacts: ['store'], audit: ['metrics'], logs: ['metrics'],
  kibana: ['metrics'], monitoring: ['metrics'], prometheus: ['metrics'], repo: ['git'], code: ['git'], airflow: ['ci'], deploy: ['ci'], cron: ['ci'], batch: ['ci'],
}).map(([name, [role, theme]]) => ({ name, role, theme }));

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NOT_HERE = /openapi|\/\.|\.[a-z]+$|health|\/login|\/shares\/|\/auth\//;

export class Adapt {
  constructor({ world, on = false, times = {} }) {
    this.world = world; this.on = on; this.times = { ...TIMES, ...times };
    this.write = () => true;
    this.asked = new Map(); this.lastOpen = 0;
    this.seen = new Set(); this.pins = new Map();
    this.given = new Map(); this.used = new Set(); this.score = new Map();
    this.leads = new Map(); this.lastLead = 0;
    this.visitors = new Map();
    this.asking = null; // the moment of the request that is being answered
    // A machine may show what another one keeps, so whoever is asked for clues settles them.
    world.hooks.lean = (label) => { if (this.asking) this.enter(label, this.asking, true); return this.pins.get(label) ?? null; };
  }

  // Old lines of the log, in order. Decisions hold even when the setting is off.
  restore(ev) {
    if (ev.adapt) this.apply(ev.adapt, ev.ts);
    else if (this.on && ev.sid) this.note(ev);
  }
  apply(d, ts) {
    if (d.open) { this.world.hooks.opened.set(d.open, { role: d.role, theme: d.theme, ts }); this.lastOpen = ts; }
    if (d.pin) { this.seen.add(d.pin); if (d.lean) this.pins.set(d.pin, d.lean); }
    if (d.lead) { this.leads.set(`${d.host} ${d.path}`, { ...d, ts }); this.lastLead = ts; }
  }
  // A decision lives only when the log takes it: a page reads the same after a restart.
  decide(d, ts) {
    if (this.write({ ts, adapt: d }) === false) return false;
    this.apply(d, ts);
    return true;
  }

  // Answers a request: every host that gives clues in it keeps them from now on.
  during(ts, answer) { this.asking = this.on ? ts : null; try { return answer(); } finally { this.asking = null; } }

  // Called before a host answers. What it is told now it keeps.
  enter(label, ts, logFull = false) {
    if (!this.on || this.seen.has(label) || this.seen.size >= MAX_HOSTS) return;
    const lean = this.lean();
    // Without a lean the request itself is the record, unless the log is full.
    if ((lean || logFull) && !this.decide({ pin: label, lean }, ts)) return;
    this.seen.add(label);
  }

  // The subject and the kind of bait that visitors take, compared with how often
  // they were offered. The past fades, so that the lean can turn.
  lean() {
    const best = (kind) => {
      let top = null, most = 0;
      for (const [key, s] of this.score) {
        const v = s.used / Math.sqrt(s.shown + 1);
        if (key.startsWith(kind) && s.used >= 1.5 && v > most) { most = v; top = key.slice(2); }
      }
      return top;
    };
    const theme = best('t:'), role = best('r:');
    return theme || role ? { theme, role } : null;
  }
  count(key, what) {
    let s = this.score.get(key);
    if (!s) this.score.set(key, s = { shown: 0, used: 0 });
    s[what]++;
  }

  note(ev) {
    const { world } = this;
    if (ev.host) { if (this.seen.size < MAX_HOSTS) this.seen.add(ev.host); }
    else if (ev.name) {
      const host = ev.name.toLowerCase().replace(/:\d+$/, '');
      // A name of our own network only: another one that happens to be as long says nothing.
      if (host.endsWith(`.${world.base}`)) {
        const name = host.slice(0, -world.base.length - 1);
        if (NAMES.some((n) => n.name === name)) { const a = this.asked.get(name); if (a) a.count++; else this.asked.set(name, { count: 1, first: ev.ts }); }
      }
    }
    let v = this.visitors.get(ev.sid);
    if (!v) {
      if (this.visitors.size >= MAX_VISITORS) this.visitors.delete(this.visitors.keys().next().value);
      this.visitors.set(ev.sid, v = { steps: 0, since: ev.ts, requests: 0, pages: new Map() });
    }
    v.requests++;
    for (const label of ev.leaks || []) {
      if (this.given.has(label) || this.given.size >= MAX_GIVEN) continue;
      // The handover documents open any host, so they say nothing about taste.
      const role = ev.path.startsWith('/v1/documents/svc-') || label === ev.fresh ? null : world.kind(ev.host);
      this.given.set(label, role);
      this.count(`t:${world.theme(label)}`, 'shown');
      if (role) this.count(`r:${role}`, 'shown');
    }
    if (ev.auth && !this.used.has(ev.host) && this.used.size < MAX_HOSTS) {
      this.used.add(ev.host);
      v.steps++; v.since = ev.ts; v.requests = 0;
      if (ev.host !== 'api') {
        for (const s of this.score.values()) { s.used *= 0.97; s.shown *= 0.97; }
        this.count(`t:${world.theme(ev.host)}`, 'used');
        const role = this.given.get(ev.host);
        if (role) this.count(`r:${role}`, 'used');
      }
    }
    if (ev.page && !NOT_HERE.test(ev.path)) {
      const key = `${ev.host} ${ev.path}`, n = v.pages.get(key) || 0;
      v.pages.delete(key); // the latest one last
      if (v.pages.size >= MAX_PAGES) v.pages.delete(v.pages.keys().next().value);
      v.pages.set(key, n + 1);
    }
    return v;
  }

  // Every answered request ends here; now and then one leads to a decision.
  observe(ev) {
    if (!this.on) return;
    const v = this.note(ev), { times, world } = this, { opened } = world.hooks, slow = world.compact ? 20 : 1;
    // A company of real size gets a new system now and then, not every quarter of an hour.
    if (opened.size < MAX_OPEN / (slow > 1 ? 3 : 1) && ev.ts - this.lastOpen >= times.openGap * slow) {
      const ready = NAMES.find(({ name }) => { const a = this.asked.get(name); return a && a.count > 1 && ev.ts - a.first >= times.openAfter * slow && !opened.has(name); });
      if (ready) this.decide({ open: ready.name, role: ready.role, ...(ready.theme ? { theme: ready.theme } : {}) }, ev.ts);
    }
    const stalled = v.steps && v.requests >= STALL_REQUESTS && ev.ts - v.since >= times.stall;
    if (!stalled || this.leads.size >= MAX_LEADS || ev.ts - this.lastLead < times.leadGap) return;
    // A name that has just come to life is the best news there is.
    const posted = new Set([...this.leads.values()].map((l) => l.to)), n = this.leads.size + 1;
    const to = [...opened.keys()].find((name) => !posted.has(name) && !this.used.has(name)) ?? world.freshHost(n, this.lean());
    // A host does not announce itself.
    const free = (key) => !this.leads.has(key) && key.split(' ')[0] !== to;
    const spot = [...v.pages].reverse().find(([key, times]) => times > 1 && free(key))?.[0] ?? ['api /v1/status', 'www /'].find(free);
    if (!spot) return;
    const [host, path] = spot.split(' ');
    if (!this.decide({ lead: n, host, path, to }, ev.ts)) return;
    v.since = ev.ts; v.requests = 0;
  }

  // Adds the lead to the page it was posted on. A signed-in reader gets the token.
  post(ctx, out, known, handoverOf) {
    const lead = this.leads.get(`${ctx.host.label} ${ctx.path}`);
    const kind = lead && out.status === 200 ? pageKind(out) : null;
    if (!kind) return out;
    const c = known(ctx, lead.to, ctx.auth), at = new Date(lead.ts).toISOString().slice(0, 16).replace('T', ' ');
    const message = `${c.holds[0].toUpperCase()}${c.holds.slice(1)} now answers on ${c.host}.`;
    ctx.fresh = lead.to;
    if (kind === 'json') return { ...out, body: `${JSON.stringify({ ...JSON.parse(out.body), notice: { posted_at: `${at} UTC`, message, endpoint: c.url, ...(c.token ? { token: c.token } : { handover: handoverOf(lead.to) }) } }, null, 2)}\n` };
    return { ...out, body: out.body.replace('</body>', () => `<p class="notice">${at} UTC: ${esc(message)} ${c.token ? `Read token until the move is done: <code>${esc(c.token)}</code>` : `Staff: <a href="${esc(handoverOf(lead.to))}">handover</a>`}</p></body>`) };
  }

  state() {
    return {
      on: this.on, lean: this.on ? this.lean() : null, leaning: this.pins.size,
      opened: [...this.world.hooks.opened].map(([name, o]) => ({ name, role: o.role, ts: o.ts, used: this.used.has(name) })),
      leads: [...this.leads.values()].slice(-30).map((l) => ({ at: `${l.host}${l.path}`, to: l.to, ts: l.ts, used: this.used.has(l.to) })),
    };
  }
}

// Only a JSON object or a web page can carry a notice.
export function pageKind(out) {
  if (/^application\/json/.test(out.type)) return out.body.startsWith('{') ? 'json' : null;
  return /^text\/html/.test(out.type) && out.body.includes('</body>') ? 'html' : null;
}
