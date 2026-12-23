import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fft, rms } from "../dsp"
import { Ear } from "../ear"
import { expectedFor } from "../expected"
import { Follower } from "../follower"
import type { Expected } from "../judge"
import type { ModelRunner } from "../ml"
import { NoiseMeter } from "../profile"
import { median } from "../stats"
import { viewStrike } from "../strike"
import { succession } from "@/lessons/succession"
import { minecraftCalm } from "@/lessons/minecraft-calm"
import { toMidi } from "@/music/notes"
import { chunks, SR } from "./fixtures"
import { LIVING_ROOM, renderRoom, reseed, type RoomEvent } from "./room"

const DIR = join(import.meta.dirname, "../../../.cache/voices")
export const haveVoices = existsSync(join(DIR, "talk-a.f32"))

const clips = new Map<string, Float32Array>()
export function load(name: string): Float32Array {
  let clip = clips.get(name)
  if (!clip) {
    const bytes = readFileSync(join(DIR, `${name}.f32`))
    clip = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
    clips.set(name, clip)
  }
  return clip
}

export function impulse(name: string, direct: number): Float32Array {
  const raw = load(name)
  let peak = 0
  for (let i = 0; i < raw.length; i++) if (Math.abs(raw[i]) > Math.abs(raw[peak])) peak = i
  const start = Math.max(0, peak - 48)
  const out = new Float32Array(Math.floor(0.5 * SR))
  let energy = 0
  for (let i = 0; i < out.length; i++) {
    out[i] = (raw[start + i] ?? 0) * Math.exp((-3 * i) / out.length)
    energy += out[i] * out[i]
  }
  const gain = 1 / Math.sqrt(energy)
  for (let i = 0; i < out.length; i++) out[i] *= gain
  out[0] += direct
  return out
}

export function convolve(x: Float32Array, h: Float32Array): Float32Array {
  let n = 1
  while (n < x.length + h.length) n <<= 1
  const ar = new Float64Array(n)
  const ai = new Float64Array(n)
  const br = new Float64Array(n)
  const bi = new Float64Array(n)
  ar.set(x)
  br.set(h)
  fft(ar, ai)
  fft(br, bi)
  for (let k = 0; k < n; k++) {
    const re = ar[k] * br[k] - ai[k] * bi[k]
    const im = ar[k] * bi[k] + ai[k] * br[k]
    ar[k] = re
    ai[k] = -im
  }
  fft(ar, ai)
  return Float32Array.from({ length: x.length }, (_, i) => ar[i] / n)
}

export function loudness(x: Float32Array, quantile: number): number {
  const size = Math.floor(0.1 * SR)
  const values: number[] = []
  for (let i = 0; i + size <= x.length; i += size) values.push(rms(x, i, i + size))
  values.sort((a, b) => a - b)
  return values[Math.floor((values.length - 1) * quantile)] || 1e-6
}

export function highpass(x: Float32Array, hz: number) {
  const a = Math.exp((-2 * Math.PI * hz) / SR)
  let px = 0
  let y = 0
  for (let i = 0; i < x.length; i++) {
    y = a * (y + x[i] - px)
    px = x[i]
    x[i] = y
  }
}

export function hum(events: { midi: number; at: number; seconds: number }[], seconds: number): Float32Array {
  const out = new Float32Array(Math.floor(seconds * SR))
  events.forEach((e, n) => {
    const f0 = 440 * 2 ** ((e.midi - 69) / 12)
    const start = Math.floor(e.at * SR)
    let phase = 0
    for (let i = 0; i < e.seconds * SR && start + i < out.length; i++) {
      const t = i / SR
      const scoop = -0.7 * Math.exp(-t / 0.05)
      const vibrato = t > 0.2 ? 0.25 * Math.sin(2 * Math.PI * (5.2 + (n % 3) * 0.3) * t) : 0
      phase += (2 * Math.PI * f0 * 2 ** ((scoop + vibrato) / 12)) / SR
      const env = Math.min(1, t / 0.05) * Math.min(1, (e.seconds - t) / 0.08)
      let s = 0
      for (let h = 1; h <= 14; h++) {
        const f = h * f0
        const formant =
          Math.exp(-(((f - 650) / 220) ** 2)) +
          0.6 * Math.exp(-(((f - 1150) / 260) ** 2)) +
          0.25 * Math.exp(-(((f - 2700) / 500) ** 2)) +
          0.12
        s += (formant / h ** 0.5) * Math.sin(h * phase)
      }
      out[start + i] += s * env
    }
  })
  return out
}

export type Song = { id: string; keys: number[][]; expected: Expected[] }

export const SONGS: Song[] = [succession, minecraftCalm].flatMap((lesson) =>
  lesson.chapters
    .flatMap((c) => c.steps)
    .filter((s) => (s.sequence?.length ?? 0) >= 4)
    .map((step) => {
      const seq = step.sequence!.slice(0, 16)
      return {
        id: `${lesson.id}/${step.id}`,
        keys: seq.map((m) => [...(m.lh ?? []), ...(m.rh ?? [])].map(toMidi)),
        expected: seq.map((_, i) => expectedFor(step, i)!),
      }
    })
    .filter((s) => s.expected.every(Boolean)),
)

export type Voice = "none" | "hum" | string

export type Scene = {
  song: Song
  voice: Voice
  level: number
  room: number
  plays: boolean
  shift?: number
  gap?: number
  dynamics?: number
  seed: number
}

export type Rendered = { audio: Float32Array; strikes: number[]; lead: number }

const LEAD = 1.5

export function renderScene(scene: Scene): Rendered {
  const { song, gap = 0.95, dynamics = 0.25 } = scene
  const room = { ...LIVING_ROOM, rt60: 0, wet: 0, thud: 0.35 }
  const strikes = song.keys.map((_, i) => LEAD + i * gap)
  const seconds = LEAD + song.keys.length * gap + 1
  reseed(scene.seed)
  const events: RoomEvent[] = song.keys.map((notes, i) => ({
    notes: notes.map((n) => n + (scene.shift ?? 0)),
    at: strikes[i],
    hold: gap * 0.85,
    gain: dynamics * [1, 0.6, 1.3, 0.8, 0.5, 1.1][(i + scene.seed) % 6],
  }))
  const reference =
    loudness(convolve(renderRoom(events, seconds, { ...room, noise: 0 }), impulse(`ir-${scene.room}-1`, 0.8)), 0.8) *
    (0.25 / dynamics)
  const piano = scene.plays
    ? renderRoom(events, seconds, { ...room, noise: 0 })
    : new Float32Array(Math.floor(seconds * SR))
  const audio = convolve(piano, impulse(`ir-${scene.room}-1`, 0.8))
  if (scene.voice !== "none") {
    const dry = new Float32Array(audio.length)
    if (scene.voice === "hum") {
      const offset = scene.plays ? 0.08 : 0
      dry.set(
        hum(
          song.keys.map((k, i) => ({ midi: Math.max(...k), at: strikes[i] + offset, seconds: gap * 0.9 })),
          seconds,
        ),
      )
    } else {
      const clip = load(scene.voice)
      const from = Math.floor((scene.seed * 2.7 * SR) % clip.length)
      for (let i = 0; i < dry.length; i++) dry[i] = clip[(from + i) % clip.length]
      for (let i = 0; i < 0.6 * SR; i++) dry[i] = 0
    }
    highpass(dry, 100)
    const wet =
      scene.voice.startsWith("tv") || scene.voice.startsWith("crowd")
        ? dry
        : convolve(dry, impulse(`ir-${scene.room}-2`, 0.3))
    const gain = (reference / loudness(wet, 0.8)) * 10 ** (scene.level / 20)
    for (let i = 0; i < audio.length; i++) audio[i] += wet[i] * gain
  }
  const hiss = renderRoom([], seconds, { ...room, noise: reference * 0.012 })
  for (let i = 0; i < audio.length; i++) audio[i] += hiss[i]
  return { audio, strikes, lead: LEAD }
}

function setupLoudness(room: number): number {
  const at = [0.5, 1.7, 2.9]
  const events = at.map((t, i) => ({ notes: [[60], [69], [60, 63, 67]][i], at: t, hold: 0.9 }))
  const audio = convolve(
    renderRoom(events, 4, { ...LIVING_ROOM, rt60: 0, wet: 0, thud: 0.35, noise: 0 }),
    impulse(`ir-${room}-1`, 0.8),
  )
  return median(at.map((t) => viewStrike(audio, SR, Math.round((t + 0.008) * SR)).loudness))
}

export type Tally = {
  notes: number
  onTime: number
  early: number
  skipped: number
  wrong: number
  strayKeys: number
  seconds: number
  asked: number
}

export const emptyTally = (): Tally => ({
  notes: 0,
  onTime: 0,
  early: 0,
  skipped: 0,
  wrong: 0,
  strayKeys: 0,
  seconds: 0,
  asked: 0,
})

const LATENCY = 0.18

export async function runScene(scene: Scene, runner: ModelRunner, tally: Tally, log?: string[]) {
  const { audio, strikes } = renderScene(scene)
  const { song } = scene
  const quiet = new NoiseMeter(SR)
  for (const c of chunks(audio.subarray(0, Math.floor(0.55 * SR)))) quiet.push(c)
  const follower = new Follower({ octaveTolerant: true, confirmations: process.env.LIGHT ? 2 : 1 })
  let index = 0
  const advancedAt: number[] = song.expected.map(() => NaN)
  const follow = () => follower.follow(song.expected, index)
  const take = (r: ReturnType<Follower["add"]>, time: number) => {
    if (!r) return
    if (r.kind === "advance") {
      const good =
        scene.plays &&
        !scene.shift &&
        strikes.some((s, i) => i <= index + r.skipped && Math.abs(s - time) < 0.3 && i >= index)
      if (!good) {
        tally.early++
        log?.push(`${song.id} ${scene.voice}${scene.level} #${index}>${r.to} t=${time.toFixed(2)}`)
      }
      tally.skipped += r.skipped
      for (let i = index; i < r.to; i++) advancedAt[i] = i === r.to - 1 && good ? time : NaN
      index = r.to
      if (index < song.expected.length) follow()
    } else if (r.heard.kind === "wrong") tally.wrong++
  }
  const ear = new Ear({
    sampleRate: SR,
    noiseRms: quiet.result(),
    cents: LIVING_ROOM.cents,
    loudness: process.env.NOREF ? null : setupLoudness(scene.room),
    favoured: () => follower.favoured,
    onKeys: (keys, time, sustain) => {
      if (index >= song.expected.length) return
      if (keys.length && !strikes.some((s) => scene.plays && Math.abs(s - time) < 0.15)) tally.strayKeys++
      take(follower.add(keys, time, sustain), time)
    },
  })
  let computing = 0
  const waiting: { at: number; release: () => void }[] = []
  ear.model = {
    run: async (window) => {
      tally.asked++
      computing++
      const at = ear.time + LATENCY
      const result = await runner.run(window)
      computing--
      await new Promise<void>((release) => waiting.push({ at, release }))
      return result
    },
  }
  if (process.env.LIGHT) ear.model = null
  follow()
  const pause = () => new Promise((r) => setImmediate(r))
  for (const c of chunks(audio)) {
    ear.push(c)
    while (computing) await pause()
    while (waiting.length && waiting[0].at <= ear.time) {
      waiting.shift()!.release()
      do await pause()
      while (computing)
    }
    if (index < song.expected.length) take(follower.settle(ear.time), ear.time)
    if (!scene.plays && index >= song.expected.length) {
      index = 0
      follow()
    }
  }
  tally.seconds += audio.length / SR
  if (scene.plays && !scene.shift) {
    advancedAt.forEach(
      (t, i) =>
        Number.isNaN(t) && log?.push(`${song.id} missed #${i} at ${strikes[i].toFixed(2)}: ${song.expected[i].notes}`),
    )
    tally.notes += song.expected.length
    tally.onTime += advancedAt.filter((t) => !Number.isNaN(t)).length
  }
}
