import { midiToFreq } from "./notes"
import { getAudioContext, whenAwake } from "./session"
import calibration from "@openpiano/audio/calibration.json"
import { Instrument } from "@openpiano/audio/instrument"
import type { Bank } from "@openpiano/audio/types"

type Piano = { context: AudioContext; instrument: Instrument; synthOut: GainNode }

let piano: Piano | null = null

function pianoOn(context: AudioContext): Piano {
  if (piano?.context === context) return piano
  const synthOut = context.createGain()
  synthOut.gain.value = 0.55
  const comp = context.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 4
  synthOut.connect(comp).connect(context.destination)
  piano = { context, synthOut, instrument: new Instrument(context, bank, 0.85, true) }
  return piano
}

const { layers, keys } = calibration
const SHIPPED_LAYERS = [7, 10, 13]

const buffers = new Map<string, AudioBuffer>()
const loading = new Map<string, Promise<void>>()
let decoder: OfflineAudioContext | null = null

const bank: Bank = {
  has: (name) => buffers.has(name),
  get: (name) => {
    const b = buffers.get(name)
    if (!b) throw new Error("The piano recording is not ready.")
    return b
  },
}

function layerFor(velocity: number) {
  const midiVel = Math.max(1, Math.min(127, Math.round(velocity * 127)))
  let layer = layers.length
  for (let i = 0; i < layers.length; i++) {
    if (midiVel <= layers[i]) {
      layer = i + 1
      break
    }
  }
  return SHIPPED_LAYERS.reduce((best, l) => (Math.abs(l - layer) < Math.abs(best - layer) ? l : best))
}

function sampleName(midi: number, velocity: number) {
  const cal = keys[midi - 21]
  return { cal, layer: layerFor(velocity), name: `${cal.root}-${layerFor(velocity)}` }
}

type Calibration = (typeof keys)[number]

const speedOf = (midi: number, cal: Calibration) => 2 ** ((midi - cal.root + cal.tune / 100) / 12)

const levelOf = (velocity: number, cal: Calibration, layer: number) =>
  (0.012 + 0.72 * velocity ** 1.48) * 10 ** (cal.gains[layer - 1] / 20)

function loadSample(name: string): Promise<void> {
  if (buffers.has(name)) return Promise.resolve()
  let job = loading.get(name)
  if (job) return job
  job = (async () => {
    const res = await fetch(`/piano/${name}.mp3`)
    if (!res.ok) throw new Error(res.statusText)
    const data = await res.arrayBuffer()
    decoder ??= new OfflineAudioContext(2, 1, 44100)
    buffers.set(name, await decoder.decodeAudioData(data))
  })()
    .catch(() => {})
    .finally(() => loading.delete(name))
  loading.set(name, job)
  return job
}

export const VELOCITY = { note: 0.8, chord: 0.6 }
const LIVE_VELOCITY = { soft: 0.35, middle: 0.62, loud: 0.95 }
const HELD_SYNTH_SECONDS = 1.2

export function preloadMidis(midis: Iterable<number>, velocities = [VELOCITY.note, VELOCITY.chord]) {
  const names = new Set<string>()
  for (const m of midis) {
    if (m < 21 || m > 108) continue
    for (const v of velocities) names.add(sampleName(m, v).name)
  }
  return Promise.all([...names].map(loadSample)).then(() => undefined)
}

export function playMidi(midi: number, when = 0, duration = 1.2, velocity = VELOCITY.note) {
  whenAwake(() => strike(midi, when, duration, velocity))
}

export function preloadKeyboard(lessonMidis: Iterable<number>) {
  const everyKey = keys.map((_, i) => i + 21)
  const { soft, middle, loud } = LIVE_VELOCITY
  return preloadMidis(lessonMidis, [middle, soft, loud]).then(() => preloadMidis(everyKey, [middle]))
}

export function holdMidi(midi: number, velocity: number): () => void {
  let damp: (() => void) | null = null
  let released = false
  whenAwake(() => {
    if (!released) damp = strikeHeld(midi, velocity)
  }, true)
  return () => {
    released = true
    damp?.()
    damp = null
  }
}

function strikeHeld(midi: number, velocity: number): () => void {
  const ac = getAudioContext()
  const { instrument, synthOut } = pianoOn(ac)
  if (midi >= 21 && midi <= 108) {
    const wanted = sampleName(midi, velocity)
    const { cal } = wanted
    const layer = [wanted.layer, ...SHIPPED_LAYERS].find((l) => buffers.has(`${cal.root}-${l}`))
    if (layer !== wanted.layer) void loadSample(wanted.name)
    if (layer) {
      return instrument.hold({
        sample: `${cal.root}-${layer}`,
        speed: speedOf(midi, cal),
        level: levelOf(velocity, cal, layer),
        decay: cal.release,
      })
    }
  }
  const voice = synthVoice(synthOut, midi, ac.currentTime, HELD_SYNTH_SECONDS, velocity)
  return () => dampSynth(voice, ac.currentTime, velocity)
}

function strike(midi: number, when: number, duration: number, velocity: number) {
  const ac = getAudioContext()
  const { instrument, synthOut } = pianoOn(ac)
  const delay = Math.max(0, when)
  if (midi >= 21 && midi <= 108) {
    const { cal, layer, name } = sampleName(midi, velocity)
    if (buffers.has(name)) {
      instrument.schedule(
        {
          time: delay,
          sample: name,
          speed: speedOf(midi, cal),
          level: levelOf(velocity, cal, layer),
          offset: 0,
          length: Infinity,
          release: delay + duration,
          decay: cal.release,
        },
        ac.currentTime,
        1,
        ac.currentTime,
      )
      return
    }
    void loadSample(name)
  }
  playSynth(synthOut, midi, ac.currentTime + delay, duration, velocity)
}

export function playChord(midis: number[], when = 0, duration = 1.2) {
  midis.forEach((m, i) => playMidi(m, when + i * 0.012, duration, VELOCITY.chord))
}

const PARTIALS = [
  { mult: 1, gain: 1, decay: 1 },
  { mult: 2, gain: 0.42, decay: 0.55 },
  { mult: 3, gain: 0.18, decay: 0.35 },
  { mult: 4, gain: 0.08, decay: 0.25 },
]

function playSynth(out: GainNode, midi: number, t0: number, duration: number, velocity: number) {
  dampSynth(synthVoice(out, midi, t0, duration, velocity), t0 + duration, velocity)
}

function dampSynth(voice: GainNode, at: number, velocity: number) {
  voice.gain.setValueAtTime(velocity * 0.32, at)
  voice.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
}

function synthVoice(out: GainNode, midi: number, t0: number, duration: number, velocity: number) {
  const ac = out.context
  const freq = midiToFreq(midi)
  const ring = Math.min(4, Math.max(0.9, duration + 2.2 - (midi - 48) / 24))
  const voice = ac.createGain()
  voice.gain.value = velocity * 0.32
  voice.connect(out)
  for (const p of PARTIALS) {
    const osc = ac.createOscillator()
    osc.type = "sine"
    osc.frequency.value = freq * p.mult * (1 + (p.mult - 1) * 0.0008)
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(p.gain, t0 + 0.006)
    g.gain.exponentialRampToValueAtTime(p.gain * 0.35, t0 + 0.25 * p.decay)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ring * p.decay)
    osc.connect(g).connect(voice)
    osc.start(t0)
    osc.stop(t0 + ring * p.decay + 0.05)
  }
  return voice
}
