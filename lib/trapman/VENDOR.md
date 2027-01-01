# Vendored Trapman

Upstream: https://github.com/colombo-77/Trapman (Apache-2.0, see `LICENSE` and `NOTICE`).
Commit: `9cbfd14669e8c99300960dd85d0c0cf5cfdc29de` (v1.0.5).
Files copied from upstream `src/`: all engine modules needed to compute the maze
(`config`, `seed`, `world`, `services`, `puzzles`, `dossiers`, `flaws`, `estate`,
`company`, `tokens`, `variety`, `profiles`, `themes`, `languages`, `letters`,
`letters.tr`, `mailbag`, `repos`, `bulletin`, `traces`, `learn`, `capture`, `cookie`,
`adapt`, `firewall`, `trap`). Dashboard, token/login and CLI entrypoints are not vendored.

Modified files (as required by Apache-2.0 section 4(b)):

- `trap.js`: exposes `server.onRequest` so the serverless adapter in
  `lib/honeypot/trapman.mjs` can execute a single request without opening sockets.
