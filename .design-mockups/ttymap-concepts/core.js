// Shared data + braille engine for the three ttymap-inspired design concepts.
// Reads the real public feed from pizca.me; falls back to a clearly marked
// synthetic demo dataset when the feed is empty or unreachable (mockup only).

export const FONT_URL = '/assets/fonts/JetBrainsMono-Regular.woff2';
export const FONT_BOLD_URL = '/assets/fonts/JetBrainsMono-Bold.woff2';

export async function loadFeed() {
  try {
    const r = await fetch('/api/public-feed', { cache: 'no-store' });
    if (!r.ok) throw new Error('feed ' + r.status);
    const data = await r.json();
    if (data && data.summary && data.summary.probes > 0) return { ...normalizeFeed(data), demo: false };
    return { ...syntheticFeed(), demo: true, liveSummary: data?.summary || null };
  } catch {
    return { ...syntheticFeed(), demo: true };
  }
}

function normalizeFeed(d) {
  const funnelLabels = ['PRIMER CONTACTO', 'SECRETO EXPUESTO', 'TOKEN REUTILIZADO', 'EN MAZE', 'HONEYTOKEN'];
  return {
    ...d,
    traps: (d.traps || []).map(t => ({ id: t.id, name: t.label || t.name || t.id, count: t.count || 0 })),
    countries: (d.countryStats || d.countries || []).map(c => ({ code: c.cc || c.code, n: c.count || 0 })),
    ua: (d.uas || d.ua || []).map(u => ({ label: u.label, count: u.count || 0 })),
    funnel: (d.funnel || []).map((f, i) => ({ label: funnelLabels[i] || f.label.toUpperCase().slice(0, 22), count: f.count || 0 })),
    captures: (d.captures || []).map(c => ({
      utc: c.utc || c.time || '', ip: c.ip || '', country: c.country || c.cc || '',
      ua_short: c.ua_short || c.ua || '', path: c.path || '', score: c.score || 0,
      outcome: c.outcome || '', trapId: c.trapId || '',
    })),
  };
}

function syntheticFeed() {
  const daily = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const label = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const burst = [3, 1, 0, 0, 8, 2, 1, 0, 0, 0, 14, 5, 2, 0, 0, 9, 3, 1, 0, 0, 22, 7, 4, 1, 0, 0, 12, 6, 3, 9][29 - i];
    daily.push({ label, probes: burst * 2, artex: burst, canary: burst > 12 ? 2 : 0 });
  }
  const traps = [
    { id: 'env', name: '/.env', count: 74 },
    { id: 'git', name: '/.git/config', count: 61 },
    { id: 'docker', name: 'Docker API', count: 58 },
    { id: 'creds', name: 'credentials.json', count: 34 },
    { id: 'canary', name: 'canary callback', count: 7 },
    { id: 'maze', name: 'maze / tarpit', count: 43 },
    { id: 'login', name: '/admin/login', count: 27 },
  ];
  const countries = ['DE', 'US', 'NL', 'FR', 'CN', 'GB', 'SG', 'BR', 'RU', 'JP', 'CA', 'AU'];
  const ua = [
    { label: 'python-requests/2.31', count: 88 },
    { label: 'curl/8.5.0', count: 62 },
    { label: 'artex-i0942 (AI)', count: 41 },
    { label: 'Go-http-client/1.1', count: 28 },
    { label: 'Mozilla/5.0 (X11; Linux)', count: 24 },
  ];
  const captures = [];
  const paths = ['/.env', '/.git/config', '/version', '/containers/json', '/admin/login', '/v1/status', '/c/canary-9f2', '/handover/'];
  const uas = ['artex-i0942', 'python-requests/2.31', 'curl/8.5.0', 'Go-http-client/1.1', 'norma/0.4'];
  const outcomes = ['EN MAZE', 'HONEYTOKEN', 'ARTEX LEAD', 'PROBE'];
  for (let i = 0; i < 12; i++) {
    captures.push({
      utc: new Date(today.getTime() - i * 187000).toISOString().slice(11, 19),
      ip: `${[185, 91, 203, 45, 103, 172, 198, 77][i % 8]}.${[210, 44, 18, 62, 27, 91, 53, 140][i % 8]}.${(i * 37 + 11) % 255}.x`,
      country: countries[i % countries.length],
      ua_short: uas[i % uas.length],
      path: paths[i % paths.length],
      score: [92, 78, 64, 55, 41, 30, 22, 15, 88, 71, 49, 33][i],
      outcome: outcomes[i % outcomes.length],
      trapId: traps[i % traps.length].id,
    });
  }
  const heat = [];
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) heat.push({ d, h, v: (d * 7 + h * 13 + ((d * h) % 11)) % 23 });
  return {
    summary: { sources: 29, probes: 304, artex_high: 3, canaries: 7, countries: 12, tarpit_hours: 4.2 },
    deltas: { sources: '+4', probes: '+38', artex_high: '+1', canaries: '+2' },
    daily, traps, countries, ua, captures, heat,
    funnel: [
      { label: 'PRIMER CONTACTO', count: 304 },
      { label: 'SECRETO EXPUESTO', count: 142 },
      { label: 'TOKEN REUTILIZADO', count: 38 },
      { label: 'EN MAZE', count: 43 },
      { label: 'HONEYTOKEN', count: 7 },
    ],
  };
}

// Coarse continent polygons (lon, lat) for a clean braille world raster.
const LAND = [
  [[-168,65],[-155,71],[-130,70],[-110,68],[-95,72],[-80,62],[-60,52],[-52,47],[-66,44],[-75,35],[-81,25],[-90,21],[-97,26],[-105,20],[-117,32],[-124,40],[-125,49],[-135,57],[-150,60],[-168,65]],
  [[-81,9],[-72,12],[-60,10],[-50,2],[-35,-6],[-38,-15],[-48,-25],[-58,-35],[-65,-45],[-70,-54],[-75,-46],[-72,-30],[-70,-18],[-80,-5],[-81,9]],
  [[-10,36],[-9,43],[-2,48],[3,51],[8,54],[12,56],[20,55],[28,60],[31,70],[45,68],[60,70],[80,73],[105,76],[130,72],[160,68],[175,65],[160,60],[142,54],[135,44],[128,38],[121,31],[122,23],[110,20],[105,10],[100,3],[95,16],[88,22],[80,8],[72,20],[66,25],[58,24],[50,30],[43,12],[35,30],[28,36],[20,40],[12,44],[3,42],[-5,36],[-10,36]],
  [[-17,15],[-16,28],[-6,36],[10,37],[20,32],[33,31],[43,12],[51,11],[42,-2],[40,-15],[35,-24],[28,-33],[18,-34],[12,-18],[9,-1],[-2,5],[-10,5],[-17,15]],
  [[113,-22],[115,-33],[122,-34],[130,-32],[138,-35],[146,-39],[153,-28],[153,-20],[145,-15],[136,-12],[130,-12],[122,-17],[113,-22]],
  [[-52,60],[-42,60],[-20,70],[-22,81],[-40,83],[-58,80],[-62,72],[-52,60]],
  [[-6,50],[2,53],[-2,58],[-6,56],[-6,50]],
  [[130,31],[136,35],[141,41],[145,44],[142,38],[137,34],[130,31]],
  [[-180,-70],[-120,-72],[-60,-70],[0,-70],[60,-68],[120,-70],[180,-70],[180,-90],[-180,-90],[-180,-70]],
];

function inPoly(x, y, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) hit = !hit;
  }
  return hit;
}
export function isLand(lon, lat) {
  for (const p of LAND) if (inPoly(lon, lat, p)) return true;
  return false;
}

const BITS = [1, 2, 4, 8, 16, 32, 64, 128]; // (x0,y0),(x0,y1),(x0,y2),(x1,y0),(x1,y1),(x1,y2),(x0,y3),(x1,y3)
export function brailleChar(dots) {
  let n = 0x2800;
  for (let i = 0; i < 8; i++) if (dots[i]) n += BITS[i];
  return String.fromCharCode(n);
}

// Renders a ttymap-like two-layer braille map into container with layers:
// .bm-sea (blue dots), .bm-land (green dots), .bm-mark (white/gold blips + labels).
export function renderBrailleMap(container, { cols = 118, rows = 30, lon = -10, lat = 28, zoom = 1, blips = [], style = 'dark' } = {}) {
  const W = cols * 2, H = rows * 4;
  const sea = [], land = [], marks = [];
  const spanLon = 360 / zoom, spanLat = 170 / zoom;
  for (let cy = 0; cy < H; cy++) {
    const latY = lat + spanLat / 2 - (cy + 0.5) * spanLat / H;
    for (let cx = 0; cx < W; cx++) {
      const lonX = ((lon - spanLon / 2 + (cx + 0.5) * spanLon / W + 540) % 360) - 180;
      const isL = Math.abs(latY) <= 85 && isLand(lonX, latY);
      const grid = (cx % 16 === 0 || cy % 12 === 0) ? 1 : 0;
      sea.push(isL ? 0 : (grid ? 1.4 : 1));
      land.push(isL ? 1 : 0);
      marks.push(0);
    }
  }
  // Blips: from lon/lat into cell coordinates, lighting a 2x2 dot cluster.
  for (const b of blips) {
    const px = ((b.lon - (lon - spanLon / 2) + 540) % 360) / spanLon * W;
    const py = (lat + spanLat / 2 - b.lat) / spanLat * H;
    const ix = Math.round(px), iy = Math.round(py);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = ix + dx, y = iy + dy;
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      if (Math.abs(dx) + Math.abs(dy) <= 1) marks[y * W + x] = 1;
    }
  }
  // White coastline: light the outer land dots where land meets sea.
  for (let cy = 1; cy < H - 1; cy++) for (let cx = 1; cx < W - 1; cx++) {
    const i = cy * W + cx;
    if (land[i] && (!land[i - 1] || !land[i + 1] || !land[i - W] || !land[i + W])) marks[i] = 2;
  }
  const layer = (arr, min) => {
    let s = '';
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const d = [];
        for (let k = 0; k < 8; k++) {
          const x = gx * 2 + (k >= 3 && k <= 5 || k === 7 ? 1 : 0);
          const y = gy * 4 + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : k === 3 ? 0 : k === 4 ? 1 : k === 5 ? 2 : k === 6 ? 3 : 3);
          d.push(arr[y * W + x] >= min ? 1 : 0);
        }
        s += brailleChar(d);
      }
      s += '\n';
    }
    return s;
  };
  container.innerHTML = '';
  const seaPre = document.createElement('pre'); seaPre.className = 'bm-sea'; seaPre.textContent = layer(sea, 0.9);
  const landPre = document.createElement('pre'); landPre.className = 'bm-land'; landPre.textContent = layer(land, 0.9);
  const coast = marks.map(v => v === 2 ? 1 : 0);
  const blip = marks.map(v => v === 1 ? 1 : 0);
  const coastPre = document.createElement('pre'); coastPre.className = 'bm-coast'; coastPre.textContent = layer(coast, 0.9);
  const markPre = document.createElement('pre'); markPre.className = 'bm-mark'; markPre.textContent = layer(blip, 0.9);
  container.append(seaPre, landPre, coastPre, markPre);
  for (const b of blips) {
    const px = ((b.lon - (lon - spanLon / 2) + 540) % 360) / spanLon * W;
    const py = (lat + spanLat / 2 - b.lat) / spanLat * H;
    if (px < 4 || px > W - 8 || py < 2 || py > H - 2) continue;
    const tag = document.createElement('span');
    tag.className = 'bm-tag';
    tag.style.left = `${px / W * 100}%`;
    tag.style.top = `${py / H * 100}%`;
    tag.textContent = b.label;
    container.append(tag);
  }
}

export const GEO = {
  DE: [10.4, 51.2], US: [-98, 39], NL: [5.3, 52.1], FR: [2.2, 46.6], CN: [104, 35],
  GB: [-2, 54], SG: [103.8, 1.3], BR: [-52, -10], RU: [90, 60], JP: [138, 36],
  CA: [-106, 56], AU: [134, -25], ES: [-3.7, 40.4], IT: [12.5, 42.8], IN: [78, 21],
  KR: [128, 36], UA: [31, 49], PL: [19, 52], TR: [35, 39], VN: [106, 16],
};

export function countryBlips(feed) {
  const list = feed.countries && Array.isArray(feed.countries) && feed.countries.length
    ? (typeof feed.countries[0] === 'string'
        ? feed.countries.map((c, i) => ({ code: c, n: 12 - i }))
        : feed.countries.map(c => ({ code: c.code || c.country, n: c.n ?? c.count ?? c.probes ?? 1 })))
    : Object.keys(GEO).slice(0, 12).map((code, i) => ({ code, n: 14 - i }));
  return list.map(b => ({ ...b, ...(GEO[b.code] ? { lon: GEO[b.code][0], lat: GEO[b.code][1], label: `${b.code} ${b.n}` } : {}) })).filter(b => b.lon !== undefined);
}

export function brailleBar(value, max, width = 14) {
  const chars = [' ', '⠁', '⠃', '⠇', '⠏', '⠟', '⠿', '⣿'];
  const n = Math.round(Math.min(1, Math.max(0, value / (max || 1))) * width * 7);
  let out = '';
  for (let i = 0; i < width; i++) {
    const v = Math.max(0, Math.min(7, n - i * 7));
    out += chars[v];
  }
  return out;
}

export function asciiBar(value, max, width = 24, fill = '█', empty = '░') {
  const n = Math.round(Math.min(1, Math.max(0, value / (max || 1))) * width);
  return fill.repeat(n) + empty.repeat(width - n);
}

export function conceptSwitcher(active) {
  const items = [
    ['atlas.html', '01 NIGHT ATLAS'],
    ['signal.html', '02 CRT SIGNAL DECK'],
    ['dossier.html', '03 BRIGHT DOSSIER'],
  ];
  return `<nav class="concept-switch" aria-label="Conceptos de diseño">
    <span class="cs-tag">TTYMAP × PIZCA · CONCEPTOS</span>
    ${items.map(([href, label]) => `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
    <a href="/" class="cs-real">↗ SITIO ACTUAL</a>
  </nav>`;
}
