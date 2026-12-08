/* ============================================================================
   This oracle owns the SDR math in assets/js/sdr-core.js: the pure functions
   that turn a power level into a color and a frequency into a pixel, the
   hand-written radix-2 FFT, the demo-signal power curve, and the mode-to-
   passband table. It maintains the promise that these functions do exactly
   what the analyzer's README and SPEC describe, checked on the values they
   return.

   colormap(0)                    // → [2,6,23]   — the documented navy
   colormap(1)                    // → [255,247,237] — the documented white
   norm(-120)                     // → 0
   norm(-30)                      // → 1
   fft(x)                         // → energy conserved: Σ|X|² == N·Σ|x|²
   demoPowerDb(f,t,g) - demoPowerDb(f,t,0)  // → g  — gain is a pure offset
   passbandWidthHz("WFM")         // → 200000
   xToFreq(freqToX(f))            // → f  — tuning round-trips

   The hook is the hand-written FFT: a radix-2 DFT is easy to get wrong in the
   bit-reversal or the butterfly, and the bug only shows up as a smeared
   spectrum, not a crash. Parseval is the one relation that holds for every
   signal and is cheap to check.

   The mechanism has three parts. The colormap is six documented stops with
   linear ramps between them, so any point between stops is a weighted blend of
   its two neighbours. The normalizer maps a dB level into that 0…1 space by a
   fixed offset and scale, clamped at both ends. The tuning maps a frequency to
   a pixel with a linear scale, and the click handler must invert it exactly.

   The laws, each "for every …":
   - For every finite v, colormap(v) clamps into [0,1] and returns the linear
     interpolation of the six documented stops.
   - For every finite db, norm(db) is a number in [0,1].
   - For every finite db1 ≤ db2, norm(db1) ≤ norm(db2).
   - For every power-of-two length N, the FFT conserves energy.
   - For every f, t and gain, demoPowerDb adds gain exactly.
   - passbandWidthHz returns the documented table.
   - For every f, center, span>0 and W>0, tuning round-trips.

   The model is independent: the six colors are transcribed from the README,
   not read from production's CMAP array, and the FFT and tuning laws are
   relations the model predicts without calling production's algorithm.

   Limits: NaN is not a legal input to norm or colormap (nothing decides its
   behavior — an open design question). The FFT is only promised for
   power-of-two lengths, which is all the page passes. Tuning assumes span>0
   and W>0, which the page holds constant (2.0 and the canvas width).
   ========================================================================== */

import fc from 'fast-check'
import {
  oracleProperty,
  pass,
  violation,
  differs,
} from '@tanstack/oracles'
import {
  colormap,
  norm,
  fft,
  demoPowerDb,
  passbandWidthHz,
  freqToX,
  xToFreq,
} from '../assets/js/sdr-core.js'

/* --- independent reference: the six documented colors, linear blend ------- */
const STOPS = [
  { t: 0.0, c: [2, 6, 23] },
  { t: 0.18, c: [8, 47, 73] },
  { t: 0.42, c: [14, 116, 144] },
  { t: 0.66, c: [45, 212, 191] },
  { t: 0.84, c: [250, 204, 21] },
  { t: 1.0, c: [255, 247, 237] },
]
function refColor(v: number): number[] {
  v = Math.max(0, Math.min(1, v))
  for (let i = 1; i < STOPS.length; i++) {
    if (v <= STOPS[i].t) {
      const a = STOPS[i - 1], b = STOPS[i]
      const f = (v - a.t) / (b.t - a.t)
      return [
        Math.round(a.c[0] + (b.c[0] - a.c[0]) * f),
        Math.round(a.c[1] + (b.c[1] - a.c[1]) * f),
        Math.round(a.c[2] + (b.c[2] - a.c[2]) * f),
      ]
    }
  }
  return STOPS[STOPS.length - 1].c
}

const obs = (o: { checkpoint: string; value: unknown }[], cp: string) =>
  o.find((x) => x.checkpoint === cp)!.value

/* -------------------------------------------------------------------------- */
/* colormap: clamps and interpolates the documented palette                   */
oracleProperty({
  id: 'sdr-colormap-palette',
  law: {
    statement:
      'For every finite v, colormap(v) clamps into [0,1] and returns the linear ' +
      'interpolation of the six documented stops #020617, #082F49, #0E7490, ' +
      '#2DD4BF, #FACC15, #FFF7ED at 0, 0.18, 0.42, 0.66, 0.84, 1.',
    authority: 'README "colormap" palette (six colors) and SPEC analyzer',
    limits: 'NaN is not a legal input; its behavior is an open design question.',
  },
  histories: {
    arbitrary: fc.double({ noNaN: true, noDefaultInfinity: true, min: -10, max: 10 }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: (v: number) => refColor(v),
  driver: (v: number, observe: (cp: string, val: unknown) => void) => {
    observe('color', colormap(v))
  },
  check: (_v, observations, expected) => {
    const actual = obs(observations, 'color')
    return differs('color', 'colormap-palette', actual, expected) ?? pass
  },
  owns: ['assets/js/sdr-core.js#colormap'],
})

/* norm: stays in [0,1] for every finite dB                                  */
oracleProperty({
  id: 'sdr-norm-range',
  law: {
    statement: 'For every finite db, norm(db) is a number in [0,1].',
    authority: 'norm feeds the colormap, which expects a level in 0..1 (SPEC)',
    limits: 'NaN is not a legal input; its behavior is an open design question.',
  },
  histories: {
    arbitrary: fc.double({ noNaN: true, noDefaultInfinity: true, min: -1e6, max: 1e6 }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: () => null,
  driver: (db: number, observe: (cp: string, val: unknown) => void) => {
    observe('n', norm(db))
  },
  check: (_db, observations) => {
    const v = obs(observations, 'n') as number
    return typeof v === 'number' && v >= 0 && v <= 1
      ? pass
      : violation('n', 'norm(db) escaped [0,1]', 'norm-range', {
          actual: v,
          expected: 'a number in [0,1]',
        })
  },
  owns: ['assets/js/sdr-core.js#norm'],
})

/* norm: never decreases                                                      */
oracleProperty({
  id: 'sdr-norm-monotone',
  law: {
    statement: 'For every finite db1 ≤ db2, norm(db1) ≤ norm(db2).',
    authority: 'a normalized level must not fall as raw dB rises (SPEC)',
    limits: 'NaN is not a legal input; its behavior is an open design question.',
  },
  histories: {
    arbitrary: fc.record({
      db1: fc.double({ noNaN: true, noDefaultInfinity: true, min: -1e6, max: 1e6 }),
      step: fc.double({ noNaN: true, noDefaultInfinity: true, min: 0, max: 1e6 }),
    }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: () => null,
  driver: (
    h: { db1: number; step: number },
    observe: (cp: string, val: unknown) => void,
  ) => {
    observe('a', norm(h.db1))
    observe('b', norm(h.db1 + h.step))
  },
  check: (_h, observations) => {
    const a = obs(observations, 'a') as number
    const b = obs(observations, 'b') as number
    return a <= b
      ? pass
      : violation('b', 'norm is not non-decreasing', 'norm-monotone', {
          actual: b,
          expected: `>= ${a}`,
        })
  },
  owns: ['assets/js/sdr-core.js#norm'],
})

/* fft: Parseval (energy conservation) for power-of-two lengths               */
oracleProperty({
  id: 'sdr-fft-parseval',
  law: {
    statement:
      'For every signal of power-of-two length N, the FFT conserves energy: ' +
      'Σ|X[k]|² == N·Σ|x[n]|².',
    authority: 'Parseval theorem — the defining property of a correct DFT',
    limits: 'Power-of-two lengths only, which is all the page passes (2048).',
  },
  histories: {
    arbitrary: fc.record({
      re: fc.array(fc.double({ noNaN: true, noDefaultInfinity: true, min: -10, max: 10 }), { minLength: 256, maxLength: 256 }),
      im: fc.array(fc.double({ noNaN: true, noDefaultInfinity: true, min: -10, max: 10 }), { minLength: 256, maxLength: 256 }),
    }),
    runs: 100,
    fixedSeeds: [1, 2, 3],
  },
  model: (sig: { re: number[]; im: number[] }) => {
    const n = sig.re.length
    let energy = 0
    for (let i = 0; i < n; i++) energy += sig.re[i] ** 2 + sig.im[i] ** 2
    return n * energy
  },
  driver: (sig: { re: number[]; im: number[] }, observe: (cp: string, val: unknown) => void) => {
    const re = new Float64Array(sig.re)
    const im = new Float64Array(sig.im)
    fft(re, im)
    let out = 0
    for (let i = 0; i < re.length; i++) out += re[i] ** 2 + im[i] ** 2
    observe('energyOut', out)
  },
  check: (_sig, observations, expected) => {
    const actual = obs(observations, 'energyOut') as number
    const rel = Math.abs(actual - expected) / (Math.abs(expected) || 1)
    return rel < 1e-6
      ? pass
      : violation('energyOut', `relative energy error ${rel}`, 'fft-parseval', {
          actual,
          expected,
        })
  },
  owns: ['assets/js/sdr-core.js#fft'],
})

/* fft: equals the naive DFT (the defining property of a correct FFT)         */
function refDft(re: number[], im: number[]) {
  const n = re.length
  const outRe = new Array<number>(n).fill(0)
  const outIm = new Array<number>(n).fill(0)
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      const ang = (-2 * Math.PI * k * j) / n
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      outRe[k] += re[j] * c - im[j] * s
      outIm[k] += re[j] * s + im[j] * c
    }
  }
  return { re: outRe, im: outIm }
}

const signalArb = fc.constantFrom(2, 4, 8, 16, 32, 64).chain((n) =>
  fc.record({
    n: fc.constant(n),
    re: fc.array(
      fc.double({ noNaN: true, noDefaultInfinity: true, min: -10, max: 10 }),
      { minLength: n, maxLength: n },
    ),
    im: fc.array(
      fc.double({ noNaN: true, noDefaultInfinity: true, min: -10, max: 10 }),
      { minLength: n, maxLength: n },
    ),
  }),
)

oracleProperty({
  id: 'sdr-fft-dft',
  law: {
    statement:
      'For every power-of-two length N, fft(x) equals the discrete Fourier transform: ' +
      'X[k] = Σⱼ x[j]·e^(−2πi·kj/N).',
    authority: 'SPEC: "the page FFTs the IQ (2048-point)" — a real DFT',
    limits: 'Power-of-two lengths only, which is all the page passes (2048).',
  },
  histories: { arbitrary: signalArb, runs: 200, fixedSeeds: [1, 2, 3] },
  model: (sig: { re: number[]; im: number[] }) => refDft(sig.re, sig.im),
  driver: (
    sig: { re: number[]; im: number[] },
    observe: (cp: string, val: unknown) => void,
  ) => {
    const re = new Float64Array(sig.re)
    const im = new Float64Array(sig.im)
    fft(re, im)
    observe('Xre', Array.from(re))
    observe('Xim', Array.from(im))
  },
  check: (_sig, observations, expected) => {
    const re = obs(observations, 'Xre') as number[]
    const im = obs(observations, 'Xim') as number[]
    let maxErr = 0
    for (let i = 0; i < re.length; i++) {
      maxErr = Math.max(
        maxErr,
        Math.abs(re[i] - expected.re[i]),
        Math.abs(im[i] - expected.im[i]),
      )
    }
    const scale = Math.max(1, ...re.map(Math.abs), ...im.map(Math.abs))
    return maxErr <= 1e-6 * scale
      ? pass
      : violation('Xre', `FFT differs from the reference DFT by ${maxErr}`, 'fft-dft', {
          actual: maxErr,
          expected: '≈ 0',
        })
  },
  owns: ['assets/js/sdr-core.js#fft'],
})

/* demoPowerDb: gain is a pure additive offset                                */
oracleProperty({
  id: 'sdr-demo-gain',
  law: {
    statement: 'For every f, t and gain, demoPowerDb(f,t,gain) - demoPowerDb(f,t,0) == gain.',
    authority: 'the gain slider is an additive dB offset (SPEC analyzer)',
    limits: 'f and t are finite; gain is the slider range [0,42].',
  },
  histories: {
    arbitrary: fc.record({
      f: fc.double({ noNaN: true, noDefaultInfinity: true, min: 380, max: 410 }),
      t: fc.double({ noNaN: true, noDefaultInfinity: true, min: 0, max: 100 }),
      gain: fc.double({ noNaN: true, noDefaultInfinity: true, min: 0, max: 42 }),
    }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: (h: { gain: number }) => h.gain,
  driver: (
    h: { f: number; t: number; gain: number },
    observe: (cp: string, val: unknown) => void,
  ) => {
    observe('shift', demoPowerDb(h.f, h.t, h.gain) - demoPowerDb(h.f, h.t, 0))
  },
  check: (_h, observations, expected) => {
    const actual = obs(observations, 'shift') as number
    return Math.abs(actual - expected) < 1e-6
      ? pass
      : violation('shift', `gain shift ${actual} != ${expected}`, 'demo-gain', {
          actual,
          expected,
        })
  },
  owns: ['assets/js/sdr-core.js#demoPowerDb'],
})

/* passbandWidthHz: the documented table                                      */
const MODES = ['WFM', 'NFM', 'AM', 'CW', 'USB', 'LSB']
const TABLE: Record<string, number> = {
  WFM: 200000, NFM: 12500, AM: 10000, CW: 500, USB: 500, LSB: 500,
}
oracleProperty({
  id: 'sdr-passband-table',
  law: {
    statement:
      'passbandWidthHz returns 200000 for WFM, 12500 for NFM, 10000 for AM, and 500 for every other mode.',
    authority: 'SPEC mode-to-passband table',
    limits: 'Only the modes the SPEC names are promised.',
  },
  histories: MODES,
  label: (m: string) => `mode ${m}`,
  model: (m: string) => TABLE[m],
  driver: (m: string, observe: (cp: string, val: unknown) => void) => {
    observe('hz', passbandWidthHz(m))
  },
  check: (_m, observations, expected) => {
    const actual = obs(observations, 'hz')
    return differs('hz', 'passband-table', actual, expected) ?? pass
  },
  owns: ['assets/js/sdr-core.js#passbandWidthHz'],
})

/* tuning: frequency ↔ pixel round-trips                                      */
oracleProperty({
  id: 'sdr-tune-roundtrip',
  law: {
    statement:
      'For every f, center, span>0 and W>0, xToFreq(freqToX(f,center,span,W),center,span,W) == f.',
    authority: 'the canvas click handler must re-tune to the clicked frequency (SPEC)',
    limits: 'span>0 and W>0; the page holds span at 2.0 and W at the canvas width.',
  },
  histories: {
    arbitrary: fc.record({
      f: fc.double({ noNaN: true, noDefaultInfinity: true, min: 380, max: 410 }),
      center: fc.double({ noNaN: true, noDefaultInfinity: true, min: 390, max: 410 }),
      span: fc.double({ noNaN: true, noDefaultInfinity: true, min: 0.1, max: 10 }),
      W: fc.double({ noNaN: true, noDefaultInfinity: true, min: 50, max: 2000 }),
    }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: (h: { f: number }) => h.f,
  driver: (
    h: { f: number; center: number; span: number; W: number },
    observe: (cp: string, val: unknown) => void,
  ) => {
    const x = freqToX(h.f, h.center, h.span, h.W)
    observe('back', xToFreq(x, h.center, h.span, h.W))
  },
  check: (h, observations, expected) => {
    const actual = obs(observations, 'back') as number
    const tol = Math.abs(expected) * 1e-6 + 1e-9
    return Math.abs(actual - expected) < tol
      ? pass
      : violation('back', `round-trip ${actual} != ${expected}`, 'tune-roundtrip', {
          actual,
          expected,
        })
  },
  owns: ['assets/js/sdr-core.js#freqToX', 'assets/js/sdr-core.js#xToFreq'],
})
