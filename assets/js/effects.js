/* ============================================================================
   pizca.sec — assets/js/effects.js
   Small garnish around the page: drifting coordinates, name glitch, ping,
   the raw-IQ reveal, and the grid-locator tooltip. The SDR analyzer lives in
   sdr.js. Everything here is deterministic or one-shot.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var reduced = false;
  try {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) { /* ignore */ }

  /* ------------------------------------------------------------- coordinates */
  var latEl = doc.getElementById("coordsLat");
  var lonEl = doc.getElementById("coordsLon");
  var hdgEl = doc.getElementById("coordsHdg");
  var coords = doc.getElementById("coords");
  var LAT = 41.2167, LON = -0.4333;

  function tickCoords(t) {
    if (!latEl || reduced) return;
    var d = Math.sin(t * 0.0004) * 0.0012;
    latEl.textContent = (LAT + d).toFixed(4) + "° N";
    lonEl.textContent = Math.abs(LON - d * 1.6).toFixed(4) + "° W";
    hdgEl.textContent = Math.round((t * 0.02) % 360) + "°";
    requestAnimationFrame(tickCoords);
  }
  if (!reduced && coords) requestAnimationFrame(tickCoords);

  function ping(x, y) {
    if (reduced) return;
    var p = doc.createElement("span");
    p.className = "ping";
    p.style.left = x + "px";
    p.style.top = y + "px";
    doc.body.appendChild(p);
    setTimeout(function () { p.remove(); }, 950);
  }

  if (coords) {
    coords.addEventListener("click", function (e) { ping(e.clientX, e.clientY); });
  }

  /* ------------------------------------------------------------ name glitch */
  var nameEl = doc.querySelector(".name");
  function glitchName() {
    if (reduced || !nameEl) return;
    nameEl.classList.add("is-glitch");
    setTimeout(function () { nameEl.classList.remove("is-glitch"); }, 160);
    setTimeout(glitchName, 6000 + Math.random() * 6000);
  }
  if (!reduced) setTimeout(glitchName, 9000);

  /* ------------------------------------------------- raw-IQ reveal ("sdr") */
  var typeBuffer = "";
  var typeTimer = 0;
  doc.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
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

  /* --------------------------------------------- grid-locator tooltip */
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
