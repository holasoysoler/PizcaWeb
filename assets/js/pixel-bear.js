(function () {
  'use strict';

  // Palette indices stored in the virtual pixel buffer.
  var T_INK = 1, T_AMBER = 2, T_HONEY = 3;
  var RGB = [
    [0, 0, 0, 0],
    [0x1d, 0x1b, 0x16, 255],
    [0xd0, 0x7d, 0x1e, 255],
    [0xf5, 0xc5, 0x3b, 255]
  ];

  // Scene is authored in 88x64 coordinates inside a 2px native pixel-art border.
  var SW = 88, SH = 64, OX = 2, OY = 2;
  var W = SW + OX * 2, H = SH + OY * 2, SCALE = 2; // 92x68 virtual -> 184x136 CSS px (integer 2x pixels)
  var BAYER = [[0.125, 0.625], [0.875, 0.375]];

  // Shared pixel bee sprite (8x7 virtual pixels) used around the pot and in the central flight trail.
  function drawBeeSprite(set, bx, by, facingRight, flap) {
    bx = Math.round(bx); by = Math.round(by);
    var dir = facingRight ? 1 : -1;
    function bset(dx, dy, c) { set(bx + dx * dir, by + dy, c); }
    if (flap === 0) {
      bset(-3, -4, T_HONEY); bset(-3, -3, T_HONEY);
      bset(1, -4, T_HONEY); bset(1, -3, T_HONEY);
    } else {
      bset(-4, -3, T_HONEY); bset(-3, -3, T_HONEY);
      bset(1, -3, T_HONEY); bset(2, -3, T_HONEY);
    }
    for (var dx = -4; dx <= 3; dx++) {
      if (dx >= -3 && dx <= 2) { bset(dx, -2, T_INK); bset(dx, 2, T_INK); }
      for (var dy = -1; dy <= 1; dy++) {
        var c;
        if (dx === -4 || dx === 3 || dx === -2 || dx === 1) c = T_INK;
        else if (dx === 2 && dy === -1) c = T_INK;
        else if (dy === 1 && dx !== 2) c = T_AMBER;
        else c = T_HONEY;
        bset(dx, dy, c);
      }
    }
  }

  function mountPixelBear(slot) {
    if (!slot) return;

    clearInterval(slot._pxbTimer);
    slot.textContent = '';

    var card = document.createElement('div');
    card.className = 'pxb-card';
    var inner = document.createElement('div');
    inner.className = 'pxb-in';
    var stage = document.createElement('div');
    stage.className = 'pxb-stage';
    var canvas = document.createElement('canvas');
    canvas.className = 'pxb-cv';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    stage.appendChild(canvas);

    inner.appendChild(stage);
    card.appendChild(inner);
    slot.appendChild(card);

    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    var off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    var octx = off.getContext('2d');
    octx.imageSmoothingEnabled = false;
    var img = octx.createImageData(W, H);
    var buf = new Uint8Array(W * H);

    function set(x, y, c) {
      x = (x | 0) + OX; y = (y | 0) + OY;
      if (x >= OX && x < W - OX && y >= OY && y < H - OY) buf[y * W + x] = c;
    }
    function ditherMix(x, y, colA, colB, t) {
      if (t >= 1) return colB;
      if (t <= 0) return colA;
      return BAYER[(y + OY) & 1][(x + OX) & 1] < t ? colB : colA;
    }
    function ellipse(cx, cy, rx, ry, c) {
      var x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
      var y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
      for (var y = y0; y <= y1; y++) {
        for (var x = x0; x <= x1; x++) {
          var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) set(x, y, c);
        }
      }
    }
    function furEllipse(cx, cy, rx, ry, hiStrength) {
      ellipse(cx, cy, rx + 1, ry + 1, T_INK);
      var hs = hiStrength == null ? 1 : hiStrength;
      var x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
      var y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
      for (var y = y0; y <= y1; y++) {
        for (var x = x0; x <= x1; x++) {
          var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy > 1) continue;
          var light = -dx * 0.52 - dy * 0.62;
          var c = T_AMBER;
          if (light > 0.42) {
            c = ditherMix(x, y, T_AMBER, T_HONEY, Math.min(1, (light - 0.42) * 1.5 * hs));
          } else if (light < -0.32) {
            c = ditherMix(x, y, T_AMBER, T_INK, Math.min(0.72, (-light - 0.32) * 0.9));
          }
          set(x, y, c);
        }
      }
    }
    function thickLine(x0, y0, x1, y1, rInk, rFur) {
      var steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
      var i, t, x, y;
      for (i = 0; i <= steps; i++) {
        t = i / steps;
        ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rInk, rInk, T_INK);
      }
      for (i = 0; i <= steps; i++) {
        t = i / steps;
        x = x0 + (x1 - x0) * t;
        y = y0 + (y1 - y0) * t;
        ellipse(x - 0.3, y - 0.4, rFur, rFur, T_AMBER);
      }
    }
    function quadArm(x0, y0, cx, cy, x1, y1, rInk, rFur) {
      var steps = 22, i, t, u, x, y;
      for (i = 0; i <= steps; i++) {
        t = i / steps; u = 1 - t;
        x = u * u * x0 + 2 * u * t * cx + t * t * x1;
        y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        ellipse(x, y, rInk, rInk, T_INK);
      }
      for (i = 0; i <= steps; i++) {
        t = i / steps; u = 1 - t;
        x = u * u * x0 + 2 * u * t * cx + t * t * x1;
        y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        ellipse(x - 0.25, y - 0.35, rFur, rFur, T_AMBER);
      }
    }

    var POT_CX = 39;
    var POT_HW = [
      7.5, 8.5, 8, 8.5, 10, 11, 11.5, 11.5, 11.5, 11.5, 11.5, 11.5,
      11, 10.5, 9.5, 9, 8, 7.5, 7, 6.5
    ]; // y = 33..52
    function potHalfWidth(y) {
      var i = y - 33;
      return (i < 0 || i >= POT_HW.length) ? -1 : POT_HW[i];
    }
    function drawPotBody() {
      var x, y, hw, dx, ddx, yy, xx, c;
      for (y = 32; y <= 53; y++) {
        for (x = 25; x <= 53; x++) {
          dx = Math.abs(x + 0.5 - POT_CX);
          hw = Math.max(potHalfWidth(y), potHalfWidth(y - 1), potHalfWidth(y + 1));
          if (hw < 0) continue;
          if (y === 32 || y === 53) hw -= 0.5;
          if (dx <= hw + 1.1) set(x, y, T_INK);
        }
      }
      for (yy = 33; yy <= 52; yy++) {
        var w = potHalfWidth(yy);
        for (xx = 25; xx <= 53; xx++) {
          ddx = xx + 0.5 - POT_CX;
          if (Math.abs(ddx) > w) continue;
          c = T_AMBER;
          if (ddx > 4) c = ditherMix(xx, yy, T_AMBER, T_INK, (ddx - 4) / 8);
          else if (ddx < -7) c = ditherMix(xx, yy, T_AMBER, T_HONEY, 0.45);
          else if (yy > 47) c = ditherMix(xx, yy, T_AMBER, T_INK, (yy - 47) * 0.12);
          set(xx, yy, c);
        }
      }
    }
    function honeyDrip(cx, yTop, yBot) {
      for (var y = Math.floor(yTop); y <= Math.ceil(yBot); y++) {
        var half = y > yBot - 1.2 ? 0.6 : 1.3;
        for (var x = Math.floor(cx - 2); x <= Math.ceil(cx + 2); x++) {
          if (Math.abs(x + 0.5 - cx) <= half) set(x, y, T_HONEY);
        }
      }
    }
    function drawHoneyOverflow() {
      ellipse(34, 33.5, 5, 3.6, T_HONEY);
      ellipse(40, 32.5, 5.5, 3.8, T_HONEY);
      ellipse(45.5, 33.5, 4.5, 3.4, T_HONEY);
      for (var yy = 33; yy <= 36; yy++) {
        var hw = potHalfWidth(yy);
        for (var xx = 27; xx <= 51; xx++) {
          if (Math.abs(xx + 0.5 - POT_CX) <= hw - (yy === 33 ? 1.5 : 0.8)) set(xx, yy, T_HONEY);
        }
      }
      honeyDrip(33, 35, 43.5);
      honeyDrip(38.5, 36, 40.5);
      honeyDrip(45, 35, 41.5);
      set(32, 42, T_AMBER); set(32, 43, T_AMBER);
      set(39, 40, T_AMBER); set(48, 38, T_AMBER);
      set(34, 31, T_HONEY); set(41, 31, T_HONEY);
    }
    function drawHeartOnPot(cx, cy) {
      var art = ['11011', '11111', '11111', '01110', '00100'];
      for (var y = 0; y < 5; y++) {
        for (var x = 0; x < 5; x++) {
          if (art[y].charAt(x) === '1') set(cx - 2 + x, cy - 2 + y, T_INK);
        }
      }
      set(cx - 1, cy - 1, T_AMBER);
    }
    function drawPaw(cx, cy, r, toeDir) {
      ellipse(cx, cy, r + 0.9, r + 0.7, T_INK);
      ellipse(cx - 0.3, cy - 0.4, r - 0.4, r - 0.7, T_AMBER);
      ellipse(cx - 1, cy - 1.3, r - 2.0, r - 2.3, T_HONEY);
      ellipse(cx - 0.3, cy - 0.4, r - 0.7, r - 1.0, T_AMBER);
      set(cx + toeDir * 1, cy - 1, T_INK);
      set(cx + toeDir * 2, cy, T_INK);
      set(cx + toeDir * 1, cy + 1, T_INK);
    }

    function drawSparkle(x, y, phase) {
      if (phase === 0) {
        set(x, y, T_HONEY);
      } else if (phase === 1) {
        set(x, y, T_HONEY); set(x - 1, y, T_HONEY); set(x + 1, y, T_HONEY);
        set(x, y - 1, T_HONEY); set(x, y + 1, T_HONEY);
      } else {
        set(x, y, T_AMBER);
        set(x - 1, y, T_HONEY); set(x + 1, y, T_HONEY);
        set(x, y - 1, T_HONEY); set(x, y + 1, T_HONEY);
        set(x - 2, y, T_HONEY); set(x + 2, y, T_HONEY);
        set(x, y - 2, T_HONEY); set(x, y + 2, T_HONEY);
      }
    }

    function clearBuffer() {
      buf.fill(0);
    }

    function drawScene(t) {
      clearBuffer();

      // Warm pixel-dithered honey/lantern glow behind the bear.
      for (var gy = 0; gy < SH; gy++) {
        for (var gx = 0; gx < SW; gx++) {
          var dx = (gx - 40) / 42, dy = (gy - 33) / 34;
          var r = Math.sqrt(dx * dx + dy * dy);
          if (r < 1.08) {
            var density = Math.pow(1 - r / 1.08, 1.7) * 0.46;
            if (BAYER[(gy + OY) & 1][(gx + OX) & 1] < density) set(gx, gy, T_AMBER);
          }
        }
      }

      // Ground shadow & grass tufts.
      for (var sx = 8; sx <= 70; sx++) {
        for (var sy = 58; sy <= 62; sy++) {
          var sdx = (sx - 39) / 31, sdy = (sy - 60) / 3;
          if (sdx * sdx + sdy * sdy <= 1 && BAYER[(sy + OY) & 1][(sx + OX) & 1] < 0.5) set(sx, sy, T_INK);
        }
      }
      var tufts = [6, 12, 16, 63, 68, 74, 80];
      for (var ti = 0; ti < tufts.length; ti++) {
        var tx = tufts[ti];
        set(tx, 60, T_AMBER); set(tx + 1, 60, T_AMBER);
        set(tx - 1, 59, T_AMBER); set(tx, 59, T_HONEY); set(tx + 1, 59, T_AMBER); set(tx + 2, 59, T_AMBER);
        set(tx, 58, T_AMBER); set(tx + 2, 58, T_AMBER);
      }
      // Tiny pixel wildflowers.
      set(10, 57, T_HONEY); set(10, 55, T_HONEY); set(9, 56, T_HONEY); set(11, 56, T_HONEY); set(10, 56, T_AMBER);
      set(75, 56, T_HONEY); set(75, 54, T_HONEY); set(74, 55, T_HONEY); set(76, 55, T_HONEY); set(75, 55, T_AMBER);

      // Far (left) ear base + both outer ear rings before head.
      furEllipse(25, 9, 5.5, 5.2, 0.85);
      furEllipse(51, 8, 5.5, 5.2, 0.95);
      // Chubby body.
      furEllipse(36, 44, 17, 13.5, 0.7);
      // Sitting feet with paw pads + toe beans.
      furEllipse(23, 54, 7, 5.5, 0.6);
      ellipse(22, 55, 3.6, 2.6, T_INK);
      set(19, 51, T_INK); set(22, 50, T_INK); set(25, 51, T_INK);
      furEllipse(52, 54, 7.5, 5.5, 0.6);
      ellipse(52.5, 55, 3.8, 2.6, T_INK);
      set(49, 51, T_INK); set(52, 50, T_INK); set(56, 51, T_INK);

      // Left shoulder/arm behind pot.
      thickLine(23, 33, 29, 41, 4.3, 3.0);

      // Head.
      furEllipse(38, 20.5, 14.5, 12, 1.05);
      // Inner ears nestled above head crown.
      ellipse(25, 8, 2, 1.9, T_INK);
      set(24, 9, T_AMBER); set(25, 9, T_AMBER);
      ellipse(51, 7.5, 2, 1.9, T_INK);
      set(50, 9, T_AMBER); set(51, 9, T_AMBER);

      // Cheek accent dither.
      set(28, 23, T_HONEY); set(29, 24, T_HONEY); set(28, 24, T_AMBER);
      // Lighter muzzle patch offset right for 3/4 view.
      for (var my = 19; my <= 32; my++) {
        for (var mx = 33; mx <= 53; mx++) {
          var mdx = (mx + 0.5 - 43) / 8.5, mdy = (my + 0.5 - 25.5) / 5.8;
          var e = mdx * mdx + mdy * mdy;
          if (e <= 1) {
            set(mx, my, (e > 0.66 || my > 28) ? ditherMix(mx, my, T_HONEY, T_AMBER, 0.5) : T_HONEY);
          }
        }
      }
      // Happy closed-eye arcs widely spaced above muzzle.
      set(32, 18, T_INK); set(33, 17, T_INK); set(34, 17, T_INK); set(35, 18, T_INK);
      set(46, 18, T_INK); set(47, 17, T_INK); set(48, 17, T_INK); set(49, 18, T_INK);
      // Small shiny bear nose tapering into philtrum.
      set(41, 20, T_INK); set(42, 20, T_HONEY); set(43, 20, T_INK); set(44, 20, T_INK); set(45, 20, T_INK);
      set(42, 21, T_INK); set(43, 21, T_INK); set(44, 21, T_INK);
      set(43, 22, T_INK);
      // Smile + tiny honey smudge on cheek corner.
      set(43, 23, T_INK);
      set(41, 24, T_INK); set(42, 25, T_INK); set(43, 25, T_INK); set(44, 25, T_INK); set(45, 24, T_INK);
      set(47, 25, T_HONEY); set(48, 25, T_HONEY); set(48, 26, T_HONEY);

      // Honey pot + overflow + heart emblem.
      drawPotBody();
      drawHoneyOverflow();
      drawHeartOnPot(37, 47);

      // Curved chubby arms hugging pot + paws gripping sides.
      quadArm(52, 31, 60, 36, 49, 41.5, 4.2, 2.9);
      drawPaw(29, 41, 3.8, 1);
      drawPaw(48, 41.5, 4.0, -1);

      // Occasional honey drip falling 3-4px per frame from front lip.
      var phase = t % 44;
      var dxDrip = 42, baseY = 39;
      if (phase < 4) {
        set(dxDrip, baseY + 1, T_HONEY);
        if (phase >= 2) set(dxDrip, baseY + 2, T_HONEY);
      } else if (phase < 8) {
        var dropY = [43, 47, 50][phase - 4];
        set(dxDrip, dropY, T_HONEY); set(dxDrip, dropY - 1, T_HONEY); set(dxDrip, dropY - 2, T_HONEY);
        set(dxDrip + 1, dropY, T_AMBER);
        if (phase - 4 === 2) {
          set(dxDrip - 1, 51, T_HONEY); set(dxDrip + 1, 51, T_HONEY);
        }
      }

      // Twinkling sparkles around honey.
      var sp = [[24, 33, 0], [57, 26, 7], [62, 35, 11]];
      for (var si = 0; si < sp.length; si++) {
        var ph = (t + sp[si][2]) % 20;
        if (ph === 0 || ph === 5) drawSparkle(sp[si][0], sp[si][1], 0);
        else if (ph === 1 || ph === 4) drawSparkle(sp[si][0], sp[si][1], 1);
        else if (ph === 2 || ph === 3) drawSparkle(sp[si][0], sp[si][1], 2);
      }

      // 4 pixel bees on small stepped loops around the pot.
      var bees = [
        { bx: 71, by: 22, ax: 4, ay: 4, sx: 0.23, sy: 0.46, p: 0 },
        { bx: 11, by: 27, ax: 3.5, ay: 5, sx: 0.19, sy: 0.31, p: 2 },
        { bx: 71, by: 7, ax: 4, ay: 2, sx: 0.17, sy: 0.34, p: 4 },
        { bx: 70, by: 46, ax: 3.5, ay: 5, sx: 0.21, sy: 0.42, p: 1 }
      ];
      for (var bi = 0; bi < bees.length; bi++) {
        var b = bees[bi];
        var tt = t + b.p * 7;
        var x = b.bx + b.ax * Math.cos(tt * b.sx);
        var y = b.by + b.ay * Math.sin(tt * b.sy);
        var xp = b.bx + b.ax * Math.cos((tt - 1) * b.sx);
        drawBeeSprite(set, x, y, x >= xp, (t + bi) & 1);
      }

      var data = img.data;
      for (var i = 0, j = 0; i < W * H; i++, j += 4) {
        var rgba = RGB[buf[i]];
        data[j] = rgba[0]; data[j + 1] = rgba[1]; data[j + 2] = rgba[2]; data[j + 3] = rgba[3];
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(off, 0, 0, W, H, 0, 0, W * SCALE, H * SCALE);
    }

    var tick = 0;
    drawScene(tick);

    function loopFn() {
      if (document.hidden) return;
      tick++;
      drawScene(tick);
    }
    var reduceMotion = false;
    try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (!reduceMotion) slot._pxbTimer = setInterval(loopFn, 128);

    var onVis = function () {
      if (document.hidden) {
        clearInterval(slot._pxbTimer);
        slot._pxbTimer = null;
      } else if (!slot._pxbTimer && card.isConnected) {
        slot._pxbTimer = setInterval(loopFn, 128);
      }
    };
    if (!reduceMotion) document.addEventListener('visibilitychange', onVis);
  }

  // Odd-numbered bee swarm (5 bees). Normally they glide along an S-curve in the middle gap;
  // every CYCLE seconds they scatter across the whole hero (allowed to fly over text blocks)
  // and then smoothly return to their formation spots. Rendered above text (z-index) with
  // pointer-events: none and integer 2x pixel grid matching the bear.
  function mountBeeTrail(hero) {
    var canvas = document.createElement('canvas');
    canvas.className = 'pxb-trail-cv';
    canvas.setAttribute('aria-hidden', 'true');
    hero.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var off = document.createElement('canvas');
    var octx = off.getContext('2d');
    var img = null, buf = null;
    var vw = 0, vh = 0, clock = 0, rafId = null, lastMs = 0;

    // Timeline within a 12 s cycle: calm 0-4.2s, scatter 4.2-6.1s, wander 6.1-9.2s, return 9.2-12.0s.
    var CYCLE = 12, T_SCATTER = 4.2, T_WANDER = 6.1, T_RETURN = 9.2;
    var uBase = [0.08, 0.26, 0.45, 0.64, 0.83];
    var cp = { p0: { x: 10, y: 40 }, p1: { x: 40, y: 4 }, p2: { x: 100, y: 120 }, p3: { x: 180, y: 90 } };
    var pts = [], cumLen = [], totalLen = 0;
    var bees = [];
    // Five dispersal sectors spread across the whole hero (including over title and paragraph).
    var SECTORS = [
      [0.03, 0.25, 0.12, 0.52],  // over H1 title lines
      [0.04, 0.26, 0.56, 0.88],  // over paragraph body
      [0.26, 0.50, 0.05, 0.40],  // upper-middle air
      [0.22, 0.48, 0.62, 0.90],  // lower-middle over sync line
      [0.52, 0.80, 0.06, 0.34]   // upper-right air above stats
    ];

    for (var i = 0; i < 5; i++) {
      bees.push({ x: 0, y: 0, vx: 0, vy: 0, facing: true, tx: 0, ty: 0, nextWp: 0, inited: false, hist: [] });
    }

    function bezier(u) {
      var p0 = cp.p0, p1 = cp.p1, p2 = cp.p2, p3 = cp.p3, iu = 1 - u;
      return {
        x: iu * iu * iu * p0.x + 3 * iu * iu * u * p1.x + 3 * iu * u * u * p2.x + u * u * u * p3.x,
        y: iu * iu * iu * p0.y + 3 * iu * iu * u * p1.y + 3 * iu * u * u * p2.y + u * u * u * p3.y
      };
    }

    function buildPath() {
      pts = []; cumLen = [0]; totalLen = 0;
      var N = 120, prev = bezier(0);
      pts.push(prev);
      for (var k = 1; k <= N; k++) {
        var p = bezier(k / N);
        totalLen += Math.hypot(p.x - prev.x, p.y - prev.y);
        pts.push(p); cumLen.push(totalLen);
        prev = p;
      }
    }

    function pointAtLength(s) {
      if (s <= 0) return pts[0];
      if (s >= totalLen) return pts[pts.length - 1];
      var lo = 0, hi = cumLen.length - 1;
      while (lo < hi) {
        var mid = (lo + hi) >> 1;
        if (cumLen[mid] < s) lo = mid + 1; else hi = mid;
      }
      var k = Math.max(1, lo), span = cumLen[k] - cumLen[k - 1] || 1;
      var f = (s - cumLen[k - 1]) / span;
      return { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f };
    }

    // Formation target for bee bi at time seconds (virtual px, identical to calm formation position).
    function formationPos(bi, secs) {
      var u = uBase[bi] + Math.cos(secs * 2.26 + bi * 1.7) * 0.008;
      var p = pointAtLength(u * totalLen);
      return { x: p.x, y: p.y + Math.sin(secs * 9.5 + bi * 2.1) * 2.2, facing: true };
    }

    function pickWaypoint(bi, cycleIdx, minDist) {
      var b = bees[bi];
      var sector = SECTORS[(bi + cycleIdx * 2) % SECTORS.length];
      var bestX = b.tx, bestY = b.ty;
      for (var tries = 0; tries < 12; tries++) {
        var x = Math.max(16, Math.min(vw - 16, (sector[0] + Math.random() * (sector[1] - sector[0])) * vw));
        var y = Math.max(14, Math.min(vh - 14, (sector[2] + Math.random() * (sector[3] - sector[2])) * vh));
        bestX = x; bestY = y;
        if (Math.hypot(x - b.x, y - b.y) >= (minDist || 40)) break;
      }
      b.tx = bestX; b.ty = bestY;
    }

    function smooth01(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }

    function formationWeight(cycleT) {
      if (cycleT < T_SCATTER) return 1;
      if (cycleT < T_SCATTER + 0.9) return 1 - smooth01((cycleT - T_SCATTER) / 0.9);
      if (cycleT < T_RETURN - 0.3) return 0;
      return smooth01((cycleT - (T_RETURN - 0.3)) / (CYCLE - (T_RETURN - 0.3)));
    }

    function applyLayout() {
      if (window.innerWidth <= 1120) { canvas.style.display = 'none'; return; }
      var h1 = document.getElementById('heroTitle');
      var sub = hero.querySelector('.hero-sub');
      var kicker = hero.querySelector('.kicker');
      var col = hero.querySelector('.hero-bear-col');
      var stats = hero.querySelector('.hero-stats');
      if (!h1 || !sub || !col || !stats) return;

      function maxInkRight(el) {
        var r = document.createRange(); r.selectNodeContents(el);
        var rs = r.getClientRects(), m = 0;
        for (var k = 0; k < rs.length; k++) if (rs[k].width > 1) m = Math.max(m, rs[k].right);
        return m || el.getBoundingClientRect().right;
      }
      var hr = hero.getBoundingClientRect();
      var textRight = Math.max(maxInkRight(h1), maxInkRight(sub));
      var statsRect = stats.getBoundingClientRect();
      var bearCv = col.querySelector('canvas');
      var bearRect = bearCv ? bearCv.getBoundingClientRect() : col.getBoundingClientRect();

      // Full-hero overlay so bees can fly freely over text blocks during dispersal.
      var newVw = Math.ceil(hr.width / SCALE), newVh = Math.ceil(hr.height / SCALE);
      var zoneLeft = (textRight + 24 - (hr.left + hero.clientLeft)) / SCALE;
      var zoneRight = (bearRect.left - 26 - (hr.left + hero.clientLeft)) / SCALE;
      var zoneTop = (kicker ? kicker.getBoundingClientRect().top - 4 : hr.top + 10) - (hr.top + hero.clientTop);
      var zoneBottom = Math.min(hr.bottom - hr.top - 14, (bearRect.bottom + 10) - (hr.top + hero.clientTop));
      var zt = zoneTop / SCALE, zb = zoneBottom / SCALE;

      if (zoneRight - zoneLeft < 210 * 0.5 || zb - zt < 70) {
        canvas.style.display = 'none';
        return;
      }

      canvas.style.display = 'block';
      canvas.style.left = '0px';
      canvas.style.top = '0px';
      canvas.style.width = (newVw * SCALE) + 'px';
      canvas.style.height = (newVh * SCALE) + 'px';
      canvas.width = newVw; canvas.height = newVh;
      vw = newVw; vh = newVh;
      off.width = vw; off.height = vh;
      octx.imageSmoothingEnabled = false;
      ctx.imageSmoothingEnabled = false;
      img = octx.createImageData(vw, vh);
      buf = new Uint8Array(vw * vh);

      var sxLimit = ((statsRect.left - (hr.left + hero.clientLeft)) / SCALE) - 11 - zoneLeft;
      var statsBotRel = (((statsRect.bottom - (hr.top + hero.clientTop)) / SCALE) + 7) - zt;
      var cw = zoneRight - zoneLeft, ch = zb - zt;
      cp = {
        p0: { x: zoneLeft + 10, y: zt + ch * 0.34 },
        p1: { x: zoneLeft + cw * 0.24, y: zt + 3 },
        p2: { x: zoneLeft + Math.max(cw * 0.36, sxLimit * 0.82), y: zt + ch - 6 },
        p3: { x: zoneLeft + cw - 8, y: ((bearRect.top + bearRect.height * 0.52 - (hr.top + hero.clientTop)) / SCALE) }
      };
      for (var iter = 0; iter < 24; iter++) {
        var crossY = Infinity;
        for (var uu = 0; uu <= 1.0001; uu += 0.01) {
          var bp = bezier(uu);
          if (bp.x >= zoneLeft + sxLimit && bp.y < crossY) crossY = bp.y;
        }
        if (crossY >= zt + statsBotRel) break;
        cp.p2.x = Math.max(zoneLeft + cw * 0.24, cp.p2.x - 5);
        cp.p1.y = Math.max(zt + 2, cp.p1.y - 1);
      }
      buildPath();

      for (var bi = 0; bi < bees.length; bi++) {
        if (!bees[bi].inited || reduceMotion) {
          var fp = formationPos(bi, clock);
          bees[bi].x = fp.x; bees[bi].y = fp.y; bees[bi].vx = 0; bees[bi].vy = 0;
          bees[bi].facing = true; bees[bi].hist = []; bees[bi].inited = true;
        }
      }
      render();
    }

    function render() {
      if (canvas.style.display === 'none' || !buf) return;
      var cycleT = clock % CYCLE;
      var fw = formationWeight(cycleT);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Static S-curve trail (visible in calm formation, fades smoothly out during dispersal).
      if (fw > 0.01) {
        ctx.fillStyle = 'rgba(240, 197, 59, ' + (0.45 * fw).toFixed(3) + ')';
        for (var s = 4; s < totalLen - 4; s += 4.5) {
          var dp = pointAtLength(s);
          ctx.fillRect(Math.round(dp.x), Math.round(dp.y), 1, 1);
        }
      }

      // Per-bee dotted wake during free flight over the hero.
      var wakeAlpha = (1 - fw) * 0.5;
      if (wakeAlpha > 0.03) {
        for (var wi = 0; wi < bees.length; wi++) {
          var hist = bees[wi].hist;
          if (hist.length > 1) {
            ctx.fillStyle = 'rgba(240, 197, 59, ' + (wakeAlpha * 0.6).toFixed(3) + ')';
            for (var hi = 0; hi < hist.length; hi += 2) ctx.fillRect(hist[hi].x, hist[hi].y, 1, 1);
            ctx.fillStyle = 'rgba(240, 197, 59, ' + Math.min(0.65, wakeAlpha + 0.12).toFixed(3) + ')';
            var lastP = hist[hist.length - 1];
            ctx.fillRect(lastP.x, lastP.y, 1, 1);
          }
        }
      }

      buf.fill(0);
      function set(x, y, c) {
        x = x | 0; y = y | 0;
        if (x >= 0 && x < vw && y >= 0 && y < vh) buf[y * vw + x] = c;
      }
      var flapTick = cycleT < T_SCATTER || cycleT >= CYCLE - 0.3 ? Math.floor(clock * 8) : Math.floor(clock * 22);
      for (var bi = 0; bi < bees.length; bi++) {
        var b = bees[bi];
        drawBeeSprite(set, b.x, b.y, b.facing, (flapTick + bi) & 1);
      }

      var data = img.data;
      for (var i = 0, j = 0; i < vw * vh; i++, j += 4) {
        var rgba = RGB[buf[i]];
        data[j] = rgba[0]; data[j + 1] = rgba[1]; data[j + 2] = rgba[2]; data[j + 3] = rgba[3];
      }
      octx.putImageData(img, 0, 0);
      ctx.drawImage(off, 0, 0, vw, vh, 0, 0, canvas.width, canvas.height);
    }

    function step(ms) {
      if (rafId === null) return;
      var dt = lastMs ? Math.min(0.05, Math.max(0.001, (ms - lastMs) / 1000)) : 0.016;
      lastMs = ms;
      clock += dt;
      rafId = requestAnimationFrame(step);
      if (canvas.style.display === 'none') return;

      var prevCycleT = (clock - dt) % CYCLE;
      var cycleT = clock % CYCLE;
      var cycleIdx = Math.floor(clock / CYCLE);

      for (var bi = 0; bi < bees.length; bi++) {
        var b = bees[bi];
        var target = null, k = 50, d = 13, wobbleAmp = 0, facingFromCurve = false;

        if (cycleT < T_SCATTER) {
          // Calm formation on S-curve.
          target = formationPos(bi, clock);
          k = 60; d = 14; wobbleAmp = 0;
          b.tx = target.x; b.ty = target.y;
          facingFromCurve = true;
        } else if (cycleT < T_RETURN) {
          // Scatter & wander freely across the whole hero (can fly over text blocks).
          if (prevCycleT < T_SCATTER) {
            // Just triggered dispersal: burst outward in distinct directions.
            b.tx = 0; b.ty = 0; b.nextWp = clock + 1.0 + bi * 0.16;
            pickWaypoint(bi, cycleIdx, 90);
            b.hist = [{ x: Math.round(b.x), y: Math.round(b.y) }];
          }
          if (clock >= b.nextWp || Math.hypot(b.tx - b.x, b.ty - b.y) < 14) {
            pickWaypoint(bi, cycleIdx, 60);
            b.nextWp = clock + 1.15 + Math.random() * 0.55;
          }
          target = { x: b.tx, y: b.ty };
          var scat = cycleT < T_WANDER;
          k = scat ? 30 : 16;
          d = scat ? 7.2 : 5.6;
          wobbleAmp = scat ? 4.5 : 3.2;
        } else {
          // Return smoothly to formation position on curve.
          target = formationPos(bi, clock);
          k = 52; d = 13; wobbleAmp = 0.4 * (1 - (cycleT - T_RETURN) / (CYCLE - T_RETURN));
          b.tx = target.x; b.ty = target.y;
          facingFromCurve = false;
        }

        var wx = wobbleAmp * Math.sin(clock * 6.3 + bi * 1.9);
        var wy = wobbleAmp * Math.cos(clock * 5.1 + bi * 2.7);
        b.vx += ((target.x + wx - b.x) * k - b.vx * d) * dt;
        b.vy += ((target.y + wy - b.y) * k - b.vy * d) * dt;
        b.x = Math.max(8, Math.min(vw - 8, b.x + b.vx * dt));
        b.y = Math.max(8, Math.min(vh - 8, b.y + b.vy * dt));

        // Direction with hysteresis to avoid sprite flicker when hovering vertically.
        if (facingFromCurve) b.facing = true;
        else if (b.vx > 0.9) b.facing = true;
        else if (b.vx < -0.9) b.facing = false;

        if (cycleT >= T_SCATTER && cycleT < T_RETURN - 0.5) {
          var last = b.hist.length ? b.hist[b.hist.length - 1] : null;
          if (!last || Math.hypot(Math.round(b.x) - last.x, Math.round(b.y) - last.y) >= 2.4) {
            b.hist.push({ x: Math.round(b.x), y: Math.round(b.y) });
            if (b.hist.length > 16) b.hist.shift();
          }
        } else if (b.hist.length) {
          b.hist.length = 0;
        }
      }
      render();
    }

    var reduceMotion = false;
    try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

    function startLoop() {
      if (reduceMotion || rafId !== null || document.hidden) return;
      lastMs = 0;
      rafId = requestAnimationFrame(step);
    }
    function stopLoop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      lastMs = 0;
    }

    applyLayout();
    startLoop();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop(); else startLoop();
    });

    var rt = null;
    function scheduleLayout() {
      clearTimeout(rt);
      rt = setTimeout(applyLayout, 60);
    }
    window.addEventListener('resize', scheduleLayout);
    window.addEventListener('load', scheduleLayout);
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#langToggle')) setTimeout(applyLayout, 80);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(applyLayout, 20); });
  }

  var el = document.getElementById('heroBear');
  if (el) mountPixelBear(el);
  var heroEl = document.querySelector('.hero');
  if (heroEl && el) mountBeeTrail(heroEl);
})();
