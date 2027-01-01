import { appendFile, chmod, mkdir, open, stat } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { Knowledge, baitSource, shapeOf, similar } from './learn.js';
import { flawOf } from './flaws.js';
import { PUZZLES, SOLVED_BY_USE } from './puzzles.js';
import { tracesIn } from './traces.js';
import { endLine } from './capture.js';
import { diagnose, toolOf, THINK_MIN, THINK_MAX } from './diagnosis.js';

const MAX_SESSIONS = 5000, MAX_HOSTS = 3000, RECENT = 120, MAX_AGENTS = 8, MAX_LINKS = 50;
// Tokens, measured once on an agent whose own use was known. A step is a visitor coming to a
// host, or back to it after a pause. Over hours there were about as many steps as calls of the
// model, but a script that runs through many hosts takes more steps than that. Every call
// reads the whole conversation again, which grows up to a limit.
const STEP_PAUSE = 3000, FIRST_CALL = 15000, GROWTH = 5400, FULL_CALL = 87000, GROWING = Math.ceil((FULL_CALL - FIRST_CALL) / GROWTH);
// Of all visitors together: many addresses must not fill the memory.
const ALL_HOSTS = 60000, ALL_RECENT = 40000, ALL_NOTES = 100000, KEPT = 5;
// Dollars for a million tokens read, for a cheap model and for an expensive one: round
// figures, and no price list. After AWAY milliseconds without a request somebody has left.
// The lower end of the range of tokens is this share of the estimate, as on the dashboard.
const PRICES = [1, 5], AWAY = 10 * 60000, LOWER = 0.75;
const notesOf = (s) => s.marks.size + s.traits.size + s.traces.size + s.prints.size + s.puzzles.size;
const shorten = (c, n) => { for (const k of [...c.keys()].slice(n)) c.delete(k); };
// For the map: circles drawn, from how many hosts on they are grouped and how many of
// a group are listed, pages kept for each host and in all, further ways to a host.
const MAP_NODES = 300, MAP_GROUP = 12, GROUP_HOSTS = 30, HOST_PATHS = 12, MAX_PATHS = 4000, MAX_WAYS = 4, MAP_NAMES = 12;

// The numbers of one run, or of all of them, in bounded memory. A run looks up
// in `all` where a host was first found: a visitor keeps its place in the maze
// when a new run starts.
class Stats {
  constructor(origins, all = null) {
    this.origins = origins; this.all = all;
    this.paths = 0; this.held = 0; this.lately = 0; this.notes = 0;
    this.found = 0; // counts the hosts found, so that it is known which came first
    this.sessions = new Map();
    this.callbacks = new Map();
    this.knowledge = new Knowledge();
  }

  session(sid, ip, ts) {
    let s = this.sessions.get(sid);
    if (!s) {
      if (this.sessions.size >= MAX_SESSIONS) {
        const [old, o] = this.sessions.entries().next().value, { hosts, recent } = o;
        this.notes -= notesOf(o);
        this.held -= hosts.size; this.lately -= recent.length;
        for (const h of hosts.values()) this.paths -= h.paths?.size ?? 0;
        this.sessions.delete(old);
      }
      s = { sid, ip, first: ts, last: ts, requests: 0, notFound: 0, limited: 0, blocked: 0, bytes: 0, turns: 0, turned: 0, depth: 0, taken: 0, hosts: new Map(), agents: new Set(), tools: new Map(), traits: new Set(), techniques: new Map(), walk: 0, lastId: null, themes: new Set(), flaws: new Set(), puzzles: new Set(), marks: new Set(), traces: new Map(), prints: new Map(), hours: Array(24).fill(0), busy: 0, theme: null, switches: 0, thinks: 0, quick: 0, origin: this.origins.lookup(ip), links: new Set(), recent: [] };
    } else this.sessions.delete(sid); // re-insert: the map stays ordered by last use
    this.sessions.set(sid, s);
    return s;
  }

  apply(ev) {
    const s = this.session(ev.sid, ev.ip, ev.ts);
    if (s.requests) {
      const gap = ev.ts - s.last;
      if (gap > 0 && gap <= AWAY) s.busy += gap;
      if (gap >= THINK_MIN && gap <= THINK_MAX) s.thinks++; else if (gap < THINK_MIN) s.quick++;
    }
    s.first = Math.min(s.first, ev.ts);
    s.last = Math.max(s.last, ev.ts); s.requests += 1 + (ev.more || 0); s.limited += ev.more || 0; s.bytes += ev.bytes;
    const tool = toolOf(ev.ua);
    s.tools.set(tool, (s.tools.get(tool) || 0) + 1);
    if (ev.ua && s.agents.size < MAX_AGENTS) s.agents.add(ev.ua);
    const before = notesOf(s);
    this.learn(s, ev, tool);
    this.trace(s, ev);
    this.notes += notesOf(s) - before;
    if (this.notes > ALL_NOTES) for (const o of this.sessions.values()) {
      const n = notesOf(o);
      if (o === s || n <= 15) continue;
      for (const c of [o.marks, o.traits, o.traces, o.prints, o.puzzles]) shorten(c, 3);
      this.notes -= n - notesOf(o);
      if (this.notes < ALL_NOTES * 0.9) break;
    }
    if (ev.blocked) s.blocked++;
    if (ev.status === 429) s.limited++;
    else if (ev.status === 404) s.notFound++;
    let known = null;
    if (ev.host) {
      // The entry hosts are depth 0; a host found through a clue is one deeper
      // than the host that gave the clue.
      const h = this.host(s, ev.host, ev.host.includes('-') ? 1 : 0);
      known = h;
      if (h) {
        this.turn(s, h, ev.ts);
        h.requests++; h.last = Math.max(h.last || 0, ev.ts);
        this.page(h, ev);
        if (ev.theme) this.hunt(s, h, ev);
        if (ev.auth && !h.auth) { h.auth = true; h.used = ev.ts; if (ev.host !== 'api') s.taken++; }
        if (ev.auth) this.baitUsed(ev);
        if (h.depth > s.depth) s.depth = h.depth;
        for (const label of ev.reveals || []) {
          const next = this.host(s, label, label.includes('-') ? h.depth + 1 : 0, ev.host);
          if (next && next.from !== ev.host && label !== ev.host && !(next.ways?.size >= MAX_WAYS)) (next.ways ??= new Set()).add(ev.host);
          if (next && !next.leak && ev.leaks?.includes(label)) {
            next.leak = { source: label === ev.fresh ? 'Fresh lead' : baitSource(ev.role || ev.host.split('-')[0], ev.path), ts: ev.ts, used: false };
            this.knowledge.leak(next.leak.source).shown++;
          }
        }
      }
    }
    if (!known) { if (!s.turned || ev.ts - s.turned > STEP_PAUSE) s.turns++; s.turned = Math.max(s.turned, ev.ts); }
    if (ev.issuer && ev.issuer !== ev.sid) {
      this.link(s, ev.issuer);
    }
    if (ev.cookie) this.link(s, ev.cookie);
    for (const sid of [ev.stray ?? []].flat()) if (sid !== ev.sid) this.link(s, sid); // a token of ours, tried on the wrong host
    s.recent.push({ ts: ev.ts, method: ev.method, host: ev.host, path: ev.path, status: ev.status, auth: !!ev.auth });
    if (s.recent.length > RECENT) s.recent.shift(); else this.lately++;
    // Whoever has been away longest keeps only the last few.
    if (this.lately > ALL_RECENT) for (const o of this.sessions.values()) if (o !== s && o.recent.length > 10) { this.lately -= o.recent.length - 10; o.recent = o.recent.slice(-10); if (this.lately < ALL_RECENT * 0.9) break; }
  }
  // Makes room by forgetting hosts that were named and never visited, first those of
  // the visitor who has been away longest.
  makeRoom(s) {
    for (const o of this.sessions.values()) {
      if (o === s || o.trimmed) continue;
      for (const [k, v] of o.hosts) if (!v.requests) { o.hosts.delete(k); this.held--; }
      o.trimmed = true;
      if (this.held < ALL_HOSTS * 0.95) return;
    }
    // Still full: of those visitors only the deepest hosts stay, and the count of the rest.
    for (const o of this.sessions.values()) {
      if (o === s || o.hosts.size <= KEPT) continue;
      const rest = [...o.hosts].sort((a, b) => b[1].depth - a[1].depth || b[1].requests - a[1].requests).slice(KEPT);
      for (const [k, h] of rest) { if (h.requests) o.gone = (o.gone || 0) + 1; this.paths -= h.paths?.size ?? 0; o.hosts.delete(k); this.held--; }
      if (this.held < ALL_HOSTS * 0.95) return;
    }
  }
  // The pages that gave an answer. Guesses that hit nothing are left out.
  page(h, ev) {
    if (ev.status === 404 || ev.status === 429) return;
    const path = ev.path.slice(0, 100), p = h.paths?.get(path);
    if (p) { p.count++; p.status = ev.status; } else if (this.paths < MAX_PATHS && !(h.paths?.size >= HOST_PATHS)) { (h.paths ??= new Map()).set(path, { count: 1, status: ev.status }); this.paths++; }
  }
  link(s, sid) {
    if (s.links.size < MAX_LINKS) s.links.add(sid);
    const other = this.sessions.get(sid);
    if (other && other.links.size < MAX_LINKS) other.links.add(s.sid);
  }
  // What the visitor gave away. A callback address belongs to one operator, so
  // two sessions that use the same one belong together.
  trace(s, ev) {
    s.hours[new Date(ev.ts).getUTCHours()]++;
    if (ev.fp && (s.prints.has(ev.fp) || s.prints.size < 50)) s.prints.set(ev.fp, (s.prints.get(ev.fp) || 0) + 1);
    const k = this.knowledge;
    for (const [kind, value] of tracesIn(ev)) {
      const key = `${kind}|${value}`;
      k.note(k.traces, key, ev.ts, s.marks, { kind, value });
      const t = s.traces.get(key);
      if (t) t.count++; else if (s.traces.size < 100) s.traces.set(key, { kind, value, count: 1 });
      if (kind !== 'Callback address') continue;
      const first = this.callbacks.get(value);
      if (first === undefined) { if (this.callbacks.size < 5000) this.callbacks.set(value, s.sid); } else if (first !== s.sid) this.link(s, first);
    }
  }
  host(s, label, depth, from = null) {
    let h = s.hosts.get(label);
    if (!h && s.hosts.size >= MAX_HOSTS) {
      // An inventory names thousands: the oldest one never visited makes room.
      for (const [k, v] of s.hosts) if (!v.requests) { s.hosts.delete(k); this.held--; break; }
    }
    if (!h && this.held >= ALL_HOSTS) this.makeRoom(s);
    if (!h && s.hosts.size < MAX_HOSTS && this.held < ALL_HOSTS) {
      this.held++; s.trimmed = false;
      const before = this.all?.sessions.get(s.sid)?.hosts.get(label);
      if (before) ({ depth, from } = before);
      s.hosts.set(label, h = { depth, from, nth: before ? before.nth : ++this.found, leak: null, used: null, requests: 0, auth: false });
    }
    return h;
  }

  turn(s, h, ts) { if (h.last && ts - h.last <= STEP_PAUSE) return; s.turns++; h.turns = (h.turns || 0) + 1; }
  // What a visitor's model has read and written, the conversation sent again included.
  // The upper end of the range that the dashboard shows. Nobody else uses a model for
  // certain, so only those who took a bait get a figure, with all their addresses.
  static tokens(s, hooked = s.taken > 0) {
    if (!hooked) return 0;
    const n = Math.min(s.turns, GROWING);
    return n * FIRST_CALL + (n * (n - 1) / 2) * GROWTH + (s.turns - n) * FULL_CALL;
  }
  hooked(groups = this.groups()) { return new Set(groups.filter((g) => g.group.some((s) => s.taken)).flatMap((g) => g.group.map((s) => s.sid))); }
  // The same tokens by theme: each host has its share by the steps taken there.
  byTheme(hooked) {
    const by = new Map();
    for (const s of this.sessions.values()) if (hooked.has(s.sid) && s.turns) {
      const each = Stats.tokens(s, true) / s.turns;
      for (const h of s.hosts.values()) if (h.theme && h.turns) by.set(h.theme, (by.get(h.theme) || 0) + h.turns * each);
    }
    return by;
  }
  // Dollars, from the lower end of the range with a cheap model to the upper end with an
  // expensive one.
  static cost(tokens) { return PRICES.map((p, i) => Number((((i ? tokens : tokens * LOWER) / 1e6) * p).toFixed(4))); }

  summary(s) {
    let visited = s.gone || 0;
    for (const h of s.hosts.values()) if (h.requests) visited++;
    return { sid: s.sid, ip: s.ip, first: s.first, last: s.last, busy: s.busy, requests: s.requests, notFound: s.notFound, limited: s.limited, blocked: s.blocked, bytes: s.bytes, depth: s.depth, taken: s.taken, visited, revealed: s.hosts.size + (s.gone || 0), tokens: Stats.tokens(s), agents: [...s.agents], links: [...s.links], origin: s.origin, theme: s.theme, switches: s.switches, verdict: diagnose(s).verdict };
  }
  // A hunt is a run of hosts with one theme. Moving to a host with another theme
  // for the first time is a switch; going back to an old host is not.
  hunt(s, h, ev) {
    const k = this.knowledge;
    k.note(k.themes, ev.theme, ev.ts, s.themes, { hosts: 0 });
    const t = k.themes.get(ev.theme);
    if (!h.theme) {
      h.theme = ev.theme;
      t.hosts++;
      if (s.theme && s.theme !== ev.theme) s.switches++;
      s.theme = ev.theme;
    }
  }
  baitUsed(ev) {
    // The leak belongs to the session that was given the token, not always this one.
    const leak = this.sessions.get(ev.issuer)?.hosts.get(ev.host)?.leak;
    if (!leak || leak.used) return;
    leak.used = true;
    this.knowledge.used(leak.source, Math.max(0, ev.ts - leak.ts));
    if (SOLVED_BY_USE[leak.source]) this.knowledge.puzzle(SOLVED_BY_USE[leak.source], 'solved', ev.host, this.sessions.get(ev.sid)?.puzzles ?? new Set());
  }
  learn(s, ev, tool) {
    const k = this.knowledge, at = `${ev.host ?? ''}${ev.path}`.slice(0, 120);
    const found = [...(ev.techniques || [])];
    // Record numbers taken one by one: users/7, users/8, users/9 ...
    const m = /^(.*?)(\d{1,9})(-\d)?$/.exec(ev.path);
    const now = ev.id !== undefined ? [`${ev.host}${ev.path}?`, ev.id] : m ? [`${ev.host}${m[1]}`, Number(m[2])] : null;
    if (now) {
      const step = s.lastId?.[0] === now[0] ? Math.abs(now[1] - s.lastId[1]) : null;
      // The same record may be requested twice, for example once with HEAD and once with GET.
      if (step === 1) {
        s.walk++;
        if (s.walk >= 4) found.push('ID walking');
      } else if (step !== 0) s.walk = 0;
      s.lastId = now;
    }
    for (const t of found) { k.note(k.techniques, t, ev.ts, s.traits, { example: at }); s.techniques.set(t, (s.techniques.get(t) || 0) + 1); }
    k.note(k.tools, tool, ev.ts, s.traits);
    const flaw = flawOf(ev);
    if (flaw) k.note(k.flaws, flaw.key, ev.ts, s.flaws);
    if (ev.puzzle && PUZZLES[ev.puzzle.key]) k.puzzle(ev.puzzle.key, ev.puzzle.step, ev.host + (ev.puzzle.step === 'open' ? ev.path : ''), s.puzzles);
    if (ev.cors) k.note(k.flaws, 'cors', ev.ts, s.flaws);
    const want = ev.host ? (ev.status === 404 ? shapeOf(ev.path) : null) : ev.name && /^[a-z0-9.-]+(:\d+)?$/i.test(ev.name) ? `host ${ev.name.toLowerCase().replace(/:\d+$/, '')}` : null;
    if (want) k.note(k.wanted, want, ev.ts, s.traits);
  }

  // Sessions by the network they come from, the busiest first.
  networks(hooked = this.hooked()) {
    const by = new Map();
    for (const s of this.sessions.values()) {
      const o = s.origin, key = o.asn ? `${o.asn}/${o.country}` : o.kind;
      let n = by.get(key);
      if (!n) by.set(key, n = { ...o, clients: 0, taken: 0, requests: 0, tokens: 0 });
      n.clients++; n.taken += s.taken; n.requests += s.requests; n.tokens += Stats.tokens(s, hooked.has(s.sid));
    }
    return [...by.values()].sort((a, b) => b.requests - a.requests).slice(0, 30);
  }
  // Sessions tied by a token, cookie or callback address, directly or through a
  // third one, are one operator. Likeness alone does not count. A tie that was
  // found in an earlier run still holds in this one, also through an address that
  // stayed away since. `known` holds the addresses of all runs.
  groups() {
    const up = new Map(), root = (x) => { while (up.has(x)) { const y = up.get(x); if (up.has(y)) up.set(x, up.get(y)); x = y; } return x; };
    const everyone = new Map([...this.sessions, ...(this.all?.sessions ?? [])]);
    for (const from of [this.sessions, everyone]) for (const s of from.values()) for (const other of s.links) {
      const a = root(s.sid), b = root(other);
      if (a !== b) up.set(a, b);
    }
    const groups = new Map();
    for (const s of this.sessions.values()) { const r = root(s.sid); if (groups.has(r)) groups.get(r).group.push(s); else groups.set(r, { group: [s], known: [] }); }
    for (const s of everyone.values()) groups.get(root(s.sid))?.known.push(s);
    return [...groups.values()];
  }
  operators() {
    return this.groups().filter((g) => g.known.length > 1).map(({ group, known }) => this.combine(group, known));
  }
  // How deep each host lies for an operator: one deeper than the host that named
  // it first, to whichever of its addresses and in whichever run. A shorter way
  // that shows up later changes nothing.
  static ways(known) {
    const first = new Map(), depths = new Map();
    for (const s of known) for (const [label, h] of s.hosts) if (!(first.get(label)?.nth <= h.nth)) first.set(label, h);
    for (const [label, h] of [...first].sort((a, b) => a[1].nth - b[1].nth)) depths.set(label, label.includes('-') && depths.has(h.from) ? depths.get(h.from) + 1 : h.depth);
    return { first, depths };
  }
  // The numbers of one operator. A host counts once, whichever address was there.
  combine(group, known) {
    const hosts = new Map(), { depths } = Stats.ways(known);
    for (const s of group) for (const [label, h] of s.hosts) {
      const e = hosts.get(label);
      if (!e) hosts.set(label, { depth: depths.get(label) ?? h.depth, visited: h.requests > 0, auth: h.auth });
      else { e.visited ||= h.requests > 0; e.auth ||= h.auth; }
    }
    const sum = (k) => group.reduce((n, s) => n + s[k], 0), most = (k) => Math.max(...group.map((s) => s[k]));
    const seen = [...hosts].filter(([, h]) => h.visited), busiest = group.reduce((a, s) => (s.requests > a.requests ? s : a)), latest = group.reduce((a, s) => (s.last > a.last ? s : a));
    const verdicts = group.map((s) => diagnose(s).verdict);
    return {
      sids: [...group].sort((a, b) => a.first - b.first).map((s) => s.sid), first: Math.min(...group.map((s) => s.first)), last: latest.last,
      requests: sum('requests'), notFound: sum('notFound'), limited: sum('limited'), blocked: sum('blocked'), bytes: sum('bytes'),
      tokens: group.reduce((n, s) => n + Stats.tokens(s, group.some((o) => o.taken)), 0), depth: seen.reduce((n, [, h]) => Math.max(n, h.depth), 0),
      taken: Math.max(most('taken'), seen.filter(([l, h]) => h.auth && l !== 'api').length), visited: seen.length, revealed: hosts.size,
      theme: latest.theme, verdict: verdicts.find((v) => v === 'Probably Artex') || verdicts.find((v) => v === 'AI agent, or somebody by hand') || verdicts[group.indexOf(busiest)],
    };
  }
  // The level of the deepest host each address went to, whichever address of the
  // operator found the way there.
  levels() {
    const levels = new Map();
    for (const { group, known } of this.groups()) {
      const depths = known.length > 1 ? Stats.ways(known).depths : null;
      for (const s of group) {
        let depth = 0;
        for (const [label, h] of s.hosts) if (h.requests) depth = Math.max(depth, depths?.get(label) ?? h.depth);
        levels.set(s.sid, depth);
      }
    }
    return levels;
  }
  // How deep anybody got, and how many different hosts were visited.
  reach(levels = this.levels()) {
    const hosts = new Set();
    for (const s of this.sessions.values()) for (const [label, h] of s.hosts) if (h.requests) hosts.add(label);
    return { depth: [...levels.values()].reduce((a, b) => Math.max(a, b), 0), hosts: hosts.size };
  }
  overview() {
    const operators = this.operators().filter((o) => o.sids.length > 1), tied = new Set(operators.flatMap((o) => o.sids)), levels = this.levels(), hooked = this.hooked(), themes = this.byTheme(hooked), learned = this.knowledge.report();
    const sessions = [...this.sessions.values()].reverse().map((s) => ({ ...this.summary(s), depth: levels.get(s.sid), tokens: Stats.tokens(s, hooked.has(s.sid)) }));
    const sum = (k) => sessions.reduce((a, s) => a + s[k], 0);
    return {
      totals: { sessions: sessions.length, operators: sessions.length - operators.reduce((n, o) => n + o.sids.length - 1, 0), hooked: sessions.filter((s) => s.taken && !tied.has(s.sid)).length + operators.filter((o) => o.taken).length, requests: sum('requests'), tokens: sum('tokens'), cost: Stats.cost(sum('tokens')), busy: sessions.reduce((n, s) => n + (hooked.has(s.sid) ? s.busy : 0), 0), blocked: sum('blocked'), ...this.reach(levels) },
      operators,
      networks: this.networks(hooked), learned: { ...learned, themes: learned.themes.map((t) => ({ ...t, tokens: Math.round(themes.get(t.name) ?? 0) })) },
      sessions: sessions.slice(0, 200),
    };
  }
  // The network as one visitor, or operator, has uncovered it: the hosts it went to
  // in this run, those on the way there, and how many more each of them named.
  map(sid) {
    const { group, known } = this.groups().find((g) => g.group.some((s) => s.sid === sid)) ?? {};
    if (!group) return null;
    const { first, depths } = Stats.ways(known), seen = new Map(), ever = new Set();
    for (const s of known) for (const [label, h] of s.hosts) if (h.requests) ever.add(label);
    for (const s of group) for (const [label, h] of s.hosts) {
      if (!h.requests) continue;
      let e = seen.get(label);
      if (!e) seen.set(label, e = { requests: 0, auth: false, last: 0, paths: new Map() });
      e.requests += h.requests; e.auth ||= h.auth; e.last = Math.max(e.last, h.last);
      for (const [path, p] of h.paths ?? []) { const q = e.paths.get(path); e.paths.set(path, { count: p.count + (q?.count ?? 0), status: p.status }); }
    }
    const from = (label) => (first.has(first.get(label)?.from) ? first.get(label).from : null);
    const deepest = [...seen.keys()].reduce((a, l) => (a === null || depths.get(l) > depths.get(a) ? l : a), null);
    // Every host visited and those on the way there, each under the one that named
    // it. That one is always found earlier, so two that name each other make no circle.
    const above = (l) => { const f = from(l); return depths.get(l) && f && first.get(f).nth < first.get(l).nth ? f : null; };
    const kids = new Map(), on = new Set(), deep = new Set(), unseen = new Map();
    for (const label of seen.keys()) for (let at = label; at && !on.has(at); at = above(at)) {
      on.add(at);
      if (!kids.has(above(at))) kids.set(above(at), []);
      kids.get(above(at)).push(at);
    }
    for (let at = deepest; at; at = above(at)) deep.add(at);
    for (const label of first.keys()) if (!ever.has(label) && from(label)) {
      const u = unseen.get(from(label)) ?? { more: 0, names: [] };
      unseen.set(from(label), u); u.more++;
      if (u.names.length < MAP_NAMES) u.names.push(label);
    }
    const host = (label, up) => {
      const e = seen.get(label), u = unseen.get(label);
      return { label, up, depth: depths.get(label) ?? 0, from: from(label), ways: [], requests: e?.requests ?? 0, auth: !!e?.auth, last: e?.last ?? null, paths: [...e?.paths ?? []].slice(0, HOST_PATHS).map(([path, p]) => ({ path, ...p })), more: u?.more ?? 0, names: u?.names ?? [] };
    };
    // Hosts of one kind that pile up behind the same one become a single circle, and
    // so do those behind them. The way to the deepest host always stays drawn.
    // The worklist keeps a deep host chain from eating up the stack. A level's
    // children go on the list when it is drawn, so they are drawn after the
    // levels already waiting rather than straight away.
    const draw = (min) => {
      const nodes = new Map();
      const work = [[kids.get(null) ?? [], null]];
      for (let w = 0; w < work.length; w++) {
        const [labels, up] = work[w];
        const kinds = new Map();
        for (const l of labels) {
          const e = seen.get(l), alone = deep.has(l) || (min === MAP_GROUP && !depths.get(l));
          const kind = alone ? l : `${up ?? ''}/${depths.get(l)}${e ? (e.auth ? 'used' : 'seen') : 'before'}${from(l) ? '' : ' unnamed'}`;
          if (!kinds.has(kind)) kinds.set(kind, []);
          kinds.get(kind).push(l);
        }
        for (const [kind, list] of kinds) {
          if (list.length < min || deep.has(kind)) {
            for (const l of list) {
              nodes.set(l, host(l, up));
              const below = kids.get(l) ?? [];
              if (below.length) work.push([below, l]);
            }
            continue;
          }
          const all = list.map((l) => seen.get(l)).filter(Boolean), more = list.map((l) => unseen.get(l)).filter(Boolean);
          nodes.set(kind, { label: kind, up, depth: depths.get(list[0]) ?? 0, group: list.length, auth: !!all[0]?.auth, requests: all.reduce((n, e) => n + e.requests, 0), last: all.reduce((n, e) => Math.max(n, e.last), 0) || null, ways: [],
            more: more.reduce((n, u) => n + u.more, 0), names: more.flatMap((u) => u.names).slice(0, MAP_NAMES), hosts: [...list].sort((a, b) => (seen.get(b)?.last ?? 0) - (seen.get(a)?.last ?? 0)).slice(0, GROUP_HOSTS).map((l) => host(l, up)) });
          const below = list.flatMap((l) => kids.get(l) ?? []);
          if (below.length) work.push([below, kind]);
        }
      }
      return nodes;
    };
    // However many hosts there are, the map stays small: the more, the sooner they are grouped.
    let nodes;
    for (const min of [MAP_GROUP, 6, 3, 1]) { nodes = draw(min); if (nodes.size <= MAP_NODES) break; }
    const ways = new Map();
    for (const s of known) for (const [label, h] of s.hosts) for (const w of [h.from, ...h.ways ?? []]) if (w && w !== label && w !== from(label) && nodes.has(w) && nodes.has(label)) ways.set(label, (ways.get(label) ?? new Set()).add(w));
    for (const [label, w] of ways) nodes.get(label).ways = [...w];
    return { sids: group.map((s) => s.sid), deepest, visited: seen.size, named: first.size, nodes: [...nodes.values()].sort((a, b) => a.depth - b.depth || (a.label < b.label ? -1 : 1)) };
  }
  detail(sid) {
    const s = this.sessions.get(sid);
    if (!s) return null;
    const { group, known } = this.groups().find((g) => g.group.includes(s)), { first, depths } = known.length > 1 ? Stats.ways(known) : { first: s.hosts, depths: null };
    const hosts = [...s.hosts].filter(([, h]) => h.requests).map(([label, { paths, ways, ...h }]) => ({ label, ...h, depth: depths?.get(label) ?? h.depth, from: first.get(label).from })).sort((a, b) => a.depth - b.depth).slice(-200);
    // The way to the deepest one, also over hosts that only another address went to.
    const way = [], by = new Map(hosts.map((h) => [h.label, h]));
    for (let at = hosts.at(-1)?.label; at && !way.some((h) => h.label === at); at = first.get(at)?.from) way.unshift(by.get(at) ?? { label: at, requests: s.hosts.get(at)?.requests ?? 0 });
    const linked = [...s.links].map((id) => this.sessions.get(id)).filter(Boolean).map((o) => ({ sid: o.sid, ip: o.ip, origin: o.origin }));
    return { ...this.summary(s), tokens: Stats.tokens(s, group.some((o) => o.taken)), depth: hosts.at(-1)?.depth ?? 0, way, ...diagnose(s), linked, traces: [...s.traces.values()].sort((a, b) => b.count - a.count), prints: [...s.prints].sort((a, b) => b[1] - a[1]), hours: s.hours, techniques: [...s.techniques].sort((a, b) => b[1] - a[1]), similar: similar(s, this.sessions.values()), tools: [...s.tools].sort((a, b) => b[1] - a[1]), hosts, recent: [...s.recent].reverse() };
  }
}

const PAUSE = 60000, MAX_PAUSES = 8, MAX_RUNS = 50;

// One JSON line per request, and one for each run that is started. The log is
// only ever added to; the numbers are rebuilt from it at start. A request
// belongs to the run whose start is the latest one before it.
export class Telemetry {
  constructor({ dir, maxLogBytes, origins, restore = null }) {
    this.origins = origins; this.restore = restore;
    this.dir = dir; this.maxLogBytes = maxLogBytes;
    this.file = dir && join(dir, 'events.jsonl');
    this.logBytes = 0; this.logFull = false; this.logError = null;
    this.torn = false; this.gaps = false; // half a line at the end; requests that are not in the log
    this.queue = []; this.writing = null; this.missed = null; this.latest = 0;
    this.hold = false; // a run is waiting for its turn to write
    this.reset([]);
  }
  reset(marks) {
    this.all = new Stats(this.origins);
    this.pauses = [];
    this.runs = [{ id: 'first', name: 'Run 1', from: 0 }, ...marks].sort((a, b) => a.from - b.from).map((m) => ({ ...m, stats: new Stats(this.origins, this.all) }));
  }
  get sessions() { return this.all.sessions; }
  get knowledge() { return this.all.knowledge; }

  async *lines(end) {
    if (end < 1) return;
    for await (const line of createInterface({ input: createReadStream(this.file, { end: end - 1 }) })) {
      try { const ev = JSON.parse(line); if (ev) yield ev; } catch { /* a line cut off by a crash */ }
    }
  }
  async load() {
    if (!this.dir) return;
    await mkdir(this.dir, { recursive: true });
    if (!existsSync(this.file)) return;
    // It holds addresses of visitors: a log from an older version becomes private too.
    await chmod(this.file, 0o600).catch(() => {});
    await endLine(this.file).catch((e) => { this.logError = e.code || String(e); this.torn = true; });
    this.logBytes = (await stat(this.file)).size;
    if (this.logBytes >= this.maxLogBytes) this.logFull = true;
    await this.replay(this.logBytes, this.restore);
  }
  async replay(end, also = null) {
    // Requests go on arriving while the file is read: they are added after it.
    this.missed = [];
    try {
      this.useReplay(await this.readLog(end, also));
    } finally { this.missed = null; }
  }
  async readLog(end, also, mark = null) {
    const marks = [];
    for await (const ev of this.lines(end)) if (ev.run) marks.push(ev.run);
    if (mark) marks.push(mark);
    const next = new Telemetry({ dir: null, maxLogBytes: 0, origins: this.origins });
    next.reset(marks);
    for await (const ev of this.lines(end)) { also?.(ev); if (ev.sid) next.apply(ev); }
    return next;
  }
  useReplay(next) {
    for (const ev of this.missed) next.apply(ev);
    ({ all: this.all, runs: this.runs, pauses: this.pauses } = next);
  }

  record(of) {
    // Read back from the line: a piece of a request would keep all of it in memory.
    const line = `${JSON.stringify(of)}\n`, ev = JSON.parse(line);
    this.apply(ev);
    this.missed?.push(ev);
    if (!this.append(line)) this.gaps = true;
  }
  fits(line) { return this.logBytes + Number(this.torn) + Buffer.byteLength(line) <= this.maxLogBytes; }
  // The way into the log for everything but the mark of a run: nothing is queued past the limit.
  append(line) {
    if (!this.file) return true;
    if (!this.fits(line)) { this.logFull = true; return false; }
    this.logBytes += Buffer.byteLength(line);
    this.queue.push(line);
    this.writing ??= this.drain();
    return true;
  }
  // What is in the file, and what is still on its way there.
  async measure(batch = '') {
    const size = await stat(this.file).then((s) => (s.isFile() ? s.size : 0), (e) => { if (e.code === 'ENOENT') return 0; throw e; });
    this.logBytes = this.queue.reduce((n, line) => n + Buffer.byteLength(line), size + Buffer.byteLength(batch));
    return size;
  }
  async drain() {
    await null;
    while (this.queue.length && !this.hold) {
      const batch = this.queue.splice(0).join('');
      try {
        if (this.torn) { await endLine(this.file); await this.measure(batch); this.torn = false; }
        await appendFile(this.file, batch, { mode: 0o600 });
        this.logError = null;
      } catch (e) {
        this.logError = e.code || String(e);
        this.gaps = true;
        // What did not get to the disk takes no space there: the log goes on as soon as it can.
        this.torn = await this.measure().catch(() => { this.logBytes -= Buffer.byteLength(batch); }) !== 0;
        this.logFull = false;
      }
    }
    this.writing = null;
  }

  apply(ev) {
    const last = this.all.sessions.get(ev.sid)?.last;
    if (last && ev.ts - last >= PAUSE) {
      this.pauses.push({ from: ev.ts, quiet: ev.ts - last, ip: ev.ip });
      if (this.pauses.length > MAX_PAUSES) this.pauses.shift();
    }
    this.latest = Math.max(this.latest, ev.ts);
    this.all.apply(ev);
    this.runs.findLast((r) => r.from <= ev.ts)?.stats.apply(ev);
  }

  async writeRunMark(line) {
    const data = Buffer.from(line);
    this.logBytes += data.length;
    let written = 0, error = null;
    try {
      if (this.torn) {
        const added = await endLine(this.file);
        this.logBytes += added;
        this.torn = false;
      }
      const file = await open(this.file, 'a', 0o600);
      try { ({ bytesWritten: written } = await file.write(data)); } finally { await file.close(); }
    } catch (e) { error = e.code || String(e); }
    this.logBytes -= data.length - written;
    if (written) this.torn = written < data.length;
    // The full JSON object is already readable even if only its newline is missing.
    if (written < data.length - 1) {
      this.logFull = false;
      this.logError = error || 'Incomplete run marker';
      throw new Error(`The log cannot be written: ${this.logError}`);
    }
    this.logError = error;
  }

  // Starts a run now, or at an earlier moment that then splits what was counted.
  // It counts only when its mark is in the log, so that a restart finds the same runs.
  async startRun({ name, from } = {}) {
    if (this.missed || this.starting) throw new Error('Another run is being started');
    if (this.runs.length >= MAX_RUNS) throw new Error(`There are ${MAX_RUNS} runs already`);
    const past = from !== undefined && from !== null, lost = () => { if (past && (this.gaps || !this.file)) throw new Error('Only possible while everything is in the log'); };
    if (past && (!Number.isSafeInteger(from) || from < 1 || from > Date.now())) throw new Error('The start must be in the past');
    lost();
    this.starting = true;
    // However many requests come in, a run that starts now waits for one write only. One in the past needs all of them in the file.
    this.hold = !past;
    try {
      while (this.writing) await this.writing;
      lost();
      // A run that starts now starts here, not before the wait: what came in meanwhile is in the old one,
      // also when it came in this very millisecond.
      const now = Date.now(), mark = { id: `r${now.toString(36)}`, name: String(name || '').trim().slice(0, 60) || `Run ${this.runs.length + 1}`, from: past ? from : now + (this.latest === now) };
      if (this.runs.some((r) => r.from === mark.from)) throw new Error('A run starts at that moment already');
      const line = `${JSON.stringify({ ts: now, run: mark })}\n`;
      this.missed = [];
      const next = past ? await this.readLog(this.logBytes, null, mark) : null;
      // Check requests from the replay before committing the new run to disk.
      while (this.writing) await this.writing;
      lost();
      if (this.file && !this.fits(line)) throw new Error('The run does not fit in the event log');
      if (!past) this.runs.push({ ...mark, stats: new Stats(this.origins, this.all) });
      if (this.file) {
        // Keep other writes queued until the outcome of the marker write is known.
        this.hold = false;
        const saved = this.writeRunMark(line);
        this.writing = saved.catch(() => {}).then(() => this.drain());
        try { await saved; } catch (e) { if (!past) this.dropRun(mark); throw e; }
      }
      if (past) this.useReplay(next);
      return mark;
    } finally {
      this.missed = null; this.starting = this.hold = false;
      if (this.queue.length) this.writing ??= this.drain();
    }
  }
  // Its mark is not in the log: what it has counted belongs to the run before it.
  dropRun(mark) {
    this.runs = this.runs.filter((r) => r.id !== mark.id);
    for (const ev of this.missed) if (ev.ts >= mark.from) this.runs.findLast((r) => r.from <= ev.ts)?.stats.apply(ev);
  }

  // 'all', the id of a run, or nothing for the newest run.
  view(run) { return run === 'all' ? this.all : run ? this.runs.find((r) => r.id === run)?.stats ?? null : this.runs.at(-1).stats; }
  overview(run = 'all') {
    const stats = this.view(run);
    return stats && {
      now: Date.now(), log: { bytes: this.logBytes, max: this.maxLogBytes, full: this.logFull, error: this.logError }, originData: this.origins.loaded,
      runs: this.runs.map(({ id, name, from, stats: s }, i) => ({ id, name, from, to: this.runs[i + 1]?.from ?? null, requests: [...s.sessions.values()].reduce((n, x) => n + x.requests, 0) })),
      pauses: [...this.pauses].reverse(), whole: this.all.reach(), ...stats.overview(),
    };
  }
  map(sid, run = 'all') { return this.view(run)?.map(sid) ?? null; }
  detail(sid, run = 'all') { return this.view(run)?.detail(sid) ?? null; }
}
