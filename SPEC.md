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
| Landing / ledger | `index.html` | `ledger.js`, `ledger-drilldown.js`, `pixel-bear.js` | `ledger.css`, `pixel-bear.css` |
| CTI reports | `reports.html` | `reports.js` | `ledger.css`, `reports.css` |
| Security policy | `security.html` | `security.js` | `ledger.css`, `security.css` |

CSP (`vercel.json`) enforces `script-src 'self'`: **never add inline `<script>` blocks** and never
rely on inline event handlers. External assets use `?v=` cache busting; bump versions when editing CSS/JS.

## 3. Layout and tokens

- Tokens in `ledger.css` `:root`: `--bg #131518`, `--raise #181b1f`, `--raise-2 #1d2126`,
  `--rule #272b30`, `--rule-strong #363c43`, `--ink #e9e7e2`, `--soft #b9bfc6`, `--muted #8b9198`,
  `--sage #a9c4b8`, `--amber #e0a458`, `--coral #e8705f`. Fonts: JetBrains Mono (labels, numbers, code,
  meta) + system sans (prose). Wrap `--wrap: 1320px` with `28px` gutters (`16px` at `≤720px`).
- Topbar: `60px` sticky on desktop, static and wrapped on `≤720px`. Nav links: Telemetría, Capturas
  (`#captures`), Señuelos (`#traps`), Informes (`/reports.html`). Email is not in topnav on mobile; it
  lives in the hero CTA and footer. Touch targets: nav links `≥40px` high on mobile, `EN` button `≥38px`.
- Hero (`#telemetry`): left text block (kicker, h1, sub, contact CTA `.hero-ctas`, sync line), pixel
  bear (`#heroBear`) and bee trail on wide screens, compact hero stats (3 native `<button class="hero-stat">`).
  Below `1120px` `.hero` becomes a 2-col grid: text spans row 1, bordered hero-stats sit in row 2 col 1
  next to a compact bear (row 2 col 2, `136px`, `106px` at `≤420px`) — no empty bear band. Bee trail is
  hidden at `≤1120px`.
- Trap strip: `.trap-strip` CSS grid (`7` cols desktop, `4` at `≤1120px`, `2` at `≤720px`) using
  `gap: 1px` hairlines on `--rule` background (no `nth-child` border hacks). Last odd chip spans full
  width (`grid-column: 1 / -1`) without extra right border. Chips are native `<button class="trap-chip">`
  showing label, count and a small sage dot (no repeated `ON` text).

## 4. Telemetry, heatmap and drill-down

- **Heatmap palette is intentionally golden** (`hs-0` `#211c16` → `hs-5 #f5c53b` honey/amber ramp).
  Keep it: it echoes the pixel bear and honey motif. Color cells are not tabbable and not focus targets;
  access is provided by:
  - Hover/tap custom tooltip `#heatTip` showing raw probe count + relative % (`heatCounts` from feed
    is the raw matrix; `heatmap` is normalized `0–100` of peak). Never print the normalized number alone.
  - A `<details>` table (`#heatDataTable`) with exact counts per day × hour and dynamic peak summary in
    `#heatmap` `aria-label`. Sub-caption explains the relative scale.
- **Halftone world map** (`dot-map.js`, `.world-map-section` with `#worldDotMap` inside `#analyticsBlock`):
  **unboxed** section — no card border and no stage background (`overflow: hidden` only clips zoom/pan
  overflow while `geoBox` keeps 1× dots well inside the stage box) so warm off-white
  dot continents float directly on `--bg` (lat `80°N..-56°S` with inner geoBox margins so northern coasts
  never clip). Height `3.05:1` desktop,   `2.55:1` tablet, `1.85:1` mobile. Zoom (1×–6×) via wheel (`preventDefault`), double-click, `mapZoomIn/Out/Reset`
  buttons, two-finger pinch and pan drag when zoomed, plus keyboard on `tabindex="0"` canvas (`+`, `-`, arrows,
  `0`/`Esc` reset); zoom preserves across feed polls, base canvas re-rasterizes at `dpr * zoom` for crisp dots,
  markers scale sub-linearly and hit-testing/tooltips apply inverse view transform. Hint `.map-hint` below stage.
  Land bitmap + centroids baked offline from Natural Earth (public
  domain) into `dot-map.js` — **no runtime external fetches** (CSP `connect-src 'self'`). Live markers
  come only from `feed.countryStats` (aggregated from retained `agg.events`, `{cc, count, canaries}`):
  sage core, soft halo, coral ring if `canaries > 0`, subtle expanding pulse only when markers exist
  (`prefers-reduced-motion` disables pulses; rAF pauses offscreen or when tab hidden). Clicking a marker
  or a `.map-cc-btn` chip calls `PizcaDrill.openList({ cc }, 'events')`; chips and a `<details>` country
  table provide keyboard/screen-reader parity. Never draw markers when `countryStats` is empty.
- **Main chart** (`#mainChart`): sage = ARTEX (bottom segment), grey `#6b7480` = other probes (top
  segment; swatch `.sw-grey` matches bar fill), coral dot = canaries. Supports hover, click/tap to pin a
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

## 7. Privacy (do not weaken)

- Public feed and drill-down expose only masked IPs (`a.b.c.x`), `HH:MM` UTC times, simplified UA, country,
  `displayPath`-masked paths, sanitized scores/outcomes/reasons and opaque salted IDs (`eid`, `src`).
  Never expose ASN, request bodies, raw query strings or `detail` in public JSON or UI.
- Retention copy: operational ring holds up to **2.000** events (for CTI reports); daily IP hashes expire
  after 35 days; `/api/hp-logs` NDJSON export returns the latest 200 events. Keep static HTML text equal
  to `I18N.privacyNote` to avoid a flash of stale numbers.
