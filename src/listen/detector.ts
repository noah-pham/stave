import { detectNotes, rms, spectrum, newEnergy, type Detected } from "./dsp"

export type StrikeResult = {
  time: number
  stage: Stage
  notes: Detected[]
}

export type Stage = "early" | "late" | "sustain"

export type DetectorConfig = {
  sampleRate: number
  noiseRms?: number
  cents?: number
}

const HOP = 512
const FRAME = 2048
const RING = 1 << 17

export class Detector {
  readonly sampleRate: number
  noiseRms: number
  cents: number
  expected: number[] = []
  range: [number, number] = [28, 100]

  private ring = new Float32Array(RING)
  private written = 0
  private hopPosition = 0
  private previousFrame: Float32Array | null = null
  private fluxHistory: number[] = []
  private lastOnset = -Infinity
  private pending: { at: number; stage: Stage; anchor: number }[] = []
  private sustainDelay: number
  private earlyLength: number
  private lateLength: number
  private offset: number
  private levelSum = 0
  private levelCount = 0
  private lowBin: number
  private highBin: number

  constructor(cfg: DetectorConfig) {
    this.sampleRate = cfg.sampleRate
    this.noiseRms = cfg.noiseRms ?? 0.002
    this.cents = cfg.cents ?? 0
    const pow2 = (sec: number) => 1 << Math.round(Math.log2(sec * cfg.sampleRate))
    this.earlyLength = pow2(0.085)
    this.lateLength = pow2(0.17)
    this.offset = Math.round(0.012 * cfg.sampleRate)
    this.sustainDelay = Math.round(0.15 * cfg.sampleRate)
    const binHz = cfg.sampleRate / FRAME
    this.lowBin = Math.max(1, Math.floor(60 / binHz))
    this.highBin = Math.min(FRAME / 2, Math.ceil(5000 / binHz))
  }

  get samples(): number {
    return this.written
  }

  snapshot(start: number, len: number): Float32Array {
    return this.read(start, len)
  }

  get time(): number {
    return this.written / this.sampleRate
  }

  takeLevel(): number {
    const v = this.levelCount ? Math.sqrt(this.levelSum / this.levelCount) : 0
    this.levelSum = 0
    this.levelCount = 0
    return v
  }

  push(chunk: Float32Array): StrikeResult[] {
    const out: StrikeResult[] = []
    for (let i = 0; i < chunk.length; i++) {
      const x = chunk[i]
      this.ring[this.written & (RING - 1)] = x
      this.written++
      this.levelSum += x * x
      this.levelCount++
      if (++this.hopPosition === HOP) {
        this.hopPosition = 0
        this.endHop()
      }
    }
    while (this.pending.length) {
      const p = this.pending[0]
      const len = this.lengthOf(p.stage)
      if (this.written < this.startOf(p) + len) break
      this.pending.shift()
      out.push(this.analyse(p.at, p.stage, len, p.anchor))
    }
    return out
  }

  private endHop() {
    if (this.written < FRAME) return
    const frame = this.read(this.written - FRAME, FRAME)
    const s = spectrum(frame, this.sampleRate, 1)
    const noiseMag = this.noiseRms * 4 * Math.sqrt(0.26 / FRAME)
    const floor = 2.5 * noiseMag
    const log = new Float32Array(this.highBin + 1)
    let flux = 0
    for (let k = this.lowBin; k <= this.highBin; k++) log[k] = Math.log1p(Math.max(0, s.mag[k] - floor) / noiseMag)
    const prev = this.previousFrame
    if (prev) {
      for (let k = this.lowBin; k <= this.highBin; k++) {
        const ref = Math.max(prev[k - 1] ?? 0, prev[k], prev[k + 1] ?? 0)
        flux += Math.max(0, log[k] - ref)
      }
    }
    this.previousFrame = log
    const hist = this.fluxHistory
    const recent = hist.length ? [...hist].sort((a, b) => a - b)[hist.length >> 1] : 0
    hist.push(flux)
    if (hist.length > 12) hist.shift()

    const strong = flux > 8 && flux > recent * 2 + 3
    const gap = this.written - this.lastOnset > 0.07 * this.sampleRate
    if (strong && gap) {
      const at = this.written - HOP
      const anchor = at - this.lastOnset < 0.25 * this.sampleRate ? this.lastOnset : at
      this.lastOnset = at
      this.pending.push({ at, anchor, stage: "early" }, { at, anchor, stage: "late" }, { at, anchor, stage: "sustain" })
      this.pending.sort((a, b) => this.startOf(a) + this.lengthOf(a.stage) - (this.startOf(b) + this.lengthOf(b.stage)))
    }
  }

  private lengthOf(stage: Stage) {
    return stage === "early" ? this.earlyLength : this.lateLength
  }

  private startOf(p: { at: number; stage: Stage }) {
    return p.at + this.offset + (p.stage === "sustain" ? this.sustainDelay : 0)
  }

  private read(start: number, len: number): Float32Array {
    const out = new Float32Array(len)
    const oldest = this.written - RING
    for (let i = 0; i < len; i++) {
      const idx = start + i
      out[i] = idx < Math.max(0, oldest) ? 0 : this.ring[idx & (RING - 1)]
    }
    return out
  }

  private analyse(at: number, stage: Stage, len: number, anchor = at): StrikeResult {
    const sr = this.sampleRate
    const now = this.read(this.startOf({ at, stage }), len)
    const sNow = spectrum(now, sr)
    let input = sNow
    if (stage !== "sustain") {
      const before = this.read(Math.max(0, anchor - len), len)
      const sBefore = rms(before) > this.noiseRms * 2 ? spectrum(before, sr) : null
      input = newEnergy(sNow, sBefore)
    }
    const notes = detectNotes(input, {
      cents: this.cents,
      expected: this.expected,
      range: this.range,
      minSalience: this.noiseRms * 0.9,
    })
    return { time: at / sr, stage, notes }
  }
}
