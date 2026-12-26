# rtl-relay

Bridge the page's SDR analyzer to a real RTL-SDR dongle.

A browser can't open the dongle or speak `rtl_tcp` directly, so this small Node
process sits in between: it accepts a WebSocket from the page and pipes it to a
local `rtl_tcp`, streaming IQ back. The page does the FFT and waterfall.

## Requirements

- `rtl_tcp` on PATH (`rtl-sdr` package: `sudo pacman -S rtl-sdr` / `apt install rtl-sdr`).
- Node.js ≥ 18. No npm install, no dependencies.

## Run

```bash
node tools/rtl-relay/server.js
```

Then open https://www.pizca.me and press **CONNECT RTL-SDR**. The analyzer
status flips to `rtl-sdr` and the strip shows live spectrum instead of the demo
synthesizer. **DISCONNECT** drops back to demo.

If you need a different sample rate:

```bash
node tools/rtl-relay/server.js --sample-rate 2400000
```

## Protocol notes

- The page connects to `ws://127.0.0.1:1234` (only on the local machine — the
  relay listens on `127.0.0.1` and accepts one client at a time).
- Binary frames from the page are `rtl_tcp` commands (set frequency, sample
  rate, gain mode, gain), forwarded verbatim. IQ bytes come back as binary
  frames and are FFT'd in the browser (2048-point, Hann window).

## Status

The live path is provided as-is and has not been tested against a physical
dongle from this machine. If `rtl_tcp` isn't installed or no dongle is present,
the relay reports it and the page stays on the demo synthesizer.
