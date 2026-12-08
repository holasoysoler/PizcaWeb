/* ============================================================================
   pizca.sec — assets/js/sdr-core.js
   Pure SDR math, extracted from sdr.js so it can be imported and tested.
   No DOM, no side effects. Behavior is byte-for-byte identical to the
   inlined versions it came from.
   ========================================================================== */

/* --------------------------------------------------------------- colormap */
export var CMAP = [
  [0.00, [2, 6, 23]],       // #020617
  [0.18, [8, 47, 73]],      // #082F49
  [0.42, [14, 116, 144]],   // #0E7490
  [0.66, [45, 212, 191]],   // #2DD4BF
  [0.84, [250, 204, 21]],   // #FACC15
  [1.00, [255, 247, 237]]   // #FFF7ED
];

export function colormap(v) {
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

/* --------------------------------------------------------------- normalize */
export function norm(db) {
  return Math.max(0, Math.min(1, (db + 120) / 90));
}

/* ------------------------------------------------------------------ demo */
export var SIGNALS = [
  { f: 401.550, bw: 0.14, h: 46, kind: "wfm" },
  { f: 402.000, bw: 0.0015, h: 30, kind: "cw" },
  { f: 402.245, bw: 0.001, h: 26, kind: "cw" },
  { f: 402.620, bw: 0.028, h: 40, kind: "dig" },
  { f: 401.780, bw: 0.0008, h: 18, kind: "cw" }
];

export function demoPowerDb(f, t, gain) {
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

/* -------------------------------------------------------------------- FFT */
export function fft(re, im) {
  var n = re.length;
  var j, m;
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

/* ------------------------------------------------------ mode -> passband */
export function passbandWidthHz(mode) {
  return mode === "WFM" ? 200000 : mode === "NFM" ? 12500 : mode === "AM" ? 10000 : 500;
}

/* ------------------------------------------------- freq <-> pixel mapping */
export function freqToX(f, center, span, W) {
  return (f - (center - span / 2)) / span * W;
}

export function xToFreq(x, center, span, W) {
  return (center - span / 2) + (span * x) / W;
}
