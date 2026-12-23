import { Detector, type StrikeResult } from "./detector"
import type { HeardKey } from "./judge"
import {
  isFavoured,
  keyEvidence,
  MODEL_RATE,
  MODEL_SAMPLES,
  modelWindow,
  TAIL_SECONDS,
  THRESHOLDS,
  type Activations,
  type ModelRunner,
} from "./ml"
import { median } from "./stats"
import { pianoScore, viewStrike, type StrikeView } from "./strike"

export type EarOptions = {
  sampleRate: number
  noiseRms?: number
  cents?: number
  loudness?: number | null
  favoured: () => number[]
  onKeys: (keys: HeardKey[], time: number, sustain: boolean) => void
}

type Candidate = { midi: number; strength: number; expected: boolean }

type Strike = { sample: number; time: number; view: StrikeView }

const MAX_WAITING = 3

const SCORES = {
  expected: 0,
  expectedBeforeLoudness: 1,
  chordAnchor: 1,
  chordMate: -3,
  other: 2.5,
  sure: 1.5,
  learn: 2,
}

const QUIET = {
  softest: -14,
  penaltyPerDecibel: 0.3,
  largestPenalty: 2.2,
  ignored: -32,
  recheckEvery: 4,
}

const REMEMBERED_STRIKES = 9
const NEEDED_TO_TRUST = 2

export class Ear {
  readonly detector: Detector
  model: ModelRunner | null = null
  private readonly options: EarOptions
  private arriving: { sample: number; time: number }[] = []
  private waiting: Strike[] = []
  private heldBack: StrikeResult[] = []
  private busy = false
  private epoch = 0
  private quietStrikes = 0
  private learned = 0
  private strikeLevels: number[]

  constructor(options: EarOptions) {
    this.options = options
    this.detector = new Detector(options)
    this.strikeLevels = options.loudness == null ? [] : Array<number>(NEEDED_TO_TRUST).fill(options.loudness)
  }

  get time() {
    return this.detector.time
  }

  get loudness(): number | null {
    return this.strikeLevels.length < NEEDED_TO_TRUST ? null : median(this.strikeLevels)
  }

  get learnedLoudness(): number | null {
    return this.learned >= NEEDED_TO_TRUST ? this.loudness : null
  }

  reset() {
    this.arriving = []
    this.waiting = []
    this.heldBack = []
    this.epoch++
  }

  push(chunk: Float32Array, muted = false) {
    const { detector } = this
    const results = detector.push(chunk)
    if (muted) return
    if (!this.model) {
      this.pushWithoutModel(results)
      return
    }
    for (const r of results) {
      if (r.stage === "early") this.arriving.push({ sample: Math.round(r.time * detector.sampleRate), time: r.time })
    }
    const tail = Math.round(TAIL_SECONDS * detector.sampleRate)
    while (this.arriving.length && detector.samples >= this.arriving[0].sample + tail)
      this.consider(this.arriving.shift()!)
    void this.work()
  }

  private pushWithoutModel(results: StrikeResult[]) {
    const { detector } = this
    this.heldBack.push(...results)
    while (this.heldBack.length && detector.time >= this.heldBack[0].time + TAIL_SECONDS) {
      const { notes, time, stage } = this.heldBack.shift()!
      const favoured = this.options.favoured()
      const keys = notes.map((n) => ({ ...n, expected: isFavoured(n.midi, favoured) }))
      const struck = this.struckKeys(keys, this.view(Math.round(time * detector.sampleRate)))
      if (struck.length) this.options.onKeys(struck, time, stage === "sustain")
    }
  }

  private relative(loudness: number): number {
    return this.loudness === null ? 0 : loudness - this.loudness
  }

  private consider(strike: { sample: number; time: number }) {
    const view = this.view(strike.sample)
    if (this.relative(view.loudness) < QUIET.ignored && ++this.quietStrikes % QUIET.recheckEvery) return
    this.waiting.push({ ...strike, view })
    if (this.waiting.length > MAX_WAITING) {
      const quietest = this.waiting.reduce((a, b) => (b.view.loudness < a.view.loudness ? b : a))
      this.waiting.splice(this.waiting.indexOf(quietest), 1)
    }
  }

  private view(sample: number) {
    const rate = this.detector.sampleRate
    const before = Math.round(0.2 * rate)
    return viewStrike(this.detector.snapshot(sample - before, before + Math.round(TAIL_SECONDS * rate)), rate, before)
  }

  private async work() {
    if (this.busy) return
    this.busy = true
    try {
      while (this.model && this.waiting.length) await this.judge(this.model, this.waiting.shift()!)
    } finally {
      this.busy = false
    }
  }

  private async judge(model: ModelRunner, { sample, time, view }: Strike) {
    const { detector, epoch } = this
    const rate = detector.sampleRate
    const tail = Math.round(TAIL_SECONDS * rate)
    const length = Math.ceil((MODEL_SAMPLES / MODEL_RATE) * rate) + 64 + tail
    const start = sample + tail - length
    const window = modelWindow(detector.snapshot(start, length), rate, sample - start)
    const activations = await model.run(new Float32Array(window))
    if (epoch !== this.epoch) return

    const favoured = this.options.favoured()
    const keys = keyEvidence(activations)
      .map((e) => ({ ...e, strength: e.onset, expected: isFavoured(e.midi, favoured) }))
      .filter((e) =>
        e.expected ? e.onset >= THRESHOLDS.expected : e.onset >= THRESHOLDS.other && e.frame >= THRESHOLDS.otherFrame,
      )
    const struck = this.struckKeys(keys, view, activations)
    if (struck.length) this.options.onKeys(struck, time, false)
  }

  private struckKeys(keys: Candidate[], view: StrikeView, activations?: Activations): HeardKey[] {
    const shortfall = Math.max(0, QUIET.softest - this.relative(view.loudness))
    const penalty = Math.min(QUIET.largestPenalty, shortfall * QUIET.penaltyPerDecibel)
    const scored = keys.map((key) => {
      const shape = pianoScore(view, key.midi, this.detector.cents, activations)
      return { ...key, shape, score: shape - penalty }
    })
    const expected = scored.filter((k) => k.expected)
    if (expected.some((k) => k.shape >= SCORES.learn)) this.learn(view.loudness)
    const chordRings = expected.some((k) => k.score >= SCORES.chordAnchor)
    const needed = this.loudness === null ? SCORES.expectedBeforeLoudness : SCORES.expected
    return scored
      .filter((k) => {
        if (!k.expected) return k.score >= SCORES.other
        return k.score >= needed || (chordRings && k.shape >= SCORES.chordMate)
      })
      .map((k) => ({ midi: k.midi, strength: k.strength, sure: k.score >= SCORES.sure }))
      .sort((a, b) => b.strength - a.strength)
  }

  private learn(loudness: number) {
    this.learned++
    this.strikeLevels.push(loudness)
    if (this.strikeLevels.length > REMEMBERED_STRIKES) this.strikeLevels.shift()
  }
}
