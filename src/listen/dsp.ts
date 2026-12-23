const windows = new Map<number, Float64Array>()
function hann(n: number): Float64Array {
  let w = windows.get(n)
  if (!w) {
    w = new Float64Array(n)
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))
    windows.set(n, w)
  }
  return w
}

export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

export type Spectrum = {
  mag: Float32Array
  binHz: number
  res: number
}

export function spectrum(frame: ArrayLike<number>, sampleRate: number, pad = 2): Spectrum {
  const n = frame.length
  const size = nextPow2(n * pad)
  const re = new Float64Array(size)
  const im = new Float64Array(size)
  const w = hann(n)
  for (let i = 0; i < n; i++) re[i] = frame[i] * w[i]
  fft(re, im)
  const half = size / 2
  const mag = new Float32Array(half + 1)
  const scale = 4 / n
  for (let k = 0; k <= half; k++) mag[k] = Math.hypot(re[k], im[k]) * scale
  return { mag, binHz: sampleRate / size, res: sampleRate / n }
}

function nextPow2(n: number): number {
  let p = 1
  while (p < n) p <<= 1
  return p
}

export function rms(frame: ArrayLike<number>, from = 0, to = frame.length): number {
  let s = 0
  for (let i = from; i < to; i++) s += frame[i] * frame[i]
  return Math.sqrt(s / Math.max(1, to - from))
}

const LOWEST = 21
const HIGHEST = 108

export function freqOf(midi: number, cents = 0): number {
  return 440 * Math.pow(2, (midi - 69) / 12 + cents / 1200)
}

export function inharmonicity(midi: number): number {
  return Math.pow(10, -4 + Math.max(0, midi - 40) / 34)
}

function partialFreq(midi: number, h: number, cents = 0): number {
  return h * freqOf(midi, cents) * Math.sqrt(1 + inharmonicity(midi) * h * h)
}

const MAX_PARTIAL_HZ = 5000
const MAX_PARTIALS = 10

function bandPeak(s: Spectrum, centre: number, cents: number): number {
  const r = Math.pow(2, cents / 1200)
  const kc = centre / s.binHz
  const lo = Math.max(1, Math.floor(Math.min(centre / r / s.binHz, kc - 1)))
  const hi = Math.min(s.mag.length - 1, Math.ceil(Math.max((centre * r) / s.binHz, kc + 1)))
  let m = 0
  for (let k = lo; k <= hi; k++) if (s.mag[k] > m) m = s.mag[k]
  return m
}

function partialBins(s: Spectrum, midi: number, h: number, cents: number, width: number): [number, number] {
  const f = partialFreq(midi, h, cents)
  const r = Math.pow(2, width / 1200)
  const kc = f / s.binHz
  return [
    Math.max(1, Math.floor(Math.min(f / r / s.binHz, kc - 1.5))),
    Math.min(s.mag.length - 1, Math.ceil(Math.max((f * r) / s.binHz, kc + 1.5))),
  ]
}

function usablePartials(s: Spectrum, midi: number, cents: number): number[] {
  const minHz = (2.2 * s.res) / 0.0595
  const out: number[] = []
  for (let h = 1; out.length < 8; h++) {
    const f = partialFreq(midi, h, cents)
    if (f > MAX_PARTIAL_HZ || h > 24) break
    if (f >= minHz) out.push(h)
  }
  return out
}

function salience(s: Spectrum, midi: number, cents = 0, floor = 0): number {
  const hs = usablePartials(s, midi, cents)
  if (!hs.length) return 0
  let sum = 0
  let odd = 0
  let peak = 1e-12
  hs.forEach((h, i) => {
    const p = Math.max(0, bandPeak(s, partialFreq(midi, h, cents), 30) - floor)
    sum += p / Math.sqrt(i + 1)
    if (i < 4) peak = Math.max(peak, p)
    if (h % 2 === 1 && i < 4) odd = Math.max(odd, p)
  })
  const oddRatio = Math.min(1, odd / (0.25 * peak))
  return sum * (0.15 + 0.85 * oddRatio)
}

function explainAway(s: Spectrum, midi: number, cents: number): void {
  const f0 = freqOf(midi, cents)
  const H = Math.max(1, Math.min(MAX_PARTIALS + 4, Math.floor((MAX_PARTIAL_HZ * 1.3) / f0)))
  const peaks: number[] = []
  for (let h = 1; h <= H; h++) peaks[h] = bandPeak(s, partialFreq(midi, h, cents), 30)
  const ref = Math.max(peaks[1] ?? 0, peaks[2] ?? 0, peaks[3] ?? 0)
  for (let h = 1; h <= H; h++) {
    const own = ref * Math.pow(h, -0.7)
    const keep = peaks[h] > 0 ? Math.min(1, Math.max(0.2, 1 - own / peaks[h])) : 0.2
    const [lo, hi] = partialBins(s, midi, h, cents, 45)
    for (let k = lo; k <= hi; k++) s.mag[k] *= keep
  }
}

export function newEnergy(now: Spectrum, before: Spectrum | null, keep = 1.0): Spectrum {
  const mag = new Float32Array(now.mag.length)
  if (!before || before.mag.length !== now.mag.length) {
    mag.set(now.mag)
  } else {
    for (let k = 0; k < mag.length; k++) mag[k] = Math.max(0, now.mag[k] - keep * before.mag[k])
  }
  return { mag, binHz: now.binHz, res: now.res }
}

function medianMag(s: Spectrum): number {
  const lo = Math.max(1, Math.floor(80 / s.binHz))
  const hi = Math.min(s.mag.length - 1, Math.ceil(4000 / s.binHz))
  const vals = Array.from(s.mag.subarray(lo, hi + 1)).sort((a, b) => a - b)
  return vals[Math.floor(vals.length / 2)] ?? 0
}

export type Detected = { midi: number; strength: number }

export type DetectOptions = {
  cents?: number
  expected?: number[]
  range?: [number, number]
  minSalience?: number
  maxNotes?: number
}

export function detectNotes(input: Spectrum, opts: DetectOptions = {}): Detected[] {
  const cents = opts.cents ?? 0
  const expected = new Set(opts.expected ?? [])
  const [lo, hi] = opts.range ?? [28, 100]
  const maxNotes = opts.maxNotes ?? 6
  const s: Spectrum = { mag: new Float32Array(input.mag), binHz: input.binHz, res: input.res }
  const floor = medianMag(s) * 1.5
  const minSal = Math.max(opts.minSalience ?? 0, 1e-6)
  const out: Detected[] = []
  let first = 0

  for (let round = 0; round < maxNotes; round++) {
    let best = -1
    let bestScore = 0
    let bestRaw = 0
    const a = Math.max(LOWEST, lo - 1)
    const b = Math.min(HIGHEST, hi + 1)
    const raws = new Map<number, number>()
    for (let m = a; m <= b; m++) raws.set(m, salience(s, m, cents, floor))
    for (let m = a + 1; m < b; m++) {
      if (out.some((d) => d.midi === m)) continue
      const raw = raws.get(m)!
      const louderNeighbour = raws.get(m - 1)! > raw || raws.get(m + 1)! > raw
      const boost = expected.has(m) && !louderNeighbour ? 1.6 : 1
      const score = raw * boost
      if (score > bestScore) {
        bestScore = score
        bestRaw = raw
        best = m
      }
    }
    const below = best - 12
    if (best >= 0 && !expected.has(best) && raws.has(below) && !out.some((d) => d.midi === below)) {
      const rb = raws.get(below)!
      if (rb >= 0.55 * bestRaw) {
        best = below
        bestRaw = rb
      }
    }
    if (best < 0 || bestRaw < minSal) break
    if (round === 0) first = bestRaw
    const share = expected.has(best) ? 0.12 : 0.3
    if (round > 0 && bestRaw < share * first) break
    out.push({ midi: best, strength: bestRaw })
    explainAway(s, best, cents)
  }
  return out
}

export function measureCents(frame: ArrayLike<number>, sampleRate: number, midi: number): number | null {
  const s = spectrum(frame, sampleRate, 4)
  const logm = (k: number) => Math.log(Math.max(1e-12, s.mag[k]))
  const found: { cents: number; w: number }[] = []
  for (let h = 1; h <= 4; h++) {
    const target = partialFreq(midi, h)
    const r = Math.pow(2, 70 / 1200)
    const lo = Math.max(2, Math.floor(target / r / s.binHz))
    const hi = Math.min(s.mag.length - 2, Math.ceil((target * r) / s.binHz))
    let kmax = -1
    for (let k = lo; k <= hi; k++) if (kmax < 0 || s.mag[k] > s.mag[kmax]) kmax = k
    if (kmax < 0) continue
    const a = logm(kmax - 1)
    const b = logm(kmax)
    const c = logm(kmax + 1)
    const denom = a - 2 * b + c
    const delta = denom === 0 ? 0 : (0.5 * (a - c)) / denom
    const f = (kmax + Math.max(-0.5, Math.min(0.5, delta))) * s.binHz
    found.push({ cents: 1200 * Math.log2(f / target), w: s.mag[kmax] })
  }
  if (!found.length) return null
  const strongest = Math.max(...found.map((f) => f.w))
  const good = found.filter((f) => f.w > strongest * 0.15)
  good.sort((a, b) => a.cents - b.cents)
  const total = good.reduce((t, f) => t + f.w, 0)
  let acc = 0
  for (const f of good) {
    acc += f.w
    if (acc >= total / 2) return f.cents
  }
  return good[good.length - 1].cents
}
