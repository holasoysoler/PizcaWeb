#!/usr/bin/env node
/* ============================================================================
   pizca.sec — tools/rtl-relay/server.js
   A tiny bridge between a web page and an RTL-SDR dongle. A browser cannot
   talk to the dongle or to `rtl_tcp` (raw TCP) directly, so this process:

      page  <-- WebSocket (ws://127.0.0.1:1234) -->  this server
                                                      |
                                                      +--> rtl_tcp (127.0.0.1:1235) --> dongle

   It forwards binary WebSocket frames to rtl_tcp as rtl_tcp protocol commands,
   and streams the IQ bytes back to the page as binary frames. The page does the
   FFT/waterfall rendering.

   Requirements:
     - `rtl_tcp` on PATH (part of rtl-sdr; install `rtl-sdr`).
     - Node.js >= 18 (no npm dependencies).

   Usage:
     node server.js [--port 1234] [--rtl-port 1235] [--sample-rate 2048000]

   Only one client at a time. Stop with Ctrl+C.
   ========================================================================== */
"use strict";

const net = require("net");
const http = require("http");
const crypto = require("crypto");
const { spawn } = require("child_process");

const args = process.argv.slice(2);
function arg(name, dflt) {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] ? args[i + 1] : dflt;
}
const WS_PORT = parseInt(arg("--port", "1234"), 10);
const RTL_PORT = parseInt(arg("--rtl-port", "1235"), 10);
const SAMPLE_RATE = parseInt(arg("--sample-rate", "2048000"), 10);

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

let rtl = null;        // rtl_tcp child process
let rtlSock = null;    // our socket to rtl_tcp
let wsSock = null;     // the single web client

/* ---- WebSocket helpers -------------------------------------------------- */

function wsFrame(payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x82; // FIN + binary
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x82;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x82;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendWs(data) {
  if (wsSock && !wsSock.destroyed) wsSock.write(wsFrame(data));
}

/* ---- rtl_tcp lifecycle -------------------------------------------------- */

function startRtl() {
  const child = spawn("rtl_tcp", [
    "-a", "127.0.0.1",
    "-p", String(RTL_PORT),
    "-s", String(SAMPLE_RATE)
  ], { stdio: ["ignore", "inherit", "inherit"] });

  child.on("error", () => {
    console.error("[relay] could not start rtl_tcp — is it installed?");
    sendWs(Buffer.from("relay: rtl_tcp not found\n"));
  });
  child.on("exit", () => {
    console.error("[relay] rtl_tcp exited");
    rtl = null;
    rtlSock = null;
  });
  rtl = child;
}

function connectRtl() {
  if (rtlSock) return;
  const sock = net.connect(RTL_PORT, "127.0.0.1", () => {
    console.log("[relay] connected to rtl_tcp");
  });
  sock.on("data", (chunk) => sendWs(chunk));
  sock.on("close", () => { rtlSock = null; });
  sock.on("error", (e) => {
    console.error("[relay] rtl_tcp socket error:", e.message);
    sendWs(Buffer.from("relay: no dongle? check rtl_tcp\n"));
  });
  rtlSock = sock;
}

function closeRtl() {
  if (rtlSock) { rtlSock.destroy(); rtlSock = null; }
  if (rtl) { rtl.kill(); rtl = null; }
}

/* ---- WebSocket client parsing ------------------------------------------ */

// Reads masked client frames (no fragmentation support — the page sends tiny
// control frames) and forwards their payload to rtl_tcp.
function parseClientFrames(buf) {
  while (buf.length >= 2) {
    const b0 = buf[0];
    const opcode = b0 & 0x0f;
    const masked = (buf[1] & 0x80) !== 0;
    let len = buf[1] & 0x7f;
    let off = 2;
    if (len === 126) {
      if (buf.length < 4) return buf;
      len = buf.readUInt16BE(2); off = 4;
    } else if (len === 127) {
      if (buf.length < 10) return buf;
      len = Number(buf.readBigUInt64BE(2)); off = 10;
    }
    let maskKey = null;
    if (masked) {
      if (buf.length < off + 4) return buf;
      maskKey = buf.slice(off, off + 4); off += 4;
    }
    if (buf.length < off + len) return buf;

    const payload = buf.slice(off, off + len);
    if (maskKey) {
      for (let i = 0; i < payload.length; i += 1) payload[i] ^= maskKey[i & 3];
    }

    if (opcode === 0x8) { // close
      closeRtl();
      try { wsSock.end(); } catch (e) {}
      wsSock = null;
      return Buffer.alloc(0);
    }
    if (opcode === 0x9) { // ping -> pong
      if (wsSock && !wsSock.destroyed) {
        const pong = Buffer.alloc(2);
        pong[0] = 0x8a; pong[1] = 0;
        wsSock.write(Buffer.concat([pong, payload]));
      }
    }
    if (opcode === 0x2 && rtlSock) { // binary -> forward to rtl_tcp
      rtlSock.write(payload);
    }

    buf = buf.slice(off + len);
  }
  return buf;
}

/* ---- HTTP + upgrade ----------------------------------------------------- */

const server = http.createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("pizca.sec rtl-relay — connect with a WebSocket client.\n");
    return;
  }
  res.writeHead(404);
  res.end();
});

server.on("upgrade", (req, socket) => {
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }

  if (wsSock) {
    // one client at a time
    socket.write("HTTP/1.1 503 Service Unavailable\r\n\r\n");
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash("sha1")
    .update(key + WS_GUID)
    .digest("base64");

  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
    "Upgrade: websocket\r\n" +
    "Connection: Upgrade\r\n" +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  wsSock = socket;
  console.log("[relay] client connected");

  startRtl();
  connectRtl();

  let pending = Buffer.alloc(0);
  socket.on("data", (chunk) => {
    pending = Buffer.concat([pending, chunk]);
    pending = parseClientFrames(pending);
  });
  socket.on("close", () => {
    console.log("[relay] client disconnected");
    closeRtl();
    wsSock = null;
  });
  socket.on("error", () => {});
});

server.listen(WS_PORT, "127.0.0.1", () => {
  console.log(`[relay] WebSocket on ws://127.0.0.1:${WS_PORT}`);
  console.log(`[relay] will bridge to rtl_tcp on 127.0.0.1:${RTL_PORT} @ ${SAMPLE_RATE} sps`);
  console.log("[relay] open https://www.pizca.me and press CONNECT RTL-SDR");
});
