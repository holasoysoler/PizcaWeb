# pizca.sec — a ledger, not a terminal

A single-page, dependency-free site for **Pablo Soler** — **OSINT, SIGINT and cyber threat
intelligence**: open-source investigation, radio and satellite signal collection, and threat
reporting. Dark graphite, one accent, hairline rules, and a work list that expands in place.

**Repository:** https://github.com/holasoysoler/PizcaWeb
**Live:** https://www.pizca.me/ — Vercel project `pizca` (Framework: Other).

Design decisions come from how real intelligence tooling reads: 1px rules instead of shadows, mono
reserved for machine values, one interaction accent, no fake telemetry. The site claims only what the
records support — every row is a project that exists, with its bands, tools and status.

---

## What is in here

~~~
PizcaWeb/
├── index.html                  # shell, meta, JSON-LD, static English first paint, no-JS fallback
├── assets/
│   ├── css/site.css            # tokens, layout, accordion, analyzer, responsive, print, reduced motion
│   ├── js/site.js              # ← EDIT THIS for copy: both languages, one schema
│   ├── js/page.js              # renders the ledger, language switch, row expansion
│   ├── js/effects.js           # coordinates, name glitch, ping, raw-IQ reveal
│   ├── js/sdr.js               # SDR analyzer (spectrum + waterfall + controls)
│   ├── fonts/                  # self-hosted JetBrains Mono (latin + latin-ext)
│   └── img/                    # favicon.svg, PNG icons, og.png (1200×630)
├── tools/rtl-relay/            # local bridge: page -> rtl_tcp -> RTL-SDR dongle
├── site.webmanifest
├── sitemap.xml
├── robots.txt
├── vercel.json                 # static deploy + cache/security headers
├── .well-known/security.txt    # security contact (update Expires)
├── .vercelignore               # keeps docs out of deployments
└── SPEC.md                     # design contract (internal)
~~~

## Design language

| Token | Value | Use |
|---|---|---|
| `--bg` | `#131518` | page |
| `--bg-raise` | `#181b1f` | row hover |
| `--ink` | `#e9e7e2` | body text |
| `--ink-soft` | `#b9bfc6` | statements, notes |
| `--muted` | `#8b9198` | summaries, labels (5.7:1 on bg) |
| `--faint` | `#838b93` | micro-labels, years (5.3:1 on bg) |
| `--rule` | `#272b30` | hairlines |
| `--accent` | `#a9c4b8` | status + focus only |

- Type: Inter for prose (via the system stack fallback), JetBrains Mono for numbers, years, tags and
  micro-labels. Mono is a truth signal, not decoration.
- No shadows, no gradients, no glows, no cards. Radii stay at 0–2px.
- Accent appears on `ongoing/running/live` statuses, the focus ring, and link underlines. Nowhere else.
- Only two interactions exist: switch language, expand a project row. Every control does something.

## Editing the copy

Both languages live in **assets/js/site.js** under `en` and `es`. Same shape; edit both. Then:

~~~bash
node --check assets/js/site.js
node --check assets/js/page.js
~~~

Fields:

- `title`, `description` — document title and meta description per language.
- `kicker`, `name`, `nameTail`, `statement`, `meta[]` — hero.
- `projects[]` — `id` (hash target), `title`, `years`, `status`, `tone` (`"on"` = accent), `summary`,
  `tags`, `note` (one paragraph shown on expand), `facts[]` (label/value grid).
- `disciplines[]`, `methodLabel`, `method`, `footerLeft`, `footerLinks[]`.
- `langButton` / `langButtonLabel` — the toggle's text and aria-label.

`index.html` carries a static English first paint and a `<noscript>` fallback. Keep them in sync with
the hero and the six project one-liners when you change the copy, so search engines and no-JS readers
see the same site.

### Identity

- Email, GitHub and LinkedIn appear in `site.js`, `index.html` (topbar/JSON-LD/footer) and
  `noscript`. Keep them consistent. There is no phone number anywhere; do not add one.
- `Based` is deliberately just **Spain**. Do not reintroduce the town in the chrome.

## Behaviour

- `?lang=en` / `?lang=es` forces a language; the choice persists in `localStorage` (`pizca.lang`).
- A row expands in place (`aria-expanded` + `aria-controls`), sets `#project-id` in the URL, and
  closes on `Escape` (focus returns to the row). Opening a second row closes the first.
- Deep links: `/#cti-lab` opens and expands that project on load.
- `prefers-reduced-motion` disables the caret rotation; print expands every note and drops controls.
- No-JS: `html.no-js` hides the JS-only regions and shows the `<noscript>` ledger instead.

## Local preview

~~~bash
python3 -m http.server 4173
# http://127.0.0.1:4173/
# http://127.0.0.1:4173/?lang=es
# http://127.0.0.1:4173/#sigint-lab
~~~

## Checks before shipping

~~~bash
node --check assets/js/site.js && node --check assets/js/page.js
python3 - <<'EOF'
import re, pathlib
for f in ["index.html", "assets/js/site.js"]:
    print(f, len(pathlib.Path(f).read_text()))
EOF
~~~

Then in a browser at 360px, 768px and 1440px: the six rows expand and collapse, `#cti-lab` deep-links,
ES/EN swaps every string (including title and meta), Escape closes an open row, and there is no
horizontal scroll. Test once with JavaScript disabled.

## SDR analyzer

The header strip is a small SDR receiver view (spectrum trace + scrolling
waterfall, frequency axis, tune / mode / gain controls). By default it runs a
deterministic **demo synthesizer** (labelled `demo`) with a few believable
signals across the band. It is not live telemetry.

To drive it with a real dongle, run the local bridge once:

~~~bash
node tools/rtl-relay/server.js     # needs rtl_tcp from the rtl-sdr package
~~~

then press **CONNECT RTL-SDR** on the page. The bridge proxies `rtl_tcp`
commands over a local WebSocket; the page FFTs the IQ and draws the real
spectrum. See `tools/rtl-relay/README.md`. This path is opt-in, local-only and
has not been tested against hardware from this machine.

### Look & feel

- The analyzer uses the **Segoe UI** stack (SDR#'s UI font) with system
  fallbacks; the rest of the page keeps Inter + JetBrains Mono.
- The waterfall colormap is the open-source SDR palette (`#020617 → #082F49 →
  #0E7490 → #2DD4BF → #FACC15 → #FFF7ED`) and the yellow band label
  (`IQ 402.000 MHz / 2048 kHz`), both taken from
  [rafal-dot/opensdr-app](https://github.com/rafal-dot/opensdr-app).
- Retuning (click the strip or edit TUNE) stamps a new band label into the
  waterfall, which scrolls away like a real capture.

## Deploy to Vercel

The project is **static** (Framework: Other, Node 24.x), aliased to `pizca.me` and `www.pizca.me`.

~~~bash
cd PizcaWeb
npx vercel deploy --prod --yes
~~~

- `vercel.json` revalidates CSS/JS, keeps fonts/images immutable, and sets basic security headers.
- `index.html` is uncached (`max-age=0, must-revalidate`). Asset links use `?v=` as an extra cache
  buster — bump it when you change CSS, JS or `og.png`.
- `.vercelignore` keeps `README.md` and `SPEC.md` out of the deployment.
- Deploying from the CLI does not involve Git; the GitHub repo is history, not the deploy source.

## Regenerating og.png

1200×630, same tokens as the page: graphite background, name and role, six work rows. Any headless
browser will do; keep the text identical to the site's hero and first three project statuses.

## Checklist

- [ ] Name, GitHub, LinkedIn, email and languages are current.
- [ ] Project statuses (`ongoing / running / building / live`) reflect reality; keep self-directed framing.
- [ ] The telephone number stays removed (content, JSON-LD, noscript).
- [ ] Update the Expires date in `.well-known/security.txt` (currently 2027-12-31).
- [ ] Regenerate `og.png` if the name, tail or project list changes.
- [ ] Update `sitemap.xml` `<lastmod>` if you care about crawlers.
