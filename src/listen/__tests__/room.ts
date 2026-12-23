import { fft } from "../dsp"
import { realNote, SR, synthNote, haveRealPiano, type Event } from "./fixtures"

let seed = 777
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
export function reseed(s: number) {
  seed = s
}

export type Room = {
  rt60: number
  wet: number
  micLow: number
  noise: number
  thud: number
  cents: number
}

export const LIVING_ROOM: Room = { rt60: 0.7, wet: 0.8, micLow: 180, noise: 0.003, thud: 0.5, cents: -18 }
export const CLEAN: Room = { rt60: 0, wet: 0, micLow: 20, noise: 0.002, thud: 0, cents: 0 }

function convolve(x: Float32Array, h: Float32Array): Float32Array {
  let n = 1
  while (n < x.length + h.length) n <<= 1
  const ar = new Float64Array(n),
    ai = new Float64Array(n)
  const br = new Float64Array(n),
    bi = new Float64Array(n)
  ar.set(x)
  br.set(h)
  fft(ar, ai)
  fft(br, bi)
  for (let k = 0; k < n; k++) {
    const r = ar[k] * br[k] - ai[k] * bi[k]
    const i = ar[k] * bi[k] + ai[k] * br[k]
    ar[k] = r
    ai[k] = -i
  }
  fft(ar, ai)
  const out = new Float32Array(x.length)
  for (let i = 0; i < x.length; i++) out[i] = ar[i] / n
  return out
}

function rir(room: Room): Float32Array {
  const len = Math.floor(Math.max(0.05, room.rt60) * SR)
  const h = new Float32Array(len)
  h[0] = 1
  if (room.wet <= 0) return h
  for (const [ms, g] of [
    [4, 0.5],
    [9, 0.35],
    [15, 0.3],
    [23, 0.22],
  ])
    h[Math.floor((ms / 1000) * SR)] += g * (rnd() < 0.5 ? -1 : 1)
  let e = 0
  const tail = new Float32Array(len)
  for (let i = Math.floor(0.01 * SR); i < len; i++) {
    tail[i] = (rnd() * 2 - 1) * Math.exp((-6.9 * i) / SR / room.rt60)
    e += tail[i] * tail[i]
  }
  const g = Math.sqrt(room.wet / e)
  for (let i = 0; i < len; i++) h[i] += tail[i] * g
  return h
}

function pitched(midi: number, seconds: number, cents: number): Float32Array {
  const base = haveRealPiano ? realNote(midi, seconds * 1.05) : synthNote(midi, seconds * 1.05, cents)
  if (!haveRealPiano && cents) return base
  const r = Math.pow(2, cents / 1200)
  const out = new Float32Array(Math.floor(seconds * SR))
  for (let i = 0; i < out.length; i++) {
    const x = i * r
    const j = Math.floor(x)
    if (j + 1 >= base.length) break
    out[i] = base[j] + (base[j + 1] - base[j]) * (x - j)
  }
  return out
}

export type RoomEvent = Event & { hold?: number }

export function renderRoom(events: RoomEvent[], seconds: number, room: Room): Float32Array {
  const dry = new Float32Array(Math.floor(seconds * SR))
  for (const e of events) {
    const hold = e.hold ?? 0.45
    e.notes.forEach((m, i) => {
      const start = Math.floor((e.at + i * (e.roll ?? 0)) * SR)
      const sig = pitched(m, Math.min(seconds, hold + 0.5), room.cents)
      const g = ((e.gain ?? 0.25) / Math.sqrt(e.notes.length)) * (0.75 + 0.5 * rnd())
      const rel = Math.floor(hold * SR)
      for (let k = 0; k < sig.length && start + k < dry.length; k++) {
        const env = k < rel ? 1 : Math.exp(-(k - rel) / (0.08 * SR))
        dry[start + k] += sig[k] * g * env
      }
      if (room.thud > 0) {
        for (let k = 0; k < 0.04 * SR && start + k < dry.length; k++) {
          const t = k / SR
          const thud = Math.sin(2 * Math.PI * (70 + 40 * rnd()) * t) * Math.exp(-t / 0.012)
          const click = (rnd() * 2 - 1) * Math.exp(-t / 0.003)
          dry[start + k] += room.thud * g * (thud + 0.6 * click)
        }
      }
    })
  }
  let wet = room.wet > 0 ? convolve(dry, rir(room)) : dry
  if (room.micLow > 30) {
    const out = new Float32Array(wet.length)
    const w = (2 * Math.PI * room.micLow) / SR
    const a = Math.exp(-w)
    for (let pass = 0; pass < 2; pass++) {
      let px = 0,
        py = 0
      const src = pass === 0 ? wet : out.slice()
      for (let i = 0; i < src.length; i++) {
        py = a * (py + src[i] - px)
        px = src[i]
        out[i] = py
      }
    }
    wet = out
  }
  let b = 0
  for (let i = 0; i < wet.length; i++) {
    b = 0.97 * b + 0.03 * (rnd() * 2 - 1) * 6
    wet[i] += (b + (rnd() * 2 - 1)) * room.noise * 0.7
  }
  return wet
}
