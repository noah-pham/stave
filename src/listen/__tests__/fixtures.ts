import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { freqOf, inharmonicity } from "../dsp"

export const SR = 48000
const DIR = join(__dirname, "../../../.cache/piano")

const SAMPLES: Record<string, number> = {
  A1: 33,
  C2: 36,
  Ds2: 39,
  Fs2: 42,
  A2: 45,
  C3: 48,
  Ds3: 51,
  Fs3: 54,
  A3: 57,
  C4: 60,
  Ds4: 63,
  Fs4: 66,
  A4: 69,
  C5: 72,
  Ds5: 75,
  Fs5: 78,
  A5: 81,
  C6: 84,
  Ds6: 87,
}

export const haveRealPiano = existsSync(join(DIR, "C4.f32"))

const cache = new Map<string, Float32Array>()
function load(name: string): Float32Array {
  let s = cache.get(name)
  if (!s) {
    const buf = readFileSync(join(DIR, `${name}.f32`))
    s = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
    cache.set(name, s)
  }
  return s
}

export function realNote(midi: number, seconds = 2): Float32Array {
  const [name, base] = Object.entries(SAMPLES).sort((a, b) => Math.abs(a[1] - midi) - Math.abs(b[1] - midi))[0]
  const src = load(name)
  const ratio = Math.pow(2, (midi - base) / 12)
  const n = Math.floor(seconds * SR)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = i * ratio
    const j = Math.floor(x)
    if (j + 1 >= src.length) break
    out[i] = src[j] + (src[j + 1] - src[j]) * (x - j)
  }
  return out
}

const synthCache = new Map<string, Float32Array>()
export function synthNote(midi: number, seconds = 2, cents = 0): Float32Array {
  const key = `${midi}:${cents}`
  let full = synthCache.get(key)
  if (!full || full.length < seconds * SR) {
    full = makeSynth(midi, Math.max(seconds, 12), cents)
    synthCache.set(key, full)
  }
  return full.subarray(0, Math.floor(seconds * SR))
}

function makeSynth(midi: number, seconds: number, cents: number): Float32Array {
  const n = Math.floor(seconds * SR)
  const out = new Float32Array(n)
  const f0 = freqOf(midi, cents)
  const B = inharmonicity(midi)
  for (let h = 1; h <= 12; h++) {
    const f = h * f0 * Math.sqrt(1 + B * h * h)
    if (f > SR / 2.2) break
    const a = (midi < 48 ? (h === 1 ? 0.2 : 1) : 1) / h
    const tau = 1.5 / Math.sqrt(h)
    for (let i = 0; i < n; i++) {
      const t = i / SR
      out[i] += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau) * Math.min(1, t / 0.003)
    }
  }
  return out
}

export type Event = { notes: number[]; at: number; gain?: number; roll?: number }

let seed = 12345
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}

export function render(
  events: Event[],
  seconds: number,
  opts: { noise?: number; source?: (m: number, s: number) => Float32Array } = {},
): Float32Array {
  const src = opts.source ?? (haveRealPiano ? realNote : synthNote)
  const out = new Float32Array(Math.floor(seconds * SR))
  for (const e of events) {
    e.notes.forEach((m, i) => {
      const sig = src(m, Math.max(0.5, seconds - e.at))
      const start = Math.floor((e.at + i * (e.roll ?? 0)) * SR)
      const g = (e.gain ?? 0.25) / Math.sqrt(e.notes.length)
      for (let k = 0; k < sig.length && start + k < out.length; k++) out[start + k] += sig[k] * g
    })
  }
  const nz = opts.noise ?? 0.002
  for (let i = 0; i < out.length; i++) out[i] += (rand() * 2 - 1) * nz * 1.732
  return out
}

export function* chunks(sig: Float32Array, size = 1024) {
  for (let i = 0; i < sig.length; i += size) yield sig.subarray(i, i + size)
}
