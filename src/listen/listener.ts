import { Ear } from "./ear"
import { listenRange } from "./expected"
import { Follower, type FollowResult, type KeyFlash } from "./follower"
import type { Expected, HeardKey } from "./judge"
import { isIOS } from "@/lib/platform"
import { MicInput } from "./mic"
import { connectMidi, MidiInput, type MidiHandlers } from "./midi"
import { loadModel, TOO_SLOW_MS, type WorkerRunner } from "./mlClient"
import { loadLoudness, saveLoudness, type PianoProfile } from "./profile"

export type Source = "mic" | "midi"
export type Engine = "model" | "light"

export type ListenerEvents = {
  onAdvance: (to: number, skipped: number) => void
  onFeedback: (r: Extract<FollowResult, { kind: "feedback" }>["heard"]) => void
  onKeys: (keys: KeyFlash[]) => void
  onLevel?: (level: number) => void
  onEngine?: (engine: Engine, note?: string) => void
  onLost?: () => void
  keyboard?: Required<MidiHandlers>
}

const ROUTE_CHANGE_SECONDS = 0.15

export class Listener {
  readonly source: Source
  private readonly events: ListenerEvents
  private follower: Follower
  private ear: Ear | null = null
  private mic: MicInput | null = null
  private midi: MidiInput | null = null
  private model: WorkerRunner | null = null
  engine: Engine = "light"
  private seq: (Expected | null)[] = []
  private index = 0
  private ignoreUntil = 0
  private settleTimer = 0
  private levelTimer = 0
  private resumeTimer = 0
  private stopped = false

  constructor(source: Source, events: ListenerEvents) {
    this.source = source
    this.events = events
    this.follower = this.makeFollower()
  }

  private makeFollower() {
    return new Follower({
      octaveTolerant: this.source === "mic",
      confirmations: this.source === "midi" || this.engine === "model" ? 1 : 2,
    })
  }

  async start(profile: PianoProfile | null): Promise<void> {
    if (this.source === "midi") {
      const { status } = await connectMidi(true)
      if (this.stopped) return
      if (status !== "ready") throw new Error("The browser did not allow MIDI.")
      const { keyboard } = this.events
      this.midi = new MidiInput({
        ...keyboard,
        onNoteOn: (midi, velocity) => {
          keyboard?.onNoteOn(midi, velocity)
          this.heard([{ midi, strength: 1 }], performance.now() / 1000, false)
        },
      })
      this.midi.start()
      this.settleTimer = window.setInterval(() => this.settle(performance.now() / 1000), 150)
      return
    }
    const mic = new MicInput(
      (chunk) => this.onChunk(chunk),
      () => this.events.onLost?.(),
    )
    this.mic = mic
    const modelLoading = loadModel()
    const sampleRate = await mic.start()
    if (this.stopped) {
      mic.stop()
      return
    }
    document.addEventListener("visibilitychange", this.onVisibility)
    this.ear = new Ear({
      sampleRate,
      noiseRms: profile?.noiseRms,
      cents: profile?.cents,
      loudness: loadLoudness(),
      favoured: () => this.follower.favoured,
      onKeys: (keys, time, sustain) => this.heard(keys, time, sustain),
    })
    this.applyFollow()
    void modelLoading.then((m) => {
      if (this.stopped) return
      this.model = m
      if (m) this.setEngine("model")
      else this.events.onEngine?.("light", "Using simpler listening on this phone.")
    })
    this.settleTimer = window.setInterval(() => this.ear && this.settle(this.ear.time), 150)
    this.levelTimer = window.setInterval(() => {
      const level = this.ear?.detector.takeLevel() ?? 0
      this.events.onLevel?.(Math.min(1, Math.sqrt(level) * 2.2))
    }, 80)
  }

  private setEngine(engine: Engine, note?: string) {
    this.engine = engine
    if (this.ear) this.ear.model = engine === "model" ? this.model : null
    this.follower = this.makeFollower()
    this.applyFollow()
    this.events.onEngine?.(engine, note)
  }

  follow(seq: (Expected | null)[], index: number) {
    this.seq = seq
    this.index = index
    this.applyFollow()
  }

  private applyFollow() {
    this.follower.follow(this.seq, this.index)
    const detector = this.ear?.detector
    if (!detector) return
    const now = this.seq[this.index]
    detector.expected = this.follower.favoured
    detector.range = now?.notes.length ? listenRange(now) : [28, 100]
  }

  pauseFor(seconds: number): number {
    window.clearTimeout(this.resumeTimer)
    if (this.source === "midi") return 0
    this.ignoreUntil = performance.now() / 1000 + seconds
    this.ear?.reset()
    if (!isIOS || !this.mic) return 0
    this.mic.stop()
    this.resumeTimer = window.setTimeout(() => void this.reopenMic(), seconds * 1000)
    return ROUTE_CHANGE_SECONDS
  }

  private onVisibility = () => {
    if (!isIOS || !this.mic) return
    window.clearTimeout(this.resumeTimer)
    if (document.hidden) this.mic.stop()
    else void this.reopenMic()
  }

  private async reopenMic() {
    if (this.stopped || !this.mic || document.hidden) return
    try {
      await this.mic.start()
    } catch {
      if (!this.stopped) this.events.onLost?.()
    }
  }

  private isPaused() {
    return performance.now() / 1000 < this.ignoreUntil
  }

  private onChunk(chunk: Float32Array) {
    this.ear?.push(chunk, this.isPaused())
    if (this.engine === "model" && this.model && this.model.times.length >= 4 && this.model.typicalMs > TOO_SLOW_MS) {
      console.info(`[listen] model too slow (${Math.round(this.model.typicalMs)} ms), using the light listener`)
      this.setEngine("light", "Switched to simpler listening to keep up on this phone.")
    }
  }

  private heard(notes: HeardKey[], time: number, sustain: boolean) {
    if (this.stopped || this.isPaused()) return
    const strongest = Math.max(...notes.map((n) => n.strength))
    const clear = sustain ? [] : notes.filter((n) => n.strength >= 0.45 * strongest).map((n) => n.midi)
    const result = this.follower.add(notes, time, sustain)
    const keys = this.follower.toShow(clear, result)
    if (keys.length) this.events.onKeys(keys)
    this.handle(result)
  }

  private handle(r: FollowResult | null) {
    if (!r) return
    if (r.kind === "advance") {
      this.index = r.to
      this.applyFollow()
      this.events.onAdvance(r.to, r.skipped)
    } else this.events.onFeedback(r.heard)
  }

  private settle(time: number) {
    this.handle(this.follower.settle(time))
  }

  stop() {
    this.stopped = true
    if (this.ear?.learnedLoudness) saveLoudness(this.ear.learnedLoudness)
    document.removeEventListener("visibilitychange", this.onVisibility)
    window.clearInterval(this.settleTimer)
    window.clearInterval(this.levelTimer)
    window.clearTimeout(this.resumeTimer)
    this.mic?.stop()
    this.midi?.stop()
    this.mic = null
    this.midi = null
    this.ear = null
  }
}
