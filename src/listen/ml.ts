export const MODEL_RATE = 22050
const FFT_HOP = 256
const FPS = MODEL_RATE / FFT_HOP
export const MODEL_SAMPLES = MODEL_RATE * 2 - FFT_HOP
export const MODEL_FRAMES = 172
export const KEYS = 88
export const LOWEST = 21

export const TAIL_SECONDS = 0.36
export const STRIKE_FRAME = Math.round((MODEL_SAMPLES / MODEL_RATE - TAIL_SECONDS) * FPS)

export type Activations = {
  onsets: Float32Array
  frames: Float32Array
  contours: Float32Array
}

let firCache: { ratio: number; taps: Float32Array } | null = null
function lowpass(ratio: number): Float32Array {
  if (firCache?.ratio === ratio) return firCache.taps
  const n = 33
  const fc = 0.45 / ratio
  const taps = new Float32Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) {
    const x = i - (n - 1) / 2
    const sinc = x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x)
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (n - 1))
    taps[i] = sinc * w
    sum += taps[i]
  }
  for (let i = 0; i < n; i++) taps[i] /= sum
  firCache = { ratio, taps }
  return taps
}

function toModelRate(input: Float32Array, rate: number): Float32Array {
  const ratio = rate / MODEL_RATE
  const taps = lowpass(ratio)
  const half = (taps.length - 1) / 2
  const n = Math.floor(input.length / ratio)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const c = Math.round(i * ratio)
    let s = 0
    for (let k = 0; k < taps.length; k++) {
      const j = c + k - half
      if (j >= 0 && j < input.length) s += input[j] * taps[k]
    }
    out[i] = s
  }
  return out
}

export function modelWindow(audio: Float32Array, rate: number, strike: number): Float32Array {
  const end = strike + Math.round(TAIL_SECONDS * rate)
  const len = Math.ceil((MODEL_SAMPLES / MODEL_RATE) * rate) + 64
  const start = end - len
  const slice = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    const j = start + i
    slice[i] = j >= 0 && j < audio.length ? audio[j] : 0
  }
  const res = toModelRate(slice, rate)
  return res.subarray(res.length - MODEL_SAMPLES)
}

export type KeyEvidence = { midi: number; onset: number; frame: number }

export function keyEvidence(a: Activations, frame = STRIKE_FRAME): KeyEvidence[] {
  const out: KeyEvidence[] = []
  const o0 = Math.max(0, frame - Math.round(0.04 * FPS))
  const o1 = Math.min(MODEL_FRAMES - 1, frame + Math.round(0.28 * FPS))
  const f0 = Math.min(MODEL_FRAMES - 1, frame + Math.round(0.05 * FPS))
  const f1 = Math.min(MODEL_FRAMES - 1, frame + Math.round(0.3 * FPS))
  for (let k = 0; k < KEYS; k++) {
    let on = 0
    let fr = 0
    for (let t = o0; t <= o1; t++) on = Math.max(on, a.onsets[t * KEYS + k])
    for (let t = f0; t <= f1; t++) fr = Math.max(fr, a.frames[t * KEYS + k])
    out.push({ midi: LOWEST + k, onset: on, frame: fr })
  }
  return out
}

export const THRESHOLDS = {
  expected: 0.35,
  other: 0.55,
  otherFrame: 0.3,
}

export function isFavoured(midi: number, favoured: number[]): boolean {
  return favoured.some((m) => m === midi || Math.abs(m - midi) === 12)
}

export interface ModelRunner {
  run(window: Float32Array): Promise<Activations>
}
