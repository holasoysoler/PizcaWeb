/* ============================================================================
   pizca.sec — assets/js/effects.js
   Signal garnish: waterfall + band markers, drifting coordinates, name glitch,
   and the easter eggs (Morse, raw-IQ reveal, ping, konami). Decorative and
   deterministic only — nothing here reads as live telemetry.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var reduced = false;
  try {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) { /* ignore */ }

  var BANDS = {
    "sigint-lab": { label: "403.0 · 137.0 · 1090.0 · 161.975 MHz", markers: [403, 137, 1090, 161.975] },
    "radiosonde": { label: "403.0 MHz · RS41", markers: [403] },
    "sat-lrpt":   { label: "137.0 MHz · LRPT", markers: [137] },
    "osint-geo":  { label: "imagery · no rf band", markers: [] },
    "cti-lab":    { label: "network · no rf band", markers: [] },
    "pizca-me":   { label: "this page · no rf band", markers: [] }
  };
  var FREQ_MAX = 500; // MHz across the strip

  /* ------------------------------------------------------------- waterfall */
  var wf = doc.getElementById("waterfall");
  var canvas = doc.getElementById("wfCanvas");
  var hint = doc.getElementById("wfHint");
  if (!wf || !canvas) return;

  var ctx = canvas.getContext("2d");
  var W = 0, H = 40, img = null, offset = 0, running = true;

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    W = wf.clientWidth;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    img = ctx.createImageData(W, H);
    drawFrame(0);
  }

  function noise(t, x) {
    var a = Math.sin(x * 0.061 + t * 0.9) * 0.5 + 0.5;
    var b = Math.sin(x * 0.023 + t * 0.37) * 0.5 + 0.5;
    var c = Math.sin(x * 0.011 - t * 0.22) * 0.5 + 0.5;
    return (a * 0.5 + b * 0.3 + c * 0.2);
  }

  function shade(v) {
    // dark #0e1013 → accent #a9c4b8, monochrome green-ish
    var r = Math.round(14 + (169 - 14) * v);
    var g = Math.round(16 + (196 - 16) * v);
    var b = Math.round(19 + (184 - 19) * v);
    return [r, g, b];
  }

  function drawFrame(t) {
    var data = img.data;
    for (var y = 0; y < H; y += 1) {
      var row = ((y + offset) % H + H) % H; // scroll direction
      for (var x = 0; x < W; x += 1) {
        var v = noise(t + row * 0.35, x);
        v = Math.pow(v, 1.4);
        var c = shade(v);
        var i = (row * W + x) * 4;
        data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function loop(t) {
    if (!running) return;
    offset += 1;
    drawFrame(t * 0.001);
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);
  if (!reduced) requestAnimationFrame(loop);
  else drawFrame(1);

  /* ------------------------------------------------------- band markers */
  function clearMarkers() {
    wf.querySelectorAll(".wf-marker, .wf-label").forEach(function (n) { n.remove(); });
  }

  function tuneTo(projectId) {
    clearMarkers();
    var spec = BANDS[projectId] || { label: "", markers: [] };
    hint.textContent = spec.label ? spec.label : "hover a project to tune";
    spec.markers.forEach(function (mhz) {
      var x = (mhz / FREQ_MAX) * W;
      var line = doc.createElement("span");
      line.className = "wf-marker";
      line.style.left = x + "px";
      wf.appendChild(line);
      var lab = doc.createElement("span");
      lab.className = "wf-label";
      lab.style.left = x + "px";
      lab.textContent = mhz.toFixed(1) + " MHz";
      wf.appendChild(lab);
    });
  }

  var workList = doc.getElementById("workList");
  if (workList) {
    workList.addEventListener("mouseover", function (e) {
      var row = e.target.closest(".work-row");
      if (!row) return;
      tuneTo(row.id.replace("row-", ""));
    });
    workList.addEventListener("mouseout", function (e) {
      if (e.target.closest(".work-row")) {
        clearMarkers();
        hint.textContent = "hover a project to tune · click for morse";
      }
    });
  }

  /* ------------------------------------------------------------ morse PZCA */
  var MORSE = { "P": ".--.", "Z": "--..", "C": "-.-.", "A": ".-" };
  var morseBusy = false;

  function playMorse() {
    if (morseBusy || reduced) return;
    morseBusy = true;
    clearMarkers();
    var seq = "PZCA".split("").map(function (ch) { return MORSE[ch].split(""); });
    var unit = 130; // ms per dot
    var t = 0;
    seq.forEach(function (chars, wi) {
      chars.forEach(function (sym) {
        if (sym === ".") { flash(t, unit); t += unit; }
        else { flash(t, unit * 3); t += unit * 3; }
        t += unit; // intra-symbol gap
      });
      t += unit * 2; // inter-letter gap
    });
    setTimeout(function () { morseBusy = false; }, t + 200);
  }

  function flash(start, dur) {
    setTimeout(function () {
      var bar = doc.createElement("span");
      bar.className = "wf-morse";
      var left = (Math.random() * 0.6 + 0.05) * W;
      bar.style.left = left + "px";
      bar.style.width = (8 + Math.random() * 30) + "px";
      wf.appendChild(bar);
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add("on"); }); });
      setTimeout(function () { bar.remove(); }, dur);
    }, start);
  }

  wf.addEventListener("click", function () {
    playMorse();
  });

  /* ------------------------------------------------------------- coordinates */
  var latEl = doc.getElementById("coordsLat");
  var lonEl = doc.getElementById("coordsLon");
  var hdgEl = doc.getElementById("coordsHdg");
  var coords = doc.getElementById("coords");
  var LAT = 41.2167, LON = -0.4333;

  function tickCoords(t) {
    if (!latEl || reduced) return;
    var d = Math.sin(t * 0.0004) * 0.0012;
    var h = Math.round((t * 0.02) % 360);
    latEl.textContent = (LAT + d).toFixed(4) + "° N";
    lonEl.textContent = Math.abs(LON - d * 1.6).toFixed(4) + "° W";
    hdgEl.textContent = h + "°";
    requestAnimationFrame(tickCoords);
  }
  if (!reduced && coords) requestAnimationFrame(tickCoords);

  if (coords) {
    coords.addEventListener("click", function (e) { ping(e.clientX, e.clientY); });
  }

  function ping(x, y) {
    if (reduced) return;
    var p = doc.createElement("span");
    p.className = "ping";
    p.style.left = x + "px";
    p.style.top = y + "px";
    doc.body.appendChild(p);
    setTimeout(function () { p.remove(); }, 950);
  }

  /* ------------------------------------------------------------ name glitch */
  var nameEl = doc.querySelector(".name");
  function glitchName() {
    if (reduced || !nameEl) return;
    nameEl.classList.add("is-glitch");
    setTimeout(function () { nameEl.classList.remove("is-glitch"); }, 160);
    var next = 6000 + Math.random() * 6000;
    setTimeout(glitchName, next);
  }
  if (!reduced) setTimeout(glitchName, 9000);

  /* --------------------------------------------------------- satellite pass */
  function satPass() {
    if (reduced) return;
    var s = doc.createElement("span");
    s.className = "sat";
    doc.body.appendChild(s);
    setTimeout(function () { s.remove(); }, 4500);
  }

  function crtGlitch() {
    if (reduced) return;
    doc.body.classList.add("is-glitch");
    setTimeout(function () { doc.body.classList.remove("is-glitch"); }, 300);
  }

  /* ---------------------------------------------------------------- konami */
  var KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  var buffer = [];
  var typeBuffer = "";
  var typeTimer = 0;

  doc.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    buffer.push(k);
    if (buffer.length > KONAMI.length) buffer.shift();
    if (buffer.join(",") === KONAMI.join(",")) {
      crtGlitch();
      satPass();
      buffer = [];
      return;
    }

    // type-ahead easter egg: "sdr"
    if (/^[a-z]$/.test(k)) {
      typeBuffer += k;
      typeBuffer = typeBuffer.slice(-3);
      clearTimeout(typeTimer);
      typeTimer = setTimeout(function () { typeBuffer = ""; }, 2500);
      if (typeBuffer === "sdr") {
        var raw = doc.getElementById("rawiq");
        if (raw) {
          raw.classList.toggle("on");
          raw.scrollIntoView({ block: "nearest" });
        }
        typeBuffer = "";
      }
    }
  });

  /* ------------------------------------------------------- reveal on hover */
  // Hovering "Based" (Spain / España) reveals the Maidenhead grid locator.
  var metaList = doc.getElementById("metaList");
  if (metaList) {
    metaList.addEventListener("mouseover", function (e) {
      var dd = e.target.closest("dd");
      if (!dd) return;
      var text = dd.textContent.trim();
      if (text === "Spain" || text === "España") {
        dd.title = "Maidenhead grid locator — INJBsf";
        dd.style.cursor = "help";
      }
    });
  }
})();
