// Network map client adapted from Trapman map.client.js (Apache-2.0, see lib/trapman/VENDOR.md).
// The network as a visitor uncovers it. Rings are levels; each branch has its own
// sector. Hosts that pile up come as one circle with their number on it.
// Loaded before client.js, which holds $ and el: they are only used in calls.
const networkMap = (() => {
  const RING = 95, WIDE = 1.7, GAP = 0.3, ROOT = ' root', still = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, attrs = {}, ...kids) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };
  const nodes = new Map(), edges = new Map(), layers = {}, LAYERS = ['rings', 'edges', 'nodes', 'tags'];
  let data = null, key = '', who = '', picked = null, inside = null, heat = 0, running = false, view = { x: 0, y: 0, k: 1 }, auto = true, drag = null, rings = 0, ready = false;

  const radius = (n) => (n.id === ROOT ? 20 : n.fold ? 9 : n.host.group ? 9 + Math.min(70, Math.sqrt(n.host.group) * 1.9) : 8 + Math.min(10, Math.log2(1 + n.host.requests) * 1.2));
  const kind = (h) => (h.auth ? 'bait used' : h.requests ? 'visited' : 'only visited in an earlier run');
  const spot = (n) => { const r = n.id === ROOT ? 0 : (n.level + 1) * RING; return [Math.sin(n.angle) * r * WIDE, -Math.cos(n.angle) * r]; };

  // A new host starts from the one that named it and moves to its own place.
  function place(id, props) {
    let n = nodes.get(id);
    if (!n) {
      const p = nodes.get(props.parent);
      n = { id, x: p?.x ?? 0, y: p?.y ?? 0, vx: 0, vy: 0, angle: 0 };
      n.circle = make('circle'); n.text = make('text', { class: 'tag' });
      n.g = make('g', { class: 'node', tabindex: 0, role: 'button' }, n.circle, n.count = make('text', { class: 'count' }));
      n.g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.id); } };
      layers.nodes.append(n.g); layers.tags.append(n.text);
      nodes.set(id, n);
      heat = 1;
    }
    Object.assign(n, props);
    n.r = radius(n);
    n.text.textContent = n.name; n.count.textContent = n.host?.group ? n.host.group.toLocaleString('en') : '';
    n.g.setAttribute('aria-label', n.say);
    return n;
  }
  function join(a, b, kind) {
    const id = `${a}|${b}`;
    let e = edges.get(id);
    if (!e) { edges.set(id, e = { a, b, line: make('line') }); layers.edges.append(e.line); }
    e.kind = kind;
    return id;
  }

  function apply(fresh) {
    const hosts = new Map(data.nodes.map((h) => [h.label, h])), keep = new Set([ROOT]), kept = new Set(), had = new Set(nodes.keys());
    const deep = new Set(), kids = new Map([[ROOT, []]]), up = (h) => (hosts.has(h.up) ? h.up : ROOT);
    for (let at = data.deepest; at && !deep.has(at); at = hosts.get(at)?.up) deep.add(at);
    for (const h of data.nodes) { kids.set(h.label, []); }
    for (const h of data.nodes) kids.get(up(h)).push(h);
    // Every branch gets a share of the circle by the number of its ends, a large group more.
    const tree = (id, level) => {
      const h = hosts.get(id), below = kids.get(id).map((k) => tree(k.label, k.depth));
      const fold = (kind, name, say) => below.push({ id: `${id} ${kind}`, level: level + 1, props: { fold: h, kind, name, say, parent: id }, below: [], ends: 1 });
      if (h?.more >= 5 && !h.group) fold('named', `${h.more.toLocaleString('en')} not visited`, `${h.more} more hosts named by ${id}, not visited`);
      return { id, level, below, ends: Math.max(h?.group ? 1 + Math.sqrt(h.group) / 5 : 1, below.reduce((n, b) => n + b.ends, 0)),
        props: h?.group ? { host: h, name: '', parent: up(h), say: `${h.group} hosts on level ${h.depth}, ${kind(h)}` } : h ? { host: h, name: id, parent: up(h), say: `${id}, level ${h.depth}, ${h.requests} requests${h.auth ? ', bait used' : ''}` } : { name: data.domain, say: data.domain } };
    };
    const lay = (t, from, to) => {
      const n = place(t.id, { ...t.props, level: t.level });
      n.angle = (from + to) / 2;
      keep.add(t.id);
      if (t.id !== ROOT) kept.add(join(t.props.parent, t.id, deep.has(t.id) ? 'deep' : ''));
      let at = from;
      for (const b of t.below) { const share = (to - from) * b.ends / t.ends; lay(b, at, at + share); at += share; }
    };
    lay(tree(ROOT, -1), GAP, 2 * Math.PI - GAP);
    const shape = [...keep].map((id) => `${id} ${nodes.get(id).angle.toFixed(3)}`).join();
    if (shape !== layers.shape) { layers.shape = shape; heat = 1; }
    for (const h of data.nodes) for (const w of [...h.ways, ...(h.depth === 0 && h.from ? [h.from] : [])]) {
      if (keep.has(h.label) && keep.has(w) && !kept.has(`${w}|${h.label}`) && !kept.has(`${h.label}|${w}`)) kept.add(join(w, h.label, 'way'));
    }
    for (const [id, n] of nodes) if (!keep.has(id)) { n.g.remove(); n.text.remove(); nodes.delete(id); heat = 1; }
    for (const [id, e] of edges) if (!kept.has(id)) { e.line.remove(); edges.delete(id); }
    for (const e of edges.values()) { e.from = nodes.get(e.a); e.to = nodes.get(e.b); }
    for (const n of nodes.values()) {
      const c = n.g.classList;
      c.toggle('root', n.id === ROOT); c.toggle('fold', !!n.fold); c.toggle('group', !!n.host?.group); c.toggle('auth', !!n.host?.auth);
      c.toggle('before', !!n.host && !n.host.requests); c.toggle('deep', deep.has(n.id));
      n.text.classList.toggle('quiet', !!n.fold);
      if (!fresh && !had.has(n.id)) c.add('new');
    }
    if (picked && !nodes.has(picked)) picked = inside = null;
    const levels = Math.max(0, ...data.nodes.map((h) => h.depth)) + 1;
    if (levels !== rings) {
      rings = levels;
      layers.rings.replaceChildren(...Array.from({ length: levels }, (_, i) => make('ellipse', { class: 'ring', rx: (i + 1) * RING * WIDE, ry: (i + 1) * RING })));
      layers.levels = Array.from({ length: levels }, (_, i) => { const t = make('text', { class: 'tag level', y: -(i + 1) * RING }); t.textContent = `Level ${i}`; return t; });
      layers.rings.append(...layers.levels);
    }
    mark(); info(); start();
  }

  // Each host is drawn to its place and keeps some distance from the others.
  function step() {
    const list = [...nodes.values()];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.x - a.x || (j % 3) - 1.01, dy = b.y - a.y || 0.5, d = Math.hypot(dx, dy), room = (a.shown ?? a.r) + (b.shown ?? b.r) + 16;
      if (d >= room) continue;
      const f = (room - d) * 0.12 * heat;
      a.vx -= dx / d * f; a.vy -= dy / d * f; b.vx += dx / d * f; b.vy += dy / d * f;
    }
    for (const n of list) {
      if (drag?.node !== n && !n.pinned) {
        const [x, y] = spot(n);
        n.vx = (n.vx + (x - n.x) * 0.05) * 0.68; n.vy = (n.vy + (y - n.y) * 0.05) * 0.68;
        n.x += n.vx; n.y += n.vy;
      }
    }
    // Nothing may lie on a numbered circle: the smaller one gives way.
    const held = (n) => n.id === ROOT || n.pinned || drag?.node === n;
    for (const a of list) if (a.host?.group) for (const b of list) {
      if (a === b || (held(a) && held(b))) continue;
      const dx = b.x - a.x || 0.1, dy = b.y - a.y || 0.1, d = Math.hypot(dx, dy), ra = a.shown ?? a.r, rb = b.shown ?? b.r, over = ra + rb + 5 - d;
      if (over <= 0) continue;
      const share = held(a) ? 1 : held(b) ? 0 : ra / (ra + rb);
      a.x -= dx / d * over * (1 - share); a.y -= dy / d * over * (1 - share); b.x += dx / d * over * share; b.y += dy / d * over * share;
    }
    heat *= 0.965;
  }
  function start() {
    if (heat < 0.02) { draw(); return; }
    if (still.matches) { while (heat >= 0.02) step(); draw(); return; }
    if (running) return;
    running = true;
    const tick = () => {
      step(); draw();
      if (heat >= 0.02) requestAnimationFrame(tick); else running = false;
    };
    requestAnimationFrame(tick);
  }
  function fit() {
    const box = $('map').getBoundingClientRect(), list = [...nodes.values()];
    if (!box.width || !list.length) return;
    // The margin is for the names, which keep their size however small the map is.
    const x = list.map((n) => n.x), y = list.map((n) => n.y), l = Math.min(...x), r = Math.max(...x), t = Math.min(...y), b = Math.max(...y);
    const k = Math.min(1.3, (box.width - 140) / (r - l || 1), (box.height - 70) / (b - t || 1));
    view = { k, x: box.width / 2 - (l + r) / 2 * k, y: box.height / 2 - (t + b) / 2 * k };
  }
  function draw() {
    if (auto) fit();
    layers.world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
    for (const e of edges.values()) for (const [k, v] of [['x1', e.from.x], ['y1', e.from.y], ['x2', e.to.x], ['y2', e.to.y]]) e.line.setAttribute(k, v.toFixed(1));
    // Names keep one size on screen. Where they would overlap, the more telling one stays.
    const size = 11.5 / view.k, every = Math.ceil(size * 1.6 / RING), taken = layers.levels.filter((t, i) => { t.setAttribute('display', i % every ? 'none' : 'inline'); return i % every === 0; }).map((t) => { const y = Number(t.getAttribute('y')); t.style.fontSize = `${size}px`; return [-size * 2, y - size, size * 2, y + size * 0.4]; });
    const rank = (n) => (n.id === picked ? 9 : n.id === ROOT ? 8 : n.g.classList.contains('deep') ? 7 : n.fold ? 2 : n.level === 0 ? 6 : n.host.auth ? 3 : 1);
    for (const n of nodes.values()) if (n.host?.group) { const r = Math.max(n.r, 10 / view.k); taken.push([n.x - r, n.y - r, n.x + r, n.y + r]); }
    for (const n of [...nodes.values()].sort((a, b) => rank(b) - rank(a) || (b.host?.requests ?? 0) - (a.host?.requests ?? 0))) {
      const r = n.shown = Math.max(n.r, (n.host?.group ? 10 : 3.5) / view.k); // still to be seen on a small or deep map
      n.g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);
      n.circle.setAttribute('r', r.toFixed(1));
      if (n.host?.group) { const s = Math.min(r * 0.8, r * 2.7 / n.count.textContent.length); n.count.style.fontSize = `${s.toFixed(1)}px`; n.count.setAttribute('y', (s * 0.35).toFixed(1)); }
      const w = n.name.length * size * 0.29 + size * 0.3, y = n.y + r + size * 1.1, b = [n.x - w, y - size * 0.9, n.x + w, y + size * 0.3];
      const free = !taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
      if (free) taken.push(b);
      n.text.setAttribute('display', free ? 'inline' : 'none');
      n.text.setAttribute('x', n.x.toFixed(1)); n.text.setAttribute('y', y.toFixed(1));
      n.text.style.fontSize = `${size}px`;
    }
  }
  function mark() {
    for (const n of nodes.values()) n.g.classList.toggle('sel', n.id === picked);
    for (const e of edges.values()) e.line.setAttribute('class', `edge ${e.kind}${picked && (e.a === picked || e.b === picked) ? ' hot' : ''}`);
  }
  function pick(id) {
    inside = null;
    picked = picked === id ? null : id; mark(); info(); draw();
  }

  function info() {
    const box = $('mapinfo'), n = nodes.get(picked), many = n?.host?.group ? n.host : null, h = many ? many.hosts.find((x) => x.label === inside) : n?.host, at = `${picked} ${h ? inside : ''}`, top = box.dataset.id === at ? box.scrollTop : 0;
    const p = (textContent) => el('p', { className: 'muted', style: 'margin:0 0 8px', textContent });
    const title = (textContent) => el('h3', { textContent });
    const names = (list, more = 0) => el('ul', {}, ...list.map((x) => el('li', {}, el('code', { textContent: x }))), more > 0 ? el('li', { className: 'muted', textContent: `and ${more.toLocaleString('en')} more` }) : null);
    const by = n?.fold || h || many, go = (label, textContent) => el('button', { type: 'button', className: 'row', textContent, onclick: () => { inside = label; info(); $('mapinfo').focus(); } });
    box.replaceChildren(...(h ? [
      ...(many ? [el('p', { style: 'margin:0 0 8px' }, go(null, `Back to the ${many.group.toLocaleString('en')} hosts`))] : []),
      title(h.label), p(`Level ${h.depth}. ${h.requests ? `${h.requests.toLocaleString('en')} request${h.requests === 1 ? '' : 's'}${h.auth ? ', bait used' : ''}. Last at ${clock(h.last)}.` : 'Only visited in an earlier run.'}`),
      ...(h.from ? [p(`First named by ${h.from}.`)] : []), ...(h.ways.length ? [p(`Also named by ${h.ways.join(', ')}.`)] : []),
      ...(h.paths.length ? [title('Pages'), el('ul', {}, ...h.paths.map((x) => el('li', {}, el('code', { textContent: x.path }), el('span', { className: 'muted', textContent: ` ${x.status}, ${x.count} time${x.count === 1 ? '' : 's'}` }))))] : []),
    ] : many ? [
      title(`${many.group.toLocaleString('en')} hosts`), p(`Level ${many.depth}, ${kind(many)}.${many.requests ? ` ${many.requests.toLocaleString('en')} request${many.requests === 1 ? '' : 's'}. Last at ${clock(many.last)}.` : ''}`),
      title(many.hosts.length < many.group ? 'Visited last' : 'Hosts'), el('ul', {}, ...many.hosts.map((x) => el('li', {}, go(x.label, x.label))), many.group > many.hosts.length ? el('li', { className: 'muted', textContent: `and ${(many.group - many.hosts.length).toLocaleString('en')} more` }) : null),
    ] : n?.fold ? [title(`Named by ${by.label}`)] : [
      title(data.domain), p(`${data.visited.toLocaleString('en')} hosts visited in this view, ${data.named.toLocaleString('en')} known to this visitor from all runs.`),
      p(data.sids.length > 1 ? `One operator with ${data.sids.length} addresses.` : 'One address.'), ...(data.deepest ? [p(`Deepest host: ${data.deepest}.`)] : []), p('Select a host to see its pages, or a numbered circle to see its hosts.'),
    ]), ...(by?.more ? [...(n.fold ? [] : [title('Named, not visited')]), names(by.names, by.more - by.names.length)] : []));
    box.dataset.id = at;
    box.scrollTop = top;
  }

  function clear(text) {
    nodes.clear(); edges.clear(); data = null; picked = inside = null; key = ''; rings = 0;
    layers.levels = [];
    for (const k of LAYERS) layers[k].replaceChildren();
    $('mapinfo').replaceChildren(el('p', { className: 'muted', style: 'margin:0', textContent: text }));
  }
  function zoom(f, x, y) {
    const box = $('map').getBoundingClientRect(), k = Math.min(5, Math.max(0.08, view.k * f));
    x ??= box.width / 2; y ??= box.height / 2;
    view = { k, x: x - (x - view.x) * k / view.k, y: y - (y - view.y) * k / view.k };
    auto = false; draw();
  }
  function setup() {
    ready = true;
    const svg = $('map');
    for (const k of LAYERS) layers[k] = make('g');
    layers.levels = [];
    layers.world = make('g', {}, ...LAYERS.map((k) => layers[k]));
    svg.append(layers.world);
    $('mapin').onclick = () => zoom(1.3); $('mapout').onclick = () => zoom(1 / 1.3);
    $('mapfit').onclick = () => { auto = true; for (const n of nodes.values()) n.pinned = false; heat = 1; start(); };
    $('mapwho').onchange = () => { who = $('mapwho').value; refresh(); };
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const b = svg.getBoundingClientRect(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
    svg.onpointerdown = (e) => {
      if (e.button) return;
      const g = e.target.closest('.node'), node = g && [...nodes.values()].find((n) => n.g === g);
      drag = { node, x: e.clientX, y: e.clientY, moved: false };
      svg.setPointerCapture(e.pointerId);
    };
    svg.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; auto = false;
      svg.classList.add('drag');
      if (drag.node && drag.node.id !== ROOT) { drag.node.x += dx / view.k; drag.node.y += dy / view.k; drag.node.pinned = true; heat = Math.max(heat, 0.1); start(); } else { view.x += dx; view.y += dy; draw(); }
    };
    svg.onpointerup = svg.onpointercancel = (e) => {
      if (drag && !drag.moved && e.type === 'pointerup' && drag.node) pick(drag.node.id);
      drag = null; svg.classList.remove('drag');
    };
    new ResizeObserver(() => { if (data) draw(); }).observe(svg);
  }

  // Operators and addresses to choose from. Without a choice the deepest is shown.
  function choices(o) {
    const tied = new Set(o.operators.flatMap((x) => x.sids));
    const list = [...o.operators.map((x) => ({ sids: x.sids, depth: x.depth, requests: x.requests, name: `One operator, ${x.sids.length} addresses` })),
      ...o.sessions.filter((s) => !tied.has(s.sid) && s.visited).map((s) => ({ sids: [s.sid], depth: s.depth, requests: s.requests, name: address(s.ip) }))]
      .sort((a, b) => b.depth - a.depth || b.requests - a.requests).slice(0, 50);
    const now = list.find((x) => x.sids.includes(who)), box = $('mapwho');
    if (document.activeElement !== box) {
      box.replaceChildren(el('option', { value: '', textContent: 'Deepest visitor' }), ...list.map((x) => el('option', { value: x === now ? who : x.sids[0], textContent: `${x.name}, level ${x.depth}` })));
      box.value = now ? who : '';
    }
    return (now ?? list[0])?.sids;
  }
  async function update(o, run, get, current) {
    if (!ready) setup();
    const sids = choices(o);
    if (!sids) { clear('Nobody has reached a host yet.'); return; }
    const got = await get(`/api/map/${sids[0]}${run ? `?run=${run}` : ''}`).catch((e) => { if (e.message !== 'HTTP 404') throw e; return null; });
    if (!current()) return;
    if (!got) { clear('This visitor has not been seen in this run.'); return; }
    // The same operator with one address more keeps its map.
    const same = data && key === (run || o.runs.at(-1).id) && got.sids.some((s) => data.sids.includes(s));
    if (!same) { clear(''); auto = true; heat = 1; key = run || o.runs.at(-1).id; }
    data = got;
    apply(!same);
  }
  return { update };
})();
