# pizca.me — Intel Ledger · UI contract

Live UI of `pizca.me`: a defensive honeypot landing with real telemetry, a CTI reports page and a
bilingual security policy. Read this before changing layout, copy or tokens.

## 1. Principles

1. **Evidence over theatre.** No fake telemetry on the default view. All initial figures come from
   `/api/public-feed`; `/api/public-captures` backs live drill-downs. Synthetic data is only shown
   when `?demo=1` and is always labelled `MODO DEMO` (banner, amber status pill and modal subtitle).
2. **Never fake health.** The header status pill (`#statusPill` / `#statusPillText`), the `7/7` figure
   (`#statTrapsOnline`) and `#syncDot` reflect real sync state (`lastSyncOk`) and feed data:
   - Healthy live feed: sage pill with number of reported traps (`N SEÑUELOS ACTIVOS` / `N DECOYS LIVE`).
   - `?demo=1`: amber pill `MODO DEMO`, never "live" status words. Demo drill-downs read from the local
     synthetic pool (`PizcaLedger.getDemoEvents()`) and **never** query `/api/public-captures`.
   - Feed failure (`lastSyncOk === false`): amber non-pulsing `TELEMETRÍA SIN CONEXIÓN`, `#statTrapsOnline`
     shows `—`, sync line turns amber and explains retrying.
3. **One language at a time.** `es` is default; `lang` query param or `localStorage['pizca.lang']`
   selects `en`. Toggle is `#langToggle` on all three pages. Every `aria-label`, tooltip, footer and
   interactive string must localize too (no hardcoded Spanish strings in JS).

## 2. Pages and files

| Page | HTML | JS (defer, external only) | CSS |
|---|---|---|---|
| Landing / ledger | `index.html` | `atlas-map.js`, `ledger.js`, `ledger-drilldown.js` | `ledger.css`, `cradle.css`, `atlas.css` |
| CTI reports | `reports.html` | `reports.js` | `ledger.css`, `reports.css`, `cradle.css`, `atlas.css` |
| Security policy | `security.html` | `security.js` | `ledger.css`, `security.css`, `cradle.css`, `atlas.css` |
| Trapman admin panel | `dashboard.html` | `trapman-map.js`, `trapman.js` | `ledger.css`, `cradle.css`, `trapman.css`, `atlas.css` |

CSP (`vercel.json`) enforces `script-src 'self'`: **never add inline `<script>` blocks** and never
rely on inline event handlers; live index visuals use external `atlas-map.js` and `atlas.css` layered
after `ledger.css` / `cradle.css`. External assets use `?v=` cache busting; bump versions when editing CSS/JS.

## 3. Layout and tokens

- Visual identity: **CRT Night Atlas** — ttymap-inspired braille cartography fused with a 90s/00s CRT
  surveillance deck. Final tokens live in `assets/css/atlas.css` (loaded last over `cradle.css` and
  `ledger.css`): `--bg #050a18`, `--raise #08122a`, `--raise-2 #0d1a38`, `--rule #203058`,
  `--rule-strong #32477a`, `--ink #e6ebf5`, `--soft #aab4c8`, `--muted #7c8cb4`, `--sage #8df096`
  (braille land), `--sea #7f9cff`, `--cyan #5ad7ff`, `--gold #f4d35e`, `--amber #ffb000` (CRT OSD),
  `--coral #ff8e72`. JetBrains Mono throughout; body scanlines + phosphor vignette, reduced-motion safe.
  Wrap `--wrap: 1360px` with `32px` gutters (`16px` at `≤640px`).
- Topbar: `62px` sticky on desktop, static and wrapped on `≤720px`. Brand `⠿ Pizca // 001` / `GRIMOIRE EDITION`.
  Nav links: El abismo (`#telemetry`), Grimorio (`#captures`), Señuelos (`#traps`), Informes (`/reports.html`).
  Touch targets: nav links `≥40px` high on mobile, `EN` button `≥38px`.
- Hero (`#telemetry`): `ARCHIVO PROHIBIDO · VOL. XXVI · OBSERVATORIO DEFENSIVO` kicker, then `.atlas-crt`
  chassis with curved `.atlas-bezel` and `#atlasScreen` CRT: full-width two-layer braille world map
  (`#atlasBraille`: sea blue, land green, white coast, gold origin blips + country labels from
  `/api/public-feed` `countryStats`), cyan `origins · plugin` window, top-right ttymap HUD, amber
  `● REC` + ticking `TC` OSD, compass + scale bar, left `.atlas-copy` (H1, sub, CTAs, sync line),
  `:` command bar and bottom ticker. Channel strip (`CH01..CH05`) + `DEGAUSS` knob below the screen,
  then the 3 native `<button class="hero-stat">` live stats. Keyboard: `h j k l` pan, `a/z` zoom,
  `3` tilt, `:` command focus, `?` help; commands `map`, `traps`, `captures`, `reports`, `dashboard`,
  `reset`, `help`. Below `960px` HUD hides; below `640px` copy and stats stack.
- Trap strip: `.trap-strip` CSS grid (`7` cols desktop, `4` at `≤1120px`, `2` at `≤720px`) using
  `gap: 1px` hairlines on `--rule` background (no `nth-child` border hacks). Last odd chip spans full
  width (`grid-column: 1 / -1`) without extra right border. Chips are native `<button class="trap-chip">`
  showing label, count and a small sage dot (no repeated `ON` text).

## 4. Telemetry, heatmap and drill-down

- **Heatmap palette is intentionally Pizca green** (`hs-0` `#0f140c` obsidian → `hs-1 #1d3310` → `hs-2 #315414` →
  `hs-3 #57891c` → `hs-4 #86c427` → `hs-5 #c8ff66` acid/bone). Matches the voxel logo ramp and legend swatches.
  Color cells are not tabbable and not focus targets;
  access is provided by:
  - Hover/tap custom tooltip `#heatTip` showing raw probe count + relative % (`heatCounts` from feed
    is the raw matrix; `heatmap` is normalized `0–100` of peak). Never print the normalized number alone.
  - A `<details>` table (`#heatDataTable`) with exact counts per day × hour and dynamic peak summary in
    `#heatmap` `aria-label`. Sub-caption explains the relative scale.
- **Braille atlas** (`#atlasBraille`, `atlas-map.js`): coarse continent polygons rasterized into a
  2×4-dot braille grid (`cols=150, rows=33`), layered as `.bm-sea` (blue), `.bm-land` (green),
  `.bm-coast` (white) and `.bm-mark` (gold) `<pre>` elements plus country labels. Origins come from
  `/api/public-feed` `countryStats` mapped to approximate country centroids; no new personal data.
  Refreshes every 15 s alongside the ledger. No demo data, no external fetches, no inline scripts.
- **Main chart** (`#mainChart`): acid `#b7ff2e` = ARTEX (bottom segment), olive `#66724f` = other probes (top
  segment; swatch `.sw-grey` matches bar fill), blood/red `#ff3346` dot = canaries. Supports hover, click/tap to pin a
  tooltip (click outside or `Escape` clears) and keyboard (`tabindex="0"`, `ArrowLeft/Right/Home/End`,
  `Escape`). Also ships a `<details>` daily data table (`#chartDataTable`).
- **Empty state** (`feed.empty` or `summary.probes === 0`): `#analyticsBlock` (KPIs + charts) is hidden
  by default and replaced by compact `#emptyPanel` with `#toggleEmptyCharts` (`aria-expanded`,
  `aria-controls="analyticsBlock"`) to reveal empty charts on demand. Traps, safety notes and capture
  ledger stay visible. Funnel labels avoid internal raw probe tokens (use "Sondeo base (rutas inexistentes)").
- **Modal drill-down** (`#ledgerModal`, native `<dialog>` via `showModal()`):
  - Tabs use `role="tablist"`, buttons `role="tab"` with `aria-selected` and roving `tabIndex`;
    `ArrowLeft/Right/Home/End` switch tabs. `aria-live` is **not** on `.lm-body` (would announce whole
    tables); status announcements go to `#ledgerModalStatus` (`role="status"`).
  - Chips (`renderChips`): a single root filter is the title itself — do not render a duplicate chip
    or `×` for it. Chips only appear when ≥2 filters are active; `×` `aria-label` is localized.
  - Subtitle `.lm-sub` is empty (and `:empty` hidden) for single-filter live views; shows `demoSub` in demo.
  - Footer distinguishes recent retained ring counts (`shown of matching in last N`) from the 30-day KPI
    total; in demo it states local pool size and that live API was not queried.

## 5. Accessibility and controls

- Prefer native `<button type="button">` for interactive cards (`.kpi`, `.hero-stat`, `.trap-chip`) and
  row action buttons (`.row-open` on landing, `.lm-row-btn` inside modal).
- Table rows (`<tr>`) **never** get `role="button"` or `tabindex` (breaks table semantics and floods Tab
  order). Mouse users can click anywhere on a `.is-clickable` row; keyboard users tab to its single
  action `<button>` (`.td-act` cell, 9th column on landing captures table — empty state `colSpan = 9`).
- Funnel rows and UA rows are pointer-clickable shortcuts (`cursor: pointer`) and stay out of Tab order.
- Focus ring is always `2px solid var(--sage)` (`:focus-visible`), plus `tr.is-clickable:focus-within`
  inset box-shadow so card `overflow: hidden` never clips it. On modal `close`, focus returns to the
  triggering element (or its fresh DOM equivalent via selector, since the 15s poll re-renders rows).
- `security.html` keeps ES and EN in two `[data-lang-block]` sections (both with lists and equivalent
  structure) plus localized hero strings via `security.js`, sharing `pizca.lang` with the other pages.

## 6. Reports page specifics

- Summary metrics use `.metric-grid.metric-grid-4` with **8 cards** (4×2 on desktop, 2×4 below `960px`
  including mobile — never `auto-fit` 7+2 orphans). `Sondas perfil ARTEX` shows the probe count as main
  value and `% of total` as subtitle (consistent with Markdown reports). Tarpit minutes appear as the
  subtitle of `Eventos en maze`.
- Range buttons `24 h / 7 d / 30 d` set `aria-pressed`. Unlock button is labelled **"Acceso administrador"**
  / **"Admin access"** (never promises anonymous users a fuller report) with `aria-expanded` and does not
  expose `HONEYPOT_ADMIN_TOKEN` in the `<label>`.
- Empty tables/sections render a single compact `<p class="rp-empty">Sin registros en esta ventana.</p>`
  (never the bordered landing `.empty-note` class). Trap and UA tables sit side-by-side in `.rp-2col`
  with explicit `h3.rp-inc-title` subtitles.

## 7. Trapman maze (wildcard hosts)

- Vendored engine: `lib/trapman/` (upstream Trapman v1.0.5, Apache-2.0; provenance and the
  single modified file are listed in `lib/trapman/VENDOR.md`). No dashboard, no disk writes,
  no full capture, no adapt/firewall state (both stay off so every serverless instance computes
  the same maze).
- Adapter: `lib/honeypot/trapman.mjs` drives Trapman's `trap.js` `onRequest` with Node
  request/response shims; the maze is deterministic from a secret derived from
  `HONEYPOT_SECRET` (override with `TRAP_SECRET`). Defaults: domain `pizca.me`,
  company `Pizca Freight`, profile `freight`, token prefix `pzk`, epoch `2027-01-01`;
  overridable with `TRAP_*` env vars.
- Host routing shared by `middleware.js` and `scripts/dev-server.mjs` via `lib/honeypot/router.mjs`:
  - Real site host (`pizca.me`, `www.pizca.me`, localhost, preview domains): real files and all
    `REAL_API_PATHS` pass to `next()`; classic decoys (`env`, `git`, `docker`, `creds`, `login`,
    `canary`, `baseline`, `maze` paths) keep their current responses; `/services`, the Trapman
    portal assets (`/assets/site.css`, `/assets/app.js`) and every unclassified path go to the
    Trapman portal (`www` role).
  - Wildcard hosts (`*.pizca.me`, e.g. `api.pizca.me`, `metrics.pizca.me`, revealed
    `<role>-<env>-<nonce>.pizca.me`): everything is answered by Trapman. Vercel project must keep
    the `*.pizca.me` domain assigned; DNS is on Vercel nameservers for wildcard TLS.
- Telemetry: each Trapman request is stored via `recordMazeProbe` as a normal probe with
  `trapId: 'maze'`, `isMaze: true`, outcome `EN MAZE`, `trapman` + `role_<role>` reasons,
  masked IP/salted hash only (no raw IP, no body, no query values). Self-test header behavior is
  identical to classic decoys. Public feed, funnel, trap chip and drill-down include these events.
- CSP: Trapman pages use external assets only; no inline `<script>` or inline event handlers.

## 8. Privacy (do not weaken)

- Public feed and drill-down expose only masked IPs (`a.b.c.x`), `HH:MM` UTC times, simplified UA, country,
  `displayPath`-masked paths, sanitized scores/outcomes/reasons and opaque salted IDs (`eid`, `src`).
  Never expose ASN, request bodies, raw query strings or `detail` in public JSON or UI.
- Retention copy: operational ring holds up to **2.000** events (for CTI reports); daily IP hashes expire
  after 35 days; `/api/hp-logs` NDJSON export returns the latest 200 events. Keep static HTML text equal
  to `I18N.privacyNote` to avoid a flash of stale numbers.
