# Vendored Trapman

Upstream: https://github.com/colombo-77/Trapman (Apache-2.0, see `LICENSE` and `NOTICE`).
Commit: `9cbfd14669e8c99300960dd85d0c0cf5cfdc29de` (v1.0.5).
Files copied from upstream `src/`: all engine modules needed to compute the maze
(`config`, `seed`, `world`, `services`, `puzzles`, `dossiers`, `flaws`, `estate`,
`company`, `tokens`, `variety`, `profiles`, `themes`, `languages`, `letters`,
`letters.tr`, `mailbag`, `repos`, `bulletin`, `traces`, `learn`, `capture`, `cookie`,
`adapt`, `firewall`, `trap`) plus `telemetry.js` and `diagnosis.js` for the integrated
admin dashboard replay. Upstream `dashboard.js`, token/login and CLI entrypoints are not vendored.

Adapted into PizcaWeb assets (Apache-2.0, changed for the web integration):

- `assets/js/trapman.js` (from `src/dashboard.client.js`): admin token gate, single
  `/api/trapman-dashboard` endpoint, 5 s polling, sign-out via sessionStorage.
- `assets/js/trapman-map.js` (from `src/map.client.js`): unchanged logic, header note added.
- `assets/css/trapman.css`: themed copy of the dashboard styles (Pizca palette, mono/serif).
- `dashboard.html`: Pizca shell + upstream dashboard markup + Spanish token gate.

Modified files (as required by Apache-2.0 section 4(b)):

- `trap.js`: exposes `server.onRequest` so the serverless adapter in
  `lib/honeypot/trapman.mjs` can execute a single request without opening sockets.
