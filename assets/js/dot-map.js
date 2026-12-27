/* pizca.me — Halftone dot-matrix world map of probe origins.
 * Land bitmap + country centroids derived offline from Natural Earth (public domain).
 * Only real ring aggregates (feed.countryStats) are plotted; zero synthetic markers. */
(function () {
  'use strict';

  var COLS = 216, ROWS = 84, LAT0 = 80, LAT1 = -56;
  var TAU = Math.PI * 2;

  var LAND_B64 = 'AAAAAAAED34P////gAAfAAAAAAAHQAAAAAAAAAAAAACAMfg/////AAAGQAAAAAAAIAAAAAAAAAAAAAOjjAAA////AAAAAAAA8AAP/wABgAAAAAAAADAAAAAAP///AAAAAAAGAAD//AAAAAAAAAAAAH+Z83AAH//+AAAAAAAcBw////+AgAAAgAIAACP4Mf+AD//+AAAACAAMDv/////f/gABAD//n7P83GPwH//4AAAB/wAAz/////////e+wH////4eXuL4D/+AAAAH//M//3///////////N///////wDuD/4CIAAP/zf/////////////EP///////uf4B/AD4AA/v7/////////////+AH///////ABoA+AAAAD+f///////////////AP//////8AeAA8AAAAH8f////////////8vwAB9B////4APEAAAAAAH+B////////////4QAAAYAH///8AP+AAAAAEAcH///////////ABgAAAgAB////gP+AAAAAMBcf//////////+AHwAAAAAA////+f/gAAAAWBA///////////4AHgAAAAAC////+f/4AAAA3H/////////////wDAAAAAAAf////f/wAAAAHv/////////////wCAAAAAAAf/////wYAAAAAf/////////////QAAAAAAAAH/////YcAAAAH//////////////QAAAAAAAAD/////8EAAAAB///9/P///////+QAAAAAAAAD/////2AAAAAB/v/P8f///////8AAAAAAAAAH/////AAAAAAZ8z+A+f///////4YAAAAAAAAH/////AAAAAAfxc+Ief///////AgAAAAAAAAH////8AAAAAAfBGz//P//////eAgAAAAAAAAD////4AAAAAA/AAz/+P/////+GAgAAAAAAAAB////wAAAAAAeBIT//P//////jBgAAAAAAAAB////4AAAAAAJ/gAL////////DPAAAAAAAAAAf///gAAAAAAP/AAH////////AsAAAAAAAAAAP///AAAAAAA//4wH////////ggAAAAAAAAAAL//+AAAAAAA//+//////////gAAAAAAAAAAAF/4CAAAAAAA/////+///////gAAAAAAAAAAAG/wDAAAAAAD////3/P//////AAAAAAAAAAAAA/wBAAAAAAH////7/H//////AAAAAAAAAAAABPgAAAAAAAH////5/8D////+gAAAAAAAAAAAAPgFAAAAAAP////9//A//f/4gAAAAAAAAAAAAHwwYAAAAAP////8/+Av8f8AAAAAAAAAIAAAAHwgDAAAAAP////8f+AP4P5AAAAAAAAAAAAAAB/gAAAAAAP////+f4APwH8AgAAAAAAAAAAAAAfgAAAAAAP/////PgAPgF+AgAAAAAAAAAAAAAB8AAAAAAP/////vAAHAB+AAAAAAAAAAAAAAAAcAAAAAAP/////4AAHABfAgAAAAAAAAAAAAAAEGgAAAAH/////xgAHABOAQAAAAAAAAAAAAAAEH+AAAAD//////AACABEAAAAAAAAAAAAAAAABf/gAAAD//////AAAgBAAcAAAAAAAAAAAAAAAP/gAAAB//////AAAgAgCIAAAAAAAAAAAAAAAP/+AAAAQH///+AAAAGwGAAAAAAAAAAAAAAAAf/+AAAAAA///8AAAADQMAAAAAAAAAAAAAAAAf//AAAAAA///4AAAABo+AAAAAAAAAAAAAAAA///AAAAAB///wAAAAAx8AAAAAAAAAAAAAAAA///4AAAAA///gAAAAA48gaAAAAAAAAAAAAAA////gAAAA///AAAAAAcNAPwAAAAAAAAAAAAB////wAAAAf/+AAAAAAMAQD8AAAAAAAAAAAAA////4AAAAf/+AAAAAAGgAB+EAAAAAAAAAAAA////4AAAAP//AAAAAAAYAAyAAAAAAAAAAAAAf///wAAAAP//AAAAAAAAIABAgAAAAAAAAAAAf///wAAAAP//AAAAAAAAAQQAAAAAAAAAAAAAP///gAAAAP//BAAAAAAAA8QAAAAAAAAAAAAAP///gAAAAf//BAAAAAAAG4YAAAAAAAAAAAAAD///gAAAAf//HAAAAAAAP+YACAAAAAAAAAAAB///AAAAAf/8PAAAAAAAf/8AACAAAAAAAAAAA///AAAAAP/4GAAAAAAAf/+AAAAAAAAAAAAAA///AAAAAP/4OAAAAAAH///AEAAAAAAAAAAAA//+AAAAAH/4OAAAAAAP///AAAAAAAAAAAAAA//wAAAAAH/4MAAAAAAP///gAAAAAAAAAAAAA//gAAAAAH/wAAAAAAAH///wAAAAAAAAAAAAB//gAAAAAH/wAAAAAAAP///wAAAAAAAAAAAAB//AAAAAAD/gAAAAAAAH///wAAAAAAAAAAAAB//AAAAAAB/AAAAAAAAH///wAAAAAAAAAAAAB/+AAAAAAB+AAAAAAAAH4P/gAAAAAAAAAAAAB/8AAAAAABgAAAAAAAAHAF/gAAAAAAAAAAAAD/wAAAAAAAAAAAAAAAAAAB/AAIAAAAAAAAAAD/wAAAAAAAAAAAAAAAAAAA/AAEAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAGAAQAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHhgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAA';

  var CENTERS = {"FJ":[178,-17.83],"TZ":[34.75,-6.26],"EH":[-12.14,24.29],"CA":[-101.57,57.75],"US":[-99.06,39.5],"KZ":[67.28,48.19],"UZ":[63.2,41.75],"PG":[144.33,-6.65],"ID":[114.02,-0.25],"AR":[-65.15,-35.22],"CL":[-71.67,-37.34],"CD":[23.58,-2.85],"SO":[46.23,9.76],"KE":[37.79,0.6],"SD":[29.86,15.99],"TD":[18.58,15.33],"HT":[-72.66,18.9],"DO":[-70.46,18.88],"RU":[99.22,61.69],"BS":[-77.92,24.51],"FK":[-59.42,-51.71],"NO":[14.24,64.54],"TF":[69.53,-49.31],"TL":[125.97,-8.77],"ZA":[25.12,-28.96],"LS":[28.17,-29.63],"MX":[-102.58,23.94],"UY":[-56,-32.78],"BR":[-53.05,-10.81],"BO":[-64.64,-16.73],"PE":[-74.39,-9.19],"CO":[-73.08,3.93],"PA":[-80.11,8.53],"CR":[-84.18,9.97],"NI":[-85.02,12.85],"HN":[-86.59,14.82],"SV":[-88.87,13.73],"GT":[-90.37,15.7],"BZ":[-88.7,17.2],"VE":[-66.16,7.16],"GY":[-58.97,4.79],"SR":[-55.91,4.12],"FR":[2.34,46.61],"EC":[-78.38,-1.45],"PR":[-66.48,18.24],"JM":[-77.32,18.14],"CU":[-78.96,21.63],"ZW":[29.79,-18.91],"BW":[23.77,-22.1],"NA":[17.16,-22.1],"SN":[-14.51,14.35],"ML":[-3.54,17.27],"MR":[-10.33,20.21],"BJ":[2.34,9.65],"NE":[9.32,17.35],"NG":[8,9.55],"CM":[12.61,5.66],"TG":[1,8.44],"GH":[-1.24,7.93],"CI":[-5.61,7.55],"GN":[-11.06,10.45],"GW":[-15.11,12.02],"LR":[-9.41,6.43],"SL":[-11.8,8.53],"BF":[-1.78,12.31],"CF":[20.37,6.54],"CG":[15.13,-0.84],"GA":[11.69,-0.65],"GQ":[10.37,1.65],"ZM":[27.73,-13.4],"MW":[34.19,-13.17],"MZ":[35.47,-17.23],"SZ":[31.4,-26.49],"AO":[17.5,-12.29],"BI":[29.91,-3.38],"IL":[35,31.48],"LB":[35.87,33.91],"MG":[46.69,-19.36],"PS":[35.27,31.94],"GM":[-15.43,13.48],"TN":[9.53,34.17],"DZ":[2.6,28.19],"JO":[36.78,31.25],"AE":[54.21,23.87],"QA":[51.18,25.32],"KW":[47.6,29.31],"IQ":[43.76,33.04],"OM":[56.1,20.58],"VU":[166.91,-15.22],"KH":[104.88,12.68],"TH":[101.01,15.02],"LA":[103.75,18.44],"MM":[96.51,21.02],"VN":[106.29,16.66],"KP":[127.17,40.14],"KR":[127.82,36.43],"MN":[102.95,46.82],"IN":[79.59,22.93],"BD":[90.27,23.84],"BT":[90.47,27.43],"NP":[84.01,28.24],"PK":[69.41,29.97],"AF":[66.09,33.86],"TJ":[71.03,38.58],"KG":[74.62,41.51],"TM":[59.28,39.09],"IR":[54.29,32.52],"SY":[38.54,35.01],"AM":[45,40.22],"SE":[16.6,62.81],"BY":[27.98,53.51],"UA":[31.23,49.15],"PL":[19.31,52.15],"AT":[14.08,47.61],"HU":[19.36,47.2],"MD":[28.41,47.2],"RO":[24.94,45.86],"LT":[23.88,55.28],"LV":[24.83,56.81],"EE":[25.82,58.64],"DE":[10.29,51.13],"BG":[25.2,42.75],"GR":[22.56,39.34],"TR":[35.39,38.99],"AL":[20.03,41.14],"HR":[16.57,45.02],"CH":[8.12,46.79],"LU":[5.97,49.77],"BE":[4.58,50.65],"NL":[5.51,52.3],"PT":[-8.06,39.63],"ES":[-3.62,40.35],"IE":[-8.01,53.18],"NC":[165.53,-21.26],"SB":[159.1,-7.9],"NZ":[170.51,-43.99],"AU":[134.38,-25.56],"LK":[80.67,7.7],"CN":[103.87,36.61],"TW":[120.97,23.74],"IT":[12.22,43.47],"DK":[9.31,56.22],"GB":[-2.66,53.88],"IS":[-18.76,65.07],"AZ":[47.68,40.28],"GE":[43.48,42.16],"PH":[121.54,15.75],"MY":[114.68,3.55],"BN":[114.92,4.69],"SI":[14.94,46.13],"FI":[26.21,64.5],"SK":[19.51,48.73],"CZ":[15.33,49.78],"ER":[38.68,15.43],"JP":[136.88,36.02],"PY":[-58.39,-23.25],"YE":[47.54,15.91],"SA":[44.52,24.12],"CY":[33.04,34.91],"MA":[-8.42,29.89],"EG":[29.84,26.51],"LY":[17.97,27],"ET":[39.55,8.65],"DJ":[42.5,11.77],"UG":[32.36,1.3],"RW":[29.92,-2.01],"BA":[17.82,44.18],"MK":[21.7,41.61],"RS":[20.82,44.23],"ME":[19.29,42.79],"XK":[20.9,42.58],"TT":[-61.33,10.43],"SS":[30.2,7.29]};
  // Microstates / territories omitted by 1:110m scale that commonly host VPN and cloud egress.
  var EXTRA = { SG: [103.82, 1.35], HK: [114.17, 22.32], MT: [14.38, 35.94], MC: [7.42, 43.73], MV: [73.5, 3.2], BH: [50.55, 26.05], MU: [57.55, -20.28], RE: [55.53, -20.9], GP: [-61.55, 16.25], GF: [-53.2, 4.0], AW: [-69.97, 12.52], CW: [-69.0, 12.2], BM: [-64.75, 32.15], GU: [144.79, 13.44], VI: [-64.93, 18.34], PR: [-66.48, 18.24] };
  Object.keys(EXTRA).forEach(function (k) { if (!CENTERS[k]) CENTERS[k] = EXTRA[k]; });

  var landDensity = null;
  var baseCanvas = null;
  var baseKey = '';
  var lastFeed = null, lastLang = 'es';
  var markers = [];
  var hoveredIdx = -1;
  var canvasEl = null, stageEl = null, tipEl = null;
  var rafId = 0, inView = true, reducedMotion = false;
  var view = { zoom: 1, tx: 0, ty: 0 };
  var viewAnimId = 0;
  var activePointers = new Map();
  var panStart = null, pinchStart = null, suppressClick = false;
  var lastStageW = 0;

  function decodeLand() {
    if (landDensity) return;
    var bin = atob(LAND_B64);
    var bits = new Uint8Array(COLS * ROWS);
    for (var i = 0; i < COLS * ROWS; i++) bits[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    landDensity = new Float32Array(COLS * ROWS);
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var sum = 0, wsum = 0;
        for (var dr = -1; dr <= 1; dr++) {
          var rr = r + dr;
          if (rr < 0 || rr >= ROWS) continue;
          for (var dc = -1; dc <= 1; dc++) {
            var cc = (c + dc + COLS) % COLS;
            var w = (dr === 0 && dc === 0) ? 4 : (dr === 0 || dc === 0 ? 2 : 1);
            sum += bits[rr * COLS + cc] * w;
            wsum += w;
          }
        }
        landDensity[r * COLS + c] = sum / wsum;
      }
    }
  }

  function hash2(ix, iy) {
    var n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) % 10000 / 10000;
  }

  function valueNoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }

  function buildBase(width, height, dpr) {
    var key = Math.round(width) + 'x' + Math.round(height) + '@' + dpr;
    if (baseCanvas && baseKey === key) return baseCanvas;
    decodeLand();

    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(width * dpr));
    cv.height = Math.max(1, Math.round(height * dpr));
    var ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);

    var step = Math.max(1, Math.ceil(5.0 / (width / COLS)));
    var sx = step * width / COLS, sy = step * height / ROWS;
    var unit = Math.min(sx, sy);

    var rMicro = Math.max(0.42, unit * 0.1);
    var rDim = Math.max(0.6, unit * 0.17);
    var rMid = Math.max(0.9, unit * 0.25);
    var rBig = Math.max(1.3, unit * 0.345);

    function batch(radius, style, predicate) {
      ctx.fillStyle = style;
      ctx.beginPath();
      var box = geoBox(width, height);
      for (var r = 0; r < ROWS; r += step) {
        var y = box.y0 + (r + 0.5) / ROWS * (box.y1 - box.y0);
        for (var c = 0; c < COLS; c += step) {
          var x = box.x0 + (c + 0.5) / COLS * (box.x1 - box.x0);
          if (!predicate(r * COLS + c, c, r)) continue;
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, TAU);
        }
      }
      ctx.fill();
    }

    // Uniform subtle micro-matrix over the whole ocean/background, then land halftone tiers on top.
    batch(rMicro, 'rgba(185, 191, 198, 0.20)', function () { return true; });
    batch(rDim, 'rgba(233, 231, 226, 0.46)', function (idx, c, r) {
      var d = landDensity[idx];
      if (d < 0.1) return false;
      var score = d * 0.82 + valueNoise(c * 0.25, r * 0.42) * 0.3 + valueNoise(c * 0.1 + 11, r * 0.22 + 7) * 0.16 - 0.2;
      return score <= 0.62;
    });
    batch(rMid, 'rgba(233, 231, 226, 0.72)', function (idx, c, r) {
      var d = landDensity[idx];
      if (d < 0.12) return false;
      var score = d * 0.82 + valueNoise(c * 0.25, r * 0.42) * 0.3 + valueNoise(c * 0.1 + 11, r * 0.22 + 7) * 0.16 - 0.2;
      return score > 0.62 && score <= 0.79;
    });
    batch(rBig, 'rgba(233, 231, 226, 0.94)', function (idx, c, r) {
      var d = landDensity[idx];
      if (d < 0.16) return false;
      var score = d * 0.82 + valueNoise(c * 0.25, r * 0.42) * 0.3 + valueNoise(c * 0.1 + 11, r * 0.22 + 7) * 0.16 - 0.2;
      return score > 0.79;
    });

    baseCanvas = cv;
    baseKey = key;
    return cv;
  }

  function geoBox(width, height) {
    return { x0: width * 0.015, x1: width * 0.985, y0: height * 0.08, y1: height * 0.92 };
  }

  function project(lon, lat, width, height) {
    var box = geoBox(width, height);
    return {
      x: box.x0 + (lon + 180) / 360 * (box.x1 - box.x0),
      y: box.y0 + (LAT0 - lat) / (LAT0 - LAT1) * (box.y1 - box.y0)
    };
  }

  function computeMarkers(stats, width, height) {
    var out = [];
    var maxCount = 0;
    stats.forEach(function (s) { if (s.count > maxCount) maxCount = s.count; });
    if (!maxCount) return out;

    stats.slice(0, 22).forEach(function (s) {
      var pos = CENTERS[s.cc];
      if (!pos) return;
      var p = project(pos[0], pos[1], width, height);
      out.push({ cc: s.cc, count: s.count, canaries: s.canaries || 0, x: p.x, y: p.y, tx: p.x, ty: p.y });
    });

    // Relax close centroids (e.g. Western Europe) so cores stay clickable; draw hairline if displaced.
    for (var iter = 0; iter < 10; iter++) {
      for (var i = 0; i < out.length; i++) {
        for (var j = i + 1; j < out.length; j++) {
          var a = out[i], b = out[j];
          var dx = b.x - a.x, dy = b.y - a.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
          var minD = 17;
          if (d < minD) {
            var push = (minD - d) * 0.5;
            a.x -= dx / d * push; a.y -= dy / d * push;
            b.x += dx / d * push; b.y += dy / d * push;
          }
        }
        out[i].x = Math.max(10, Math.min(width - 10, out[i].x));
        out[i].y = Math.max(10, Math.min(height - 10, out[i].y));
      }
    }
    out.forEach(function (m) {
      m.r = 2.4 + Math.sqrt(m.count / maxCount) * 2.1;
    });
    return out;
  }

  function drawFrame(nowMs) {
    rafId = 0;
    if (!canvasEl || !stageEl) return;
    var w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (w < 10 || h < 10) return;
    var dpr = Math.min(2.5, window.devicePixelRatio || 1);
    if (canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)) {
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
    }
    var ctx = canvasEl.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(view.tx, view.ty);
    ctx.scale(view.zoom, view.zoom);
    ctx.drawImage(buildBase(w, h, dpr * view.zoom), 0, 0, w, h);

    var invZ = 1 / view.zoom;
    var mScale = 1 / Math.pow(view.zoom, 0.3);

    for (var i = 0; i < markers.length; i++) {
      var m = markers[i];
      var mr = m.r * mScale;
      var disp = Math.sqrt((m.x - m.tx) * (m.x - m.tx) + (m.y - m.ty) * (m.y - m.ty));
      if (disp > 4) {
        ctx.strokeStyle = 'rgba(169, 196, 184, 0.28)';
        ctx.lineWidth = 0.8 * invZ;
        ctx.beginPath();
        ctx.moveTo(m.tx, m.ty);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }

      // Soft halo
      var haloR = mr * 5;
      var grad = ctx.createRadialGradient(m.x, m.y, mr * 0.4, m.x, m.y, haloR);
      grad.addColorStop(0, 'rgba(169, 196, 184, 0.34)');
      grad.addColorStop(1, 'rgba(169, 196, 184, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, haloR, 0, TAU);
      ctx.fill();

      // Expanding pulse (skipped when reduced motion)
      if (!reducedMotion && nowMs) {
        var phase = ((nowMs / 2600) + i * 0.29) % 1;
        ctx.strokeStyle = m.canaries > 0 ? 'rgba(232, 112, 95, ' + (0.5 * (1 - phase)).toFixed(3) + ')' : 'rgba(169, 196, 184, ' + (0.45 * (1 - phase)).toFixed(3) + ')';
        ctx.lineWidth = 1.1 * invZ;
        ctx.beginPath();
        ctx.arc(m.x, m.y, mr + phase * 18 * mScale, 0, TAU);
        ctx.stroke();
      }

      if (m.canaries > 0) {
        ctx.strokeStyle = '#e8705f';
        ctx.lineWidth = 1.3 * invZ;
        ctx.beginPath();
        ctx.arc(m.x, m.y, mr + 2.8 * mScale, 0, TAU);
        ctx.stroke();
      }

      ctx.fillStyle = i === hoveredIdx ? '#ffffff' : '#a9c4b8';
      ctx.beginPath();
      ctx.arc(m.x, m.y, mr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    if (markers.length && !reducedMotion && inView && document.visibilityState !== 'hidden') {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  function scheduleDraw() {
    if (!rafId) rafId = requestAnimationFrame(drawFrame);
  }

  function drawStaticOnce() {
    drawFrame(0);
  }

  function tLang() { return lastLang === 'en'; }

  function clampView() {
    var w = stageEl ? stageEl.clientWidth : 0, h = stageEl ? stageEl.clientHeight : 0;
    view.zoom = Math.max(1, Math.min(6, view.zoom));
    if (view.zoom <= 1.001 || w < 1) { view.zoom = 1; view.tx = 0; view.ty = 0; return; }
    view.tx = Math.min(0, Math.max(w - w * view.zoom, view.tx));
    view.ty = Math.min(0, Math.max(h - h * view.zoom, view.ty));
  }

  function updateZoomUi() {
    var z = Math.round(view.zoom * 10) / 10;
    var resetBtn = document.getElementById('mapZoomReset');
    var inBtn = document.getElementById('mapZoomIn');
    var outBtn = document.getElementById('mapZoomOut');
    var en = tLang();
    if (resetBtn) {
      resetBtn.textContent = (view.zoom <= 1.001 ? '1' : String(z).replace('.', en ? '.' : ',')) + '×';
      resetBtn.setAttribute('aria-label', en ? 'Reset map zoom to 100%' : 'Restablecer el zoom del mapa al 100%');
    }
    if (inBtn) {
      inBtn.disabled = view.zoom >= 5.98;
      inBtn.setAttribute('aria-label', en ? 'Zoom in' : 'Acercar mapa');
    }
    if (outBtn) {
      outBtn.disabled = view.zoom <= 1.001;
      outBtn.setAttribute('aria-label', en ? 'Zoom out' : 'Alejar mapa');
    }
    if (canvasEl) canvasEl.style.touchAction = view.zoom > 1.001 ? 'none' : 'pan-y';
  }

  function requestRedraw() {
    if (!inView || reducedMotion || !markers.length) drawStaticOnce();
    else scheduleDraw();
  }

  function animateViewTo(target, duration) {
    if (viewAnimId) cancelAnimationFrame(viewAnimId);
    viewAnimId = 0;
    if (reducedMotion || !duration) {
      view.zoom = target.zoom; view.tx = target.tx; view.ty = target.ty;
      clampView(); updateZoomUi(); requestRedraw();
      return;
    }
    var start = { zoom: view.zoom, tx: view.tx, ty: view.ty }, t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / duration);
      var ease = 1 - Math.pow(1 - p, 3);
      view.zoom = start.zoom + (target.zoom - start.zoom) * ease;
      view.tx = start.tx + (target.tx - start.tx) * ease;
      view.ty = start.ty + (target.ty - start.ty) * ease;
      clampView(); updateZoomUi(); requestRedraw();
      viewAnimId = p < 1 ? requestAnimationFrame(step) : 0;
    }
    viewAnimId = requestAnimationFrame(step);
  }

  function targetViewFor(nextZoom, cx, cy) {
    var w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (cx === undefined) { cx = w / 2; cy = h / 2; }
    nextZoom = Math.max(1, Math.min(6, nextZoom));
    var ratio = nextZoom / view.zoom;
    return { zoom: nextZoom, tx: cx - (cx - view.tx) * ratio, ty: cy - (cy - view.ty) * ratio };
  }

  function setViewZoom(nextZoom, cx, cy, animate) {
    animateViewTo(targetViewFor(nextZoom, cx, cy), animate === false ? 0 : 170);
  }

  function resetView(animate) {
    animateViewTo({ zoom: 1, tx: 0, ty: 0 }, animate === false ? 0 : 180);
  }

  function panBy(dx, dy) {
    if (view.zoom <= 1.001) return;
    view.tx += dx; view.ty += dy;
    clampView(); requestRedraw();
  }

  function markerTip(m) {
    var en = tLang();
    var s = m.cc + ' · ' + Number(m.count).toLocaleString(en ? 'en-GB' : 'es-ES') + ' ' + (en ? (m.count === 1 ? 'probe' : 'probes') : (m.count === 1 ? 'sonda' : 'sondas'));
    if (m.canaries > 0) s += ' · ' + m.canaries + (m.canaries === 1 ? ' honeytoken' : ' honeytokens');
    return s;
  }

  function showMarkerTip(idx) {
    if (!tipEl || !markers[idx]) return;
    var m = markers[idx];
    var sx = m.x * view.zoom + view.tx, sy = m.y * view.zoom + view.ty;
    tipEl.textContent = markerTip(m) + (tLang() ? ' — click to filter' : ' — clic para filtrar');
    tipEl.hidden = false;
    var left = sx - tipEl.offsetWidth / 2;
    left = Math.max(0, Math.min(left, stageEl.clientWidth - tipEl.offsetWidth));
    var top = sy - tipEl.offsetHeight - 12;
    if (top < 2) top = sy + 14;
    top = Math.max(2, Math.min(top, stageEl.clientHeight - tipEl.offsetHeight - 2));
    tipEl.style.left = Math.round(left) + 'px';
    tipEl.style.top = Math.round(top) + 'px';
  }

  function hitMarker(mx, my) {
    var best = -1, bestD = 14;
    for (var i = 0; i < markers.length; i++) {
      var sx = markers[i].x * view.zoom + view.tx, sy = markers[i].y * view.zoom + view.ty;
      var d = Math.hypot(mx - sx, my - sy);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function openCountry(cc) {
    if (!cc || cc === '--') return;
    if (window.PizcaDrill && typeof window.PizcaDrill.openList === 'function') {
      window.PizcaDrill.openList({ cc: cc }, 'events');
    }
  }

  function renderDomExtras(stats, feed) {
    var en = tLang();
    var badge = document.getElementById('mapBadge');
    if (badge) {
      badge.classList.toggle('is-demo', Boolean(window.PizcaLedger && window.PizcaLedger.isDemo && window.PizcaLedger.isDemo()));
      badge.classList.toggle('is-empty', !stats.length);
      if (!stats.length) badge.textContent = en ? 'NO COUNTRIES IN RECENT RING' : 'SIN PAÍSES EN EL ANILLO';
      else if (window.PizcaLedger && window.PizcaLedger.isDemo && window.PizcaLedger.isDemo()) badge.textContent = en ? 'DEMO · ' + stats.length + ' COUNTRIES' : 'DEMO · ' + stats.length + ' PAÍSES';
      else badge.textContent = en ? stats.length + ' COUNTRIES IN RING' : stats.length + ' PAÍSES EN ANILLO';
    }

    var wrap = document.getElementById('mapTopCountries');
    if (wrap) {
      wrap.textContent = '';
      if (!stats.length) {
        var empty = document.createElement('span');
        empty.className = 'map-empty-text';
        empty.textContent = en ? 'No countries recorded in the recent retained ring yet.' : 'Sin países registrados en el anillo reciente todavía.';
        wrap.appendChild(empty);
      } else {
        stats.slice(0, 10).forEach(function (s) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'map-cc-btn';
          b.setAttribute('data-map-cc', s.cc);
          b.setAttribute('aria-label', (en ? 'Filter captures from ' : 'Filtrar capturas de ') + s.cc + ', ' + s.count + ' ' + (en ? 'probes' : 'sondas'));
          var code = document.createElement('span');
          code.className = 'map-cc-code';
          code.textContent = s.cc;
          var n = document.createElement('span');
          n.className = 'map-cc-count';
          n.textContent = Number(s.count).toLocaleString(en ? 'en-GB' : 'es-ES');
          b.appendChild(code);
          b.appendChild(n);
          wrap.appendChild(b);
        });
      }
    }

    var table = document.getElementById('mapCountryTable');
    if (table) {
      table.textContent = '';
      var thead = document.createElement('thead'), htr = document.createElement('tr');
      [(en ? 'Country' : 'País'), (en ? 'Probes (ring)' : 'Sondas (anillo)'), (en ? 'Honeytokens' : 'Honeytokens')].forEach(function (label) {
        var th = document.createElement('th');
        th.setAttribute('scope', 'col');
        th.textContent = label;
        htr.appendChild(th);
      });
      thead.appendChild(htr);
      table.appendChild(thead);
      var tbody = document.createElement('tbody');
      if (!stats.length) {
        var tr0 = document.createElement('tr'), td0 = document.createElement('td');
        td0.colSpan = 3;
        td0.textContent = en ? 'No probes recorded yet.' : 'Sin sondas registradas todavía.';
        tr0.appendChild(td0);
        tbody.appendChild(tr0);
      } else {
        stats.forEach(function (s) {
          var tr = document.createElement('tr');
          [s.cc, Number(s.count).toLocaleString(en ? 'en-GB' : 'es-ES'), String(s.canaries || 0)].forEach(function (v) {
            var td = document.createElement('td');
            td.textContent = v;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
      }
      table.appendChild(tbody);
    }

    var hintEl = document.getElementById('mapHint');
    if (hintEl) hintEl.textContent = en
      ? 'Pinch, wheel or double-click: zoom · drag to pan · keys: + / − / arrows / 0'
      : 'Pellizco, rueda o doble clic: zoom · arrastra para mover · teclas: + / − / flechas / 0';

    if (canvasEl) {
      var aria = en
        ? 'Dotted world map of probe origin countries from the recent retained ring.'
        : 'Mapa de puntos del mundo con los países de origen de las sondas del registro reciente.';
      if (stats.length) {
        var top3 = stats.slice(0, 3).map(function (s) { return s.cc + ' ' + s.count; }).join(', ');
        aria += en ? ' Top: ' + top3 + '.' : ' Principales: ' + top3 + '.';
      }
      canvasEl.setAttribute('aria-label', aria);
    }
  }

  function render(feed, lang) {
    lastFeed = feed || lastFeed || {};
    lastLang = lang === 'en' ? 'en' : 'es';
    stageEl = document.querySelector('.world-map-stage');
    canvasEl = document.getElementById('worldDotMap');
    tipEl = document.getElementById('mapTooltip');
    if (!stageEl || !canvasEl || !stageEl.clientWidth) return;

    var w = stageEl.clientWidth, h = stageEl.clientHeight;
    var stats = Array.isArray(lastFeed.countryStats) ? lastFeed.countryStats : [];
    markers = computeMarkers(stats, w, h);
    hoveredIdx = -1;
    if (tipEl) tipEl.hidden = true;
    renderDomExtras(stats, lastFeed);
    updateZoomUi();

    if (markers.length && !reducedMotion) scheduleDraw();
    else drawStaticOnce();
  }

  function boot() {
    stageEl = document.querySelector('.world-map-stage');
    canvasEl = document.getElementById('worldDotMap');
    tipEl = document.getElementById('mapTooltip');
    if (!stageEl || !canvasEl) return;

    try {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = Boolean(mq && mq.matches);
      if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { reducedMotion = Boolean(e.matches); render(lastFeed, lastLang); });
    } catch (e) {}

    canvasEl.addEventListener('mousemove', function (e) {
      var r = canvasEl.getBoundingClientRect();
      var idx = hitMarker(e.clientX - r.left, e.clientY - r.top);
      if (panStart || pinchStart) return;
      if (idx !== hoveredIdx) {
        hoveredIdx = idx;
        if (idx >= 0) { canvasEl.style.cursor = 'pointer'; showMarkerTip(idx); scheduleDraw(); if (reducedMotion) drawStaticOnce(); }
        else { canvasEl.style.cursor = view.zoom > 1.001 ? 'grab' : 'default'; if (tipEl) tipEl.hidden = true; drawStaticOnce(); }
      } else if (idx >= 0) {
        showMarkerTip(idx);
      }
    });
    canvasEl.addEventListener('mouseleave', function () {
      hoveredIdx = -1;
      canvasEl.style.cursor = 'default';
      if (tipEl) tipEl.hidden = true;
      if (reducedMotion) drawStaticOnce(); else scheduleDraw();
    });
    canvasEl.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      var r = canvasEl.getBoundingClientRect();
      var idx = hitMarker(e.clientX - r.left, e.clientY - r.top);
      if (idx >= 0) openCountry(markers[idx].cc);
    });

    var zoomInBtn = document.getElementById('mapZoomIn');
    var zoomOutBtn = document.getElementById('mapZoomOut');
    var zoomResetBtn = document.getElementById('mapZoomReset');
    if (zoomInBtn) zoomInBtn.addEventListener('click', function () { setViewZoom(view.zoom * 1.6, undefined, undefined, true); });
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', function () { setViewZoom(view.zoom / 1.6, undefined, undefined, true); });
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', function () { resetView(true); });

    canvasEl.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (viewAnimId) { cancelAnimationFrame(viewAnimId); viewAnimId = 0; }
      var r = canvasEl.getBoundingClientRect();
      var factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016));
      setViewZoom(view.zoom * factor, e.clientX - r.left, e.clientY - r.top, false);
    }, { passive: false });

    canvasEl.addEventListener('dblclick', function (e) {
      e.preventDefault();
      var r = canvasEl.getBoundingClientRect();
      if (view.zoom > 4.8) resetView(true);
      else setViewZoom(view.zoom * 1.8, e.clientX - r.left, e.clientY - r.top, true);
    });

    function localPoint(e) {
      var r = canvasEl.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvasEl.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { canvasEl.setPointerCapture(e.pointerId); } catch (err) {}
      activePointers.set(e.pointerId, localPoint(e));
      if (viewAnimId) { cancelAnimationFrame(viewAnimId); viewAnimId = 0; }
      if (activePointers.size === 1) {
        var p = localPoint(e);
        panStart = { sx: p.x, sy: p.y, tx: view.tx, ty: view.ty, moved: false };
        pinchStart = null;
      } else if (activePointers.size === 2) {
        var pts = Array.from(activePointers.values());
        pinchStart = {
          dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1,
          midX: (pts[0].x + pts[1].x) / 2, midY: (pts[0].y + pts[1].y) / 2,
          zoom: view.zoom, tx: view.tx, ty: view.ty
        };
        panStart = null;
        suppressClick = true;
      }
      if (tipEl) tipEl.hidden = true;
    });

    canvasEl.addEventListener('pointermove', function (e) {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, localPoint(e));
      if (activePointers.size === 2 && pinchStart) {
        var pts = Array.from(activePointers.values());
        var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        var nz = Math.max(1, Math.min(6, pinchStart.zoom * (dist / pinchStart.dist)));
        var gx = (pinchStart.midX - pinchStart.tx) / pinchStart.zoom;
        var gy = (pinchStart.midY - pinchStart.ty) / pinchStart.zoom;
        view.zoom = nz;
        view.tx = mx - gx * nz;
        view.ty = my - gy * nz;
        clampView(); updateZoomUi(); requestRedraw();
      } else if (activePointers.size === 1 && panStart && view.zoom > 1.001) {
        var p = localPoint(e);
        var dx = p.x - panStart.sx, dy = p.y - panStart.sy;
        if (Math.abs(dx) + Math.abs(dy) > 4) panStart.moved = true;
        if (panStart.moved) {
          view.tx = panStart.tx + dx;
          view.ty = panStart.ty + dy;
          clampView();
          suppressClick = true;
          canvasEl.style.cursor = 'grabbing';
          requestRedraw();
        }
      }
    });

    function endPointer(e) {
      activePointers.delete(e.pointerId);
      try { canvasEl.releasePointerCapture(e.pointerId); } catch (err) {}
      if (activePointers.size < 2) pinchStart = null;
      if (activePointers.size === 0) {
        panStart = null;
        canvasEl.style.cursor = view.zoom > 1.001 ? 'grab' : 'default';
        setTimeout(function () { suppressClick = false; }, 40);
      } else if (activePointers.size === 1) {
        var rem = Array.from(activePointers.values())[0];
        panStart = { sx: rem.x, sy: rem.y, tx: view.tx, ty: view.ty, moved: true };
        suppressClick = true;
      }
    }
    canvasEl.addEventListener('pointerup', endPointer);
    canvasEl.addEventListener('pointercancel', endPointer);

    canvasEl.addEventListener('keydown', function (e) {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); setViewZoom(view.zoom * 1.5, undefined, undefined, true); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); setViewZoom(view.zoom / 1.5, undefined, undefined, true); }
      else if (e.key === '0' || e.key === 'Home' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); resetView(true); }
      else if (e.key === 'ArrowLeft' && view.zoom > 1.001) { e.preventDefault(); panBy(50, 0); }
      else if (e.key === 'ArrowRight' && view.zoom > 1.001) { e.preventDefault(); panBy(-50, 0); }
      else if (e.key === 'ArrowUp' && view.zoom > 1.001) { e.preventDefault(); panBy(0, 50); }
      else if (e.key === 'ArrowDown' && view.zoom > 1.001) { e.preventDefault(); panBy(0, -50); }
    });

    var group = document.getElementById('mapTopCountries');
    if (group) {
      group.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-map-cc]') : null;
        if (b) openCountry(b.getAttribute('data-map-cc'));
      });
    }

    function handleResize() {
      if (lastStageW && Math.abs(stageEl.clientWidth - lastStageW) > 80) resetView(false);
      lastStageW = stageEl.clientWidth;
      if (lastFeed) render(lastFeed, lastLang);
    }
    lastStageW = stageEl.clientWidth;
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(handleResize).observe(stageEl);
    } else {
      window.addEventListener('resize', handleResize);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(function (entries) {
        var e = entries && entries[0];
        inView = Boolean(e && e.isIntersecting);
        if (inView) { if (markers.length && !reducedMotion) scheduleDraw(); else drawStaticOnce(); }
      }, { threshold: 0.02 }).observe(stageEl);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && inView) {
        if (markers.length && !reducedMotion) scheduleDraw(); else drawStaticOnce();
      }
    });

    render(lastFeed || {}, lastLang);
  }

  window.PizcaDotMap = { render: render };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
