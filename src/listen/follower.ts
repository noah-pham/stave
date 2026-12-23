import { Judge, type Expected, type Heard, type HeardKey } from "./judge"

export type KeyFlash = { midi: number; ok: boolean }

export type FollowResult = { kind: "advance"; to: number; skipped: number } | { kind: "feedback"; heard: Heard }

const CATCH_UP_REACH = 4

export class Follower {
  private seq: (Expected | null)[] = []
  private index = 0
  private here: Judge
  private ahead: Judge
  private firstMiss = Infinity
  private lastUnmatched: number[] = []
  readonly lookahead: boolean

  constructor(opts: { octaveTolerant: boolean; lookahead?: boolean; confirmations?: number }) {
    this.here = new Judge(opts)
    this.ahead = new Judge(opts)
    this.lookahead = opts.lookahead ?? true
  }

  follow(seq: (Expected | null)[], index: number) {
    this.seq = seq
    this.index = index
    this.here.expect(seq[index] ?? { notes: [] })
    this.firstMiss = Infinity
    this.lastUnmatched = []
    const next = this.lookahead ? seq[index + 1] : null
    this.ahead.expect(next ?? { notes: [] })
  }

  get current(): Expected | null {
    return this.seq[this.index] ?? null
  }

  get favoured(): number[] {
    return [...(this.seq[this.index]?.notes ?? []), ...(this.lookahead ? (this.seq[this.index + 1]?.notes ?? []) : [])]
  }

  canonical(m: number) {
    return this.here.canonical(m)
  }
  classify(m: number) {
    const a = this.here.classify(m)
    return a === "ok" || (this.lookahead && this.ahead.classify(m) === "ok" && this.seq[this.index + 1]) ? "ok" : a
  }

  add(notes: HeardKey[], time: number, sustain: boolean): FollowResult | null {
    const v = this.here.add(notes, time, sustain)
    if (v?.kind === "match") return { kind: "advance", to: this.index + 1, skipped: 0 }
    if (!sustain && notes.length) this.firstMiss = Math.min(this.firstMiss, time)
    const sure = notes.some((n) => n.sure !== false)
    if (sure && this.lookahead && this.seq[this.index + 1]) {
      const w = this.ahead.add(notes, time, sustain)
      if (
        w?.kind === "match" &&
        this.firstMiss < time - 0.05 &&
        !sameKeys(this.seq[this.index]!, this.seq[this.index + 1]!)
      ) {
        return { kind: "advance", to: this.index + 2, skipped: 1 }
      }
    }
    if (sure && !sustain) {
      const caughtUp = this.findPlayer(notes.map((n) => n.midi))
      if (caughtUp !== null) return { kind: "advance", to: caughtUp + 1, skipped: caughtUp - this.index }
    }
    return v ? { kind: "feedback", heard: v } : null
  }

  private findPlayer(heard: number[]): number | null {
    const previous = this.lastUnmatched
    this.lastUnmatched = heard
    if (!this.lookahead || !previous.length) return null
    for (let i = this.index + 2; i <= this.index + CATCH_UP_REACH; i++) {
      const before = this.seq[i - 1]
      const now = this.seq[i]
      if (!before || !now) return null
      if (!sameKeys(before, now) && this.covers(previous, before) && this.covers(heard, now)) return i
    }
    return null
  }

  private covers(heard: number[], expected: Expected): boolean {
    return expected.notes.every((want) => heard.some((h) => this.here.isSameKey(h, want)))
  }

  toShow(heard: number[], result: FollowResult | null): KeyFlash[] {
    if (result?.kind === "advance") {
      return (this.seq[result.to - 1]?.notes ?? []).map((midi) => ({ midi, ok: true }))
    }
    const keys = new Map<number, boolean>()
    for (const m of heard) {
      const midi = this.canonical(m)
      if (this.current?.notes.includes(midi)) keys.set(midi, true)
      else if (this.classify(m) === "wrong") keys.set(midi, false)
    }
    return [...keys].map(([midi, ok]) => ({ midi, ok }))
  }

  settle(time: number): FollowResult | null {
    const v = this.here.settle(time)
    this.ahead.settle(time)
    return v ? { kind: "feedback", heard: v } : null
  }
}

function sameKeys(a: Expected, b: Expected) {
  const pcs = (e: Expected) => [...new Set(e.notes.map((m) => ((m % 12) + 12) % 12))].sort().join()
  return pcs(a) === pcs(b)
}
