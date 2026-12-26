# pizca.sec — design contract

One static page for an OSINT / SIGINT / CTI analyst. A quiet ledger, not a dashboard and not a
terminal. Read this before changing layout, copy or tokens; `index.html` is the reference
implementation.

## 1. Principles

1. **Evidence over theatre.** No fake telemetry, live counters, risk scores or invented scans. Status
   words describe the project's real state; every row is something that exists.
2. **Type carries the interface.** Hairline rules, spacing and a typographic scale do the work. No
   cards, shadows, gradients, glows or icon sets.
3. **One accent.** `--accent` marks active statuses, focus and link underlines. Nothing else.
4. **Mono is a truth signal.** JetBrains Mono is reserved for numbers, years, tags, micro-labels and
   machine values. Prose stays in the sans stack.
5. **Every control does something.** Two interactions exist: language switch, row expansion.

## 2. Layout

```
┌ topbar: brand · email · language ─────────────────────┐
│ hero: kicker · name + tail · statement · meta dl       │
│ selected work: six ledger rows, expandable in place   │
│ disciplines: three columns, numbered 01–03            │
│ method: label + one sentence                          │
│ footer: availability · GitHub · LinkedIn · email      │
└───────────────────────────────────────────────────────┘
```

Max width `1010px` + gutters. Sections stack; nothing is sticky, nothing scroll-jacks.
`<820px`: rows lose the status column (status moves under the summary), disciplines and method
collapse to one column. No horizontal scroll at 320px.

## 3. Tokens

Defined in `assets/css/site.css` under `:root`. Changing them is the only supported way to re-theme.

| Token | Value | Role |
|---|---|---|
| `--bg` | `#131518` | page background |
| `--bg-raise` | `#181b1f` | row hover |
| `--ink` | `#e9e7e2` | primary text (14.8:1) |
| `--ink-soft` | `#b9bfc6` | statements, note body (9.9:1) |
| `--muted` | `#8b9198` | summaries and labels (5.7:1) |
| `--faint` | `#838b93` | micro-labels and years (5.3:1) |
| `--rule` | `#272b30` | hairlines |
| `--rule-strong` | `#3a4047` | link underlines |
| `--accent` | `#a9c4b8` | active status, focus, link hover (9.8:1) |
| `--ok` | `#7cc48c` | running/ongoing status (green) |
| `--warn` | `#d9a95c` | building status (amber) |
| `--info` | `#7fb4c8` | live status (cyan) |

All text tokens clear WCAG AA at their size. Never encode status by colour alone: the status word is
always present and readable without it.

## 4. Components

### Ledger row (`button.work-row`)

- Grid: `34px 1fr 88px 18px` — index, content, status, caret.
- Content: title + years (mono), one-line summary, mono tag line.
- The whole row is the button. `aria-expanded` reflects state; `aria-controls` points at the note;
  the caret rotates 45° when open.
- Hover raises the row to `--bg-raise`; focus uses the global `:focus-visible` ring.
- Exactly one note may be open. Opening another closes the previous.

### Note (`div.work-note`)

Hidden with the `hidden` attribute until expanded. Contains one paragraph (`note`) and a definition
list (`facts`) laid out in auto-fit columns of ≥190px, each pair wrapped in a `<div>` so labels and
values never drift apart. Indented to align with the row title (`padding-left: 52px`).

### Disciplines and method

Three `<div class="d">` columns: title, mono index, one sentence. Method is a `<dl>` with a mono
label column and a single sentence. No icons, no percentages, no skill bars.

### SDR analyzer

A header strip (`assets/js/sdr.js`): spectrum trace over a scrolling waterfall,
frequency axis, and tune/mode/gain controls. Default state is a deterministic
demo synthesizer, always labelled `demo`. A local-only `tools/rtl-relay/`
bridge exposes a real RTL-SDR via `rtl_tcp` over WebSocket; the page FFTs the
IQ (2048-point, Hann). Colormap and band-label motif follow
rafal-dot/opensdr-app; UI text uses the Segoe UI stack. Disabled/static under
`prefers-reduced-motion`; hidden in print and with JS off.

## 5. Content schema (`window.SITE[lang]`)

`assets/js/site.js` exports `en` and `es` with identical shape:

- `title`, `description` — document title / meta description.
- `kicker`, `name`, `nameTail`, `statement` — hero.
- `meta[]` — `{ k, v }` pairs (`Based` is just `Spain`).
- `projects[]` — `{ id, title, years, status, tone, summary, tags, note, facts[] }`; `id` is the hash.
- `disciplines[]` — `{ n, title, body }`.
- `methodLabel`, `method`, `footerLeft`, `footerLinks[]`.
- `langButton`, `langButtonLabel`.

`page.js` is the only renderer. Do not duplicate copy into HTML beyond the static English first paint
and the `<noscript>` block, which must stay consistent with the hero and the six one-liners.

## 6. Accessibility and states

- Skip link to `#work`; one `<h1>`; sections labelled by their headings.
- Controls are native `<button>` elements. `Escape` closes an open row and returns focus to it.
- Live region not needed: expansion is a direct response to a control.
- Language switch updates `<html lang>` and the document title.
- No-JS (`html.no-js`): JS-only regions hidden, `<noscript>` ledger shown with both languages.
- Print: white background, controls hidden, every note expanded, link URLs not printed.
- `prefers-reduced-motion`: no transitions.

## 7. What not to add

- A graph canvas, minimap, timeline, inspector pane or KPI strip.
- Mocks of tools (scan output, terminal, map) — the site is not a demo. The one
  exception is the labelled SDR analyzer, an opt-in demo/live instrument.
- Cards, pills, badges, avatar blocks, gradients, glass, glow or dark-mode neon.
- Skill percentages, fake dates, "last seen" counters, or a "live" indicator.
- A blog framework, analytics, or third-party fonts.
