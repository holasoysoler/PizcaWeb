/* ============================================================================
   pizca.sec — assets/js/sdr.js
   A small SDR analyzer in the page header: spectrum + waterfall with a real
   thermal colormap, tune/gain/mode controls, and an optional live path to an
   RTL-SDR dongle over a local relay (rtl_tcp -> WebSocket). Runs a believable
   demo synthesizer when no dongle is connected.

   Font follows SDR# (Airspy): "Segoe UI" with system fallbacks.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var reduced = false;
  try {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) { /* ignore */ }

  var canvas = doc.getElementById("sdrCanvas");
  var freqEl = doc.getElementById("sdrFreq");
  var tuneEl = doc.getElementById("sdrTune");
  var modeEl = doc.getElementById("sdrMode");
  var gainEl = doc.getElementById("sdrGain");
  var statusEl = doc.getElementById("sdrStatus");
  var statusText = doc.getElementById("sdrStatusText");
  var connectBtn = doc.getElementById("sdrConnect");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var W = 0;
  var SPEC_H = 26, WF_H = 44, AXIS_H = 10, H = SPEC_H + WF_H + AXIS_H;

  var center = 402.0;     // MHz
  var span = 2.0;         // MHz across the strip
  var gain = 20;          // dB (demo) / mapped to dongle gain
  var mode = "NFM";
  var live = false;       // streaming from dongle?
  var t = 0;
  var pendingLabel = true;
  var SAMPLE_RATE_KHZ = 2048;

  /* -------------------------------------------------------------- colormap */
  var CMAP = [
    [0.00, [2, 6, 23]],       // #020617
    [0.18, [8, 47, 73]],      // #082F49
    [0.42, [14, 116, 144]],   // #0E7490
    [0.66, [45, 212, 191]],   // #2DD4BF
    [0.84, [250, 204, 21]],   // #FACC15
    [1.00, [255, 247, 237]]   // #FFF7ED
  ];
  function colormap(v) {
    v = Math.max(0, Math.min(1, v));
    for (var i = 1; i < CMAP.length; i += 1) {
      if (v <= CMAP[i][0]) {
        var a = CMAP[i - 1], b = CMAP[i];
        var f = (v - a[0]) / (b[0] - a[0]);
        return [
          Math.round(a[1][0] + (b[1][0] - a[1][0]) * f),
          Math.round(a[1][1] + (b[1][1] - a[1][1]) * f),
          Math.round(a[1][2] + (b[1][2] - a[1][2]) * f)
        ];
      }
    }
    return CMAP[CMAP.length - 1][1];
  }

  /* ---------------------------------------------------------- demo signal */
  var SIGNALS = [
    { f: 401.550, bw: 0.14, h: 46, kind: "wfm" },
    { f: 402.000, bw: 0.0015, h: 30, kind: "cw" },
    { f: 402.245, bw: 0.001, h: 26, kind: "cw" },
    { f: 402.620, bw: 0.028, h: 40, kind: "dig" },
    { f: 401.780, bw: 0.0008, h: 18, kind: "cw" }
  ];

  function demoPowerDb(f, t) {
    var db = -118
      + 4.2 * Math.sin(f * 0.9 + 1.7)
      + 1.1 * Math.sin(f * 3.3 + t * 0.5)
      + 0.8 * Math.sin(t * 2.1) * Math.sin(f * 0.4 + 0.3);
    for (var i = 0; i < SIGNALS.length; i += 1) {
      var s = SIGNALS[i];
      var d = (f - s.f) / s.bw;
      var shape;
      if (s.kind === "dig") {
        var ad = Math.abs(d);
        shape = ad < 0.5 ? 1 : Math.max(0, 1 - (ad - 0.5) * 6);
      } else {
        shape = Math.exp(-d * d);
      }
      db += s.h * shape * (1 + 0.04 * Math.sin(t * 1.7 + i));
    }
    return db + gain;
  }

  function norm(db) {
    return Math.max(0, Math.min(1, (db + 120) / 90));
  }

  /* ----------------------------------------------------- live (FFT) input */
  var liveSpectrum = null;
  var iqBuf = new Uint8Array(0);

  function fft(re, im) {
    var n = re.length;
    var j, m, mmax, step;
    for (var i = 1, j2 = 0; i < n; i += 1) {
      var bit = n >> 1;
      for (; j2 & bit; bit >>= 1) j2 ^= bit;
      j2 ^= bit;
      if (i < j2) {
        var tr = re[i], ti = im[i];
        re[i] = re[j2]; im[i] = im[j2];
        re[j2] = tr; im[j2] = ti;
      }
    }
    for (m = 2; m <= n; m <<= 1) {
      var ang = -2 * Math.PI / m;
      var wr = Math.cos(ang), wi = Math.sin(ang);
      for (j = 0; j < n; j += m) {
        var cr = 1, ci = 0;
        for (var k = 0; k < (m >> 1); k += 1) {
          var a = j + k, b = j + k + (m >> 1);
          var xr = re[b] * cr - im[b] * ci;
          var xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
          var ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
  }

  function processIQ(bytes) {
    var N = 2048;
    var combined = new Uint8Array(iqBuf.length + bytes.length);
    combined.set(iqBuf, 0);
    combined.set(new Uint8Array(bytes), iqBuf.length);
    iqBuf = combined;

    while (iqBuf.length >= N * 2) {
      var re = new Float64Array(N), im = new Float64Array(N);
      var max = 1;
      for (var i = 0; i < N; i += 1) {
        var I = iqBuf[i * 2] - 127.5;
        var Q = iqBuf[i * 2 + 1] - 127.5;
        var w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); // Hann
        re[i] = I * w; im[i] = Q * w;
        var m = Math.abs(I); if (m > max) max = m;
      }
      iqBuf = iqBuf.slice(N * 2);
      fft(re, im);
      var half = N >> 1;
      var mag = new Float64Array(half);
      var peak = 0;
      for (var k = 0; k < half; k += 1) {
        var p = re[k] * re[k] + im[k] * im[k];
        mag[k] = 10 * Math.log10(p + 1e-9);
        if (mag[k] > peak) peak = mag[k];
      }
      var spectrum = new Float64Array(W);
      for (var x = 0; x < W; x += 1) {
        var k = Math.round((x / W) * (half - 1));
        spectrum[x] = norm(mag[k] - peak + 70); // 70 dB dynamic range
      }
      liveSpectrum = spectrum;
    }
  }

  function onMessage(ev) {
    if (ev.data instanceof ArrayBuffer) processIQ(ev.data);
  }

  /* ------------------------------------------------------------ rendering */
  var peak = null;

  function resize() {
    W = canvas.clientWidth || 600;
    canvas.width = W;
    canvas.height = H;
    peak = new Float64Array(W).fill(0);
    ctx.fillStyle = "#0a0c10";
    ctx.fillRect(0, 0, W, H);
  }

  function spectrumAt(x) {
    if (live && liveSpectrum && x < liveSpectrum.length) return liveSpectrum[x];
    var f = center - span / 2 + (span * x) / W;
    return norm(demoPowerDb(f, t));
  }

  function drawAxis() {
    var y = SPEC_H + WF_H + 3;
    ctx.strokeStyle = "rgba(131,139,147,0.35)";
    ctx.fillStyle = "#838b93";
    ctx.font = "9px 'Segoe UI', 'Selawik', Inter, sans-serif";
    ctx.textBaseline = "top";
    var step = 0.5;
    var lo = center - span / 2;
    var start = Math.ceil(lo / step) * step;
    for (var f = start; f <= center + span / 2; f += step) {
      var x = (f - lo) / span * W;
      ctx.beginPath();
      ctx.moveTo(x, y - 3);
      ctx.lineTo(x, y);
      ctx.stroke();
      var label = f.toFixed(1);
      ctx.fillText(label, x - ctx.measureText(label).width / 2, y + 1);
    }
    // center emphasis
    var cx = ((center - lo) / span) * W;
    ctx.strokeStyle = "rgba(250,204,21,0.6)";
    ctx.beginPath();
    ctx.moveTo(cx, y - 3);
    ctx.lineTo(cx, y);
    ctx.stroke();
  }

  function passbandWidthHz() {
    return mode === "WFM" ? 200000 : mode === "NFM" ? 12500 : mode === "AM" ? 10000 : 500;
  }

  function drawPassband() {
    var bwMhz = passbandWidthHz() / 1e6;
    var lo = center - span / 2;
    var x0 = (center - bwMhz / 2 - lo) / span * W;
    var x1 = (center + bwMhz / 2 - lo) / span * W;
    ctx.fillStyle = "rgba(250,204,21,0.10)";
    ctx.fillRect(x0, 0, x1 - x0, SPEC_H);
    ctx.strokeStyle = "rgba(250,204,21,0.7)";
    ctx.beginPath();
    var cx = (center - lo) / span * W;
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, SPEC_H);
    ctx.stroke();
  }

  function drawSpectrum() {
    ctx.fillStyle = "#0a0c10";
    ctx.fillRect(0, 0, W, SPEC_H);
    var pts = new Float64Array(W);
    for (var x = 0; x < W; x += 1) pts[x] = spectrumAt(x);

    // fill under trace
    ctx.beginPath();
    ctx.moveTo(0, SPEC_H);
    for (var i = 0; i < W; i += 1) {
      ctx.lineTo(i, SPEC_H - pts[i] * (SPEC_H - 2));
    }
    ctx.lineTo(W, SPEC_H);
    ctx.closePath();
    var grad = ctx.createLinearGradient(0, 0, 0, SPEC_H);
    grad.addColorStop(0, "rgba(45, 212, 191, 0.55)");
    grad.addColorStop(1, "rgba(45, 212, 191, 0.05)");
    ctx.fillStyle = grad;
    ctx.fill();

    // peak hold (faint)
    for (var j = 0; j < W; j += 1) {
      if (pts[j] > peak[j]) peak[j] = pts[j];
      else peak[j] *= 0.999;
    }
    ctx.strokeStyle = "rgba(255,247,237,0.28)";
    ctx.beginPath();
    for (var k = 0; k < W; k += 1) {
      var yp = SPEC_H - peak[k] * (SPEC_H - 2);
      if (k === 0) ctx.moveTo(k, yp); else ctx.lineTo(k, yp);
    }
    ctx.stroke();

    // trace
    ctx.strokeStyle = "#fff7ed";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var m = 0; m < W; m += 1) {
      var ym = SPEC_H - pts[m] * (SPEC_H - 2);
      if (m === 0) ctx.moveTo(m, ym); else ctx.lineTo(m, ym);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  var rowImg = null;

  function drawWaterfall() {
    // scroll existing waterfall down one pixel
    ctx.drawImage(canvas, 0, SPEC_H, W, WF_H - 1, 0, SPEC_H + 1, W, WF_H - 1);
    // new top row
    if (!rowImg || rowImg.width !== W) rowImg = ctx.createImageData(W, 1);
    var d = rowImg.data;
    for (var x = 0; x < W; x += 1) {
      var c = colormap(spectrumAt(x));
      d[x * 4] = c[0]; d[x * 4 + 1] = c[1]; d[x * 4 + 2] = c[2]; d[x * 4 + 3] = 255;
    }
    ctx.putImageData(rowImg, 0, SPEC_H);
  }

  function render(now) {
    t = now * 0.001;
    if (W !== canvas.clientWidth) resize();
    drawWaterfall();
    if (pendingLabel) { drawBandLabel(); pendingLabel = false; }
    drawSpectrum();
    drawPassband();
    drawAxis();
    requestAnimationFrame(render);
  }

  function drawBandLabel() {
    var y = SPEC_H + 1;
    var label = "IQ " + center.toFixed(3) + " MHz / " + SAMPLE_RATE_KHZ + " kHz";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    ctx.fillStyle = "rgba(2,6,23,0.82)";
    ctx.fillRect(0, y, W, 13);
    ctx.fillStyle = "#fff7ed";
    ctx.font = "10px 'Segoe UI', 'Selawik', Inter, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(label, 5, y + 3);
  }

  /* ------------------------------------------------------------- controls */
  function fmtMHz(mhz) { return mhz.toFixed(3) + " MHz"; }

  function setCenter(mhz) {
    center = Math.max(24, Math.min(1766, mhz));
    freqEl.textContent = fmtMHz(center);
    tuneEl.value = center.toFixed(3);
    pendingLabel = true;
    if (live && wsOpen) sendFreq(Math.round(center * 1e6));
  }

  tuneEl.addEventListener("change", function () {
    var v = parseFloat(tuneEl.value);
    if (isFinite(v)) setCenter(v);
  });
  modeEl.addEventListener("change", function () { mode = modeEl.value; });
  gainEl.addEventListener("input", function () {
    gain = parseInt(gainEl.value, 10) || 0;
    if (live && wsOpen) sendGain(gain);
  });
  connectBtn.addEventListener("click", function () { toggleConnect(); });

  canvas.addEventListener("click", function (e) {
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var lo = center - span / 2;
    setCenter(lo + (span * x) / W);
  });

  /* ---------------------------------------------------------------- morse */
  var MORSE = { "P": ".--.", "Z": "--..", "C": "-.-.", "A": ".-" };
  var morseBusy = false;
  freqEl.addEventListener("dblclick", function () { playMorse(); });

  function playMorse() {
    if (morseBusy || reduced) return;
    morseBusy = true;
    var seq = "PZCA".split("").map(function (ch) { return MORSE[ch].split(""); });
    var unit = 120, tms = 0;
    seq.forEach(function (chars) {
      chars.forEach(function (sym) {
        flash(tms, sym === "." ? unit : unit * 3);
        tms += sym === "." ? unit : unit * 3;
        tms += unit;
      });
      tms += unit * 2;
    });
    setTimeout(function () { morseBusy = false; }, tms + 200);
  }

  function flash(start, dur) {
    setTimeout(function () {
      var bar = doc.createElement("span");
      bar.className = "sdr-morse";
      bar.style.left = (Math.random() * 0.6 + 0.05) * 100 + "%";
      bar.style.width = (8 + Math.random() * 30) + "px";
      var wrap = doc.getElementById("analyzer");
      if (!wrap) return;
      wrap.appendChild(bar);
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add("on"); }); });
      setTimeout(function () { bar.remove(); }, dur);
    }, start);
  }

  /* ---------------------------------------------------- RTL-SDR connection */
  var ws = null, wsOpen = false;

  function setStatus(state, label) {
    statusEl.setAttribute("data-state", state);
    statusText.textContent = label;
  }

  function send(bytes) {
    if (ws && wsOpen) ws.send(new Uint8Array(bytes));
  }
  function sendFreq(hz) {
    var b = [0x01, hz & 0xff, (hz >> 8) & 0xff, (hz >> 16) & 0xff, (hz >> 24) & 0xff];
    send(b);
  }
  function sendGain(db) {
    send([0x04, Math.max(0, Math.min(49, Math.round(db * 1.25)))]);
  }

  function toggleConnect() {
    if (ws) { ws.close(); return; }
    setStatus("offline", "connecting…");
    try { ws = new WebSocket("ws://127.0.0.1:1234"); }
    catch (e) { setStatus("demo", "demo"); ws = null; return; }
    ws.binaryType = "arraybuffer";
    ws.onopen = function () {
      wsOpen = true;
      live = true;
      connectBtn.setAttribute("data-on", "1");
      connectBtn.textContent = "DISCONNECT";
      setStatus("live", "rtl-sdr");
      send([0x03, 0x01]);                       // gain mode: manual
      send([0x02, 0x00, 0x40, 0x1f, 0x00]);     // sample rate 2 048 000
      sendFreq(Math.round(center * 1e6));
      sendGain(gain);
    };
    ws.onmessage = onMessage;
    ws.onclose = function () {
      ws = null; wsOpen = false; live = false;
      liveSpectrum = null; iqBuf = new Uint8Array(0);
      connectBtn.setAttribute("data-on", "0");
      connectBtn.textContent = "CONNECT RTL-SDR";
      setStatus("demo", "demo");
    };
    ws.onerror = function () {
      setStatus("offline", "relay not running");
    };
  }

  /* --------------------------------------------------------------- boot */
  resize();
  if (reduced) {
    // draw one static frame
    drawWaterfall();
    drawSpectrum();
    drawPassband();
    drawAxis();
  } else {
    requestAnimationFrame(render);
  }
})();
