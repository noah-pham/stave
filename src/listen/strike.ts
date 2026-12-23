import { freqOf, inharmonicity, spectrum, type Spectrum } from "./dsp"
import { KEYS, LOWEST, MODEL_FRAMES, STRIKE_FRAME, type Activations } from "./ml"
import { clamp, mean, median } from "./stats"
import networks from "./strike-model.json"

const BINS_PER_KEY = 3
const CONTOUR_BINS = KEYS * BINS_PER_KEY
const CONTOUR_REACH = 5

const HOP_SECONDS = 0.012
const BEFORE_SECONDS = 0.12
const AFTER_SECONDS = 0.34
const FRAME_SECONDS = 0.043
const PARTIALS = 8
const LOUDEST_PARTIALS = 3
const LOW_HZ = 90
const HIGH_HZ = 5000

export type StrikeView = {
  frames: Spectrum[]
  zero: number
  loudness: number
}

export function viewStrike(audio: Float32Array, rate: number, strike: number): StrikeView {
  const size = 1 << Math.round(Math.log2(rate * FRAME_SECONDS))
  const hop = Math.round(HOP_SECONDS * rate)
  const first = strike - Math.round(BEFORE_SECONDS * rate)
  const last = strike + Math.round(AFTER_SECONDS * rate) - size
  const frames: Spectrum[] = []
  for (let at = first; at <= last; at += hop) {
    const frame = new Float32Array(size)
    for (let i = 0; i < size; i++) frame[i] = audio[at + i] ?? 0
    frames.push(spectrum(frame, rate, 2))
  }
  const zero = Math.round((strike - first) / hop)
  return { frames, zero, loudness: addedLoudness(frames, zero) }
}

function addedLoudness(frames: Spectrum[], zero: number): number {
  const power = frames.map((f) => bandPower(f, LOW_HZ, HIGH_HZ))
  const added = Math.max(...power.slice(zero, zero + 10)) - mean(power.slice(0, zero - 3))
  return decibels(Math.max(added, 0))
}

function bandPower(s: Spectrum, low: number, high: number): number {
  let sum = 0
  for (let k = Math.ceil(low / s.binHz); k <= Math.min(s.mag.length - 1, high / s.binHz); k++)
    sum += s.mag[k] * s.mag[k]
  return sum
}

function decibels(power: number): number {
  return 10 * Math.log10(power + 1e-12)
}

function peakNear(s: Spectrum, hz: number, cents: number): { power: number; hz: number } {
  const ratio = 2 ** (cents / 1200)
  const low = Math.max(1, Math.floor(Math.min(hz / ratio / s.binHz, hz / s.binHz - 1)))
  const high = Math.min(s.mag.length - 2, Math.ceil(Math.max((hz * ratio) / s.binHz, hz / s.binHz + 1)))
  let best = low
  for (let k = low; k <= high; k++) if (s.mag[k] > s.mag[best]) best = k
  const a = Math.log(s.mag[best - 1] + 1e-9)
  const b = Math.log(s.mag[best] + 1e-9)
  const c = Math.log(s.mag[best + 1] + 1e-9)
  const bend = a - 2 * b + c
  const shift = bend < 0 ? clamp((0.5 * (a - c)) / bend, -0.5, 0.5) : 0
  return { power: s.mag[best] ** 2, hz: (best + shift) * s.binHz }
}

type Track = { power: number[]; cents: number[] }

function loudestPartials(view: StrikeView, midi: number, cents: number): Track[] {
  const { frames, zero } = view
  const f0 = freqOf(midi, cents)
  const crowded = f0 < 2.2 * frames[0].res
  const tracks: Track[] = []
  for (let h = 1; tracks.length < PARTIALS && h <= 16; h++) {
    const centre = h * f0 * Math.sqrt(1 + inharmonicity(midi) * h * h)
    if (centre > HIGH_HZ) break
    if (centre < LOW_HZ || (crowded && h % 2 === 0)) continue
    const peaks = frames.map((f) => peakNear(f, centre, 60))
    tracks.push({ power: peaks.map((p) => p.power), cents: peaks.map((p) => 1200 * Math.log2(p.hz / centre)) })
  }
  const gain = (t: Track) => mean(t.power.slice(zero, zero + 10)) - mean(t.power.slice(0, zero - 3))
  return tracks.sort((a, b) => gain(b) - gain(a)).slice(0, LOUDEST_PARTIALS)
}

function soundFeatures(view: StrikeView, midi: number, cents: number): number[] {
  const { zero } = view
  const tracks = loudestPartials(view, midi, cents)
  const power = view.frames.map((_, i) => tracks.reduce((sum, t) => sum + t.power[i], 0))
  const level = power.map(decibels)
  const peak = Math.max(...level.slice(zero + 1, zero + 10))
  const rise = Math.max(...level.slice(zero + 1)) - decibels(mean(power.slice(0, zero - 3)))
  const tail = line(level.slice(zero + 4))
  const pitches = tracks.map((t) => t.cents.slice(zero + 4))
  const drifts = pitches.map((c) => {
    const centre = median(c)
    return median(c.map((v) => Math.abs(v - centre)))
  })
  const perSecond = tail.slope / HOP_SECONDS
  return [
    Math.min(rise, 30) / 10,
    clamp(Math.max(...level.slice(zero + 10)) - peak, 0, 12),
    clamp(-perSecond - 60, 0, 100) / 20,
    clamp(perSecond, 0, 100) / 20,
    Math.min(tail.scatter, 6),
    Math.log(Math.max(1.5, Math.min(...drifts.slice(0, 2)))),
    Math.log(Math.max(3, median(pitches.map((c) => Math.abs(line(c).slope) * 20)))),
  ]
}

function line(values: number[]): { slope: number; scatter: number } {
  const middle = (values.length - 1) / 2
  const average = mean(values)
  let cross = 0
  let spread = 0
  values.forEach((v, i) => {
    cross += (i - middle) * (v - average)
    spread += (i - middle) ** 2
  })
  const slope = cross / spread
  return { slope, scatter: Math.sqrt(mean(values.map((v, i) => (v - average - slope * (i - middle)) ** 2))) }
}

function series(grid: Float32Array, width: number, column: number, from: number, to: number): number[] {
  const out: number[] = []
  for (let t = from; t < Math.min(to, MODEL_FRAMES); t++)
    out.push(column < 0 || column >= width ? 0 : grid[t * width + column])
  return out
}

function modelFeatures(a: Activations, midi: number): number[] {
  const key = midi - LOWEST
  const at = STRIKE_FRAME
  const onsets = (k: number) => series(a.onsets, KEYS, k, at - 3, at + 24)
  const frames = (k: number, from: number) => series(a.frames, KEYS, k, at + from, at + 27)
  const own = onsets(key)
  const onset = Math.max(...own)
  const peak = own.indexOf(onset)
  const full = series(a.onsets, KEYS, key, at - 6, MODEL_FRAMES)
  const again = [...own.slice(0, Math.max(0, peak - 4)), ...series(a.onsets, KEYS, key, at + peak + 2, at + 30)]
  const sustained = frames(key, 3)
  const contour = Array.from({ length: 2 * CONTOUR_REACH + 1 }, (_, i) =>
    series(a.contours, CONTOUR_BINS, key * BINS_PER_KEY + 1 + i - CONTOUR_REACH, at + 4, at + 27),
  )
  const loudestOf = (rows: number[][]) => mean(rows[0].map((_, t) => Math.max(...rows.map((r) => r[t]))))
  const centres = contour[0].map((_, t) => {
    let sum = 0
    let weight = 0
    contour.forEach((row, i) => {
      sum += (row[t] + 1e-3) * (i - CONTOUR_REACH)
      weight += row[t] + 1e-3
    })
    return sum / weight
  })
  const centre = mean(centres)
  return [
    onset,
    peak / 10,
    Math.max(...onsets(key - 1), ...onsets(key + 1)),
    full.filter((v) => v > 0.5 * onset).length / 10,
    Math.max(0, ...again),
    mean(sustained),
    Math.min(...sustained.slice(2, 17)),
    Math.max(...frames(key - 1, 2), ...frames(key + 1, 2)),
    mean(series(a.frames, KEYS, key, at - 10, at - 2)),
    loudestOf(contour.slice(4, 7)),
    loudestOf([...contour.slice(1, 4), ...contour.slice(7, 10)]),
    Math.sqrt(mean(centres.map((c) => (c - centre) ** 2))),
  ]
}

type Network = typeof networks.full

function run(network: Network, features: number[]): number {
  const input = features.map((v, i) => clamp((v - network.mean[i]) / network.spread[i], -4, 4))
  const hidden = network.hidden.map(({ bias, weights }) =>
    Math.max(
      0,
      weights.reduce((sum, w, i) => sum + w * input[i], bias),
    ),
  )
  return network.output.weights.reduce((sum, w, i) => sum + w * hidden[i], network.output.bias)
}

export function strikeFeatures(a: Activations, view: StrikeView, midi: number, cents: number): number[] {
  return [...modelFeatures(a, midi), ...soundFeatures(view, midi, cents)]
}

export function pianoScore(view: StrikeView, midi: number, cents: number, activations?: Activations): number {
  return activations
    ? run(networks.full, strikeFeatures(activations, view, midi, cents))
    : run(networks.soundOnly, soundFeatures(view, midi, cents))
}
