export type Expected = {
  notes: number[]
  allowed?: number[]
}

export type HeardKey = { midi: number; strength: number; sure?: boolean }

export type Heard =
  | { kind: "match"; notes: number[] }
  | { kind: "missing"; notes: number[]; heard: number[] }
  | { kind: "wrong"; heard: number; expected: number }

export type JudgeOptions = {
  octaveTolerant: boolean
  chordWindow?: number
  confirmations?: number
}

const pitchClass = (m: number) => ((m % 12) + 12) % 12

export class Judge {
  private expected: Expected = { notes: [] }
  private hits: { midi: number; time: number; sustain: boolean }[] = []
  private wrongReported = new Set<number>()
  private recent: number[][] = []
  private suspects = new Map<number, Map<number, number>>()
  private lastMatch = -Infinity
  readonly octaveTolerant: boolean
  readonly chordWindow: number
  readonly confirmations: number

  constructor(opts: JudgeOptions) {
    this.octaveTolerant = opts.octaveTolerant
    this.chordWindow = opts.chordWindow ?? 0.9
    this.confirmations = opts.confirmations ?? (opts.octaveTolerant ? 2 : 1)
  }

  expect(e: Expected) {
    if (this.expected.notes.length) this.recent = [this.expected.notes, ...this.recent].slice(0, 2)
    this.expected = { notes: [...new Set(e.notes)], allowed: e.allowed }
    this.hits = []
    this.wrongReported.clear()
    this.suspects.clear()
  }

  get current(): Expected {
    return this.expected
  }

  isSameKey(heard: number, want: number): boolean {
    if (heard === want) return true
    return this.octaveTolerant && pitchClass(heard) === pitchClass(want) && Math.abs(heard - want) <= 12
  }

  private explainer(m: number): number | undefined {
    const ok = [...this.expected.notes, ...(this.expected.allowed ?? [])]
    return (
      ok.find((e) => m === e) ??
      ok.find((e) => {
        if (this.isSameKey(m, e)) return true
        if (!this.octaveTolerant) return false
        const d = m - e
        return d === 12 || d === 19 || d === 24 || d === -12
      })
    )
  }

  private isExplained(m: number): boolean {
    return this.explainer(m) !== undefined
  }

  private isEcho(m: number): boolean {
    return this.recent.some((notes) => notes.some((e) => this.isSameKey(m, e) || m - e === 12 || m - e === 19))
  }

  canonical(m: number): number {
    return this.explainer(m) ?? m
  }

  classify(m: number): "ok" | "wrong" {
    return this.isExplained(m) ? "ok" : "wrong"
  }

  add(input: (number | HeardKey)[], time: number, sustain = false): Heard | null {
    if (!this.expected.notes.length || time <= this.lastMatch) return null
    const list = input.map((n) => (typeof n === "number" ? { midi: n, strength: 1 } : n))
    const notes = list.map((n) => n.midi)
    const loudest = Math.max(0, ...list.map((n) => n.strength))
    const confident = new Set(list.filter((n) => n.strength >= 0.45 * loudest).map((n) => n.midi))
    for (const midi of notes) this.hits.push({ midi, time, sustain })
    this.hits = this.hits.filter((h) => time - h.time <= this.chordWindow)

    const want = this.expected.notes
    const has = (list: number[]) => want.filter((w) => list.some((h) => this.isSameKey(h, w)))
    const fresh = has(this.hits.filter((h) => !h.sustain).map((h) => h.midi))
    const got = fresh.length * 2 >= want.length ? has(this.hits.map((h) => h.midi)) : fresh
    if (got.length === want.length) {
      this.lastMatch = Math.max(...this.hits.map((h) => h.time))
      this.hits = []
      this.wrongReported.clear()
      return { kind: "match", notes: want }
    }
    if (sustain) return null

    const strange = notes.filter(
      (m) => confident.has(m) && !this.isExplained(m) && !this.isEcho(m) && !this.wrongReported.has(m),
    )
    let seen = this.suspects.get(time)
    if (!seen) this.suspects.set(time, (seen = new Map()))
    const confirmed: number[] = []
    for (const m of strange) {
      const c = (seen.get(m) ?? 0) + 1
      seen.set(m, c)
      if (c >= this.confirmations) confirmed.push(m)
    }
    if (confirmed.length) {
      const missing = want.filter((w) => !got.includes(w))
      const wrong = confirmed.sort((a, b) => nearest(a, missing) - nearest(b, missing))[0]
      this.wrongReported.add(wrong)
      const target = missing.sort((a, b) => Math.abs(a - wrong) - Math.abs(b - wrong))[0]
      return { kind: "wrong", heard: wrong, expected: target }
    }
    return null
  }

  settle(time: number): Heard | null {
    if (!this.hits.length || !this.expected.notes.length) return null
    const last = Math.max(...this.hits.map((h) => h.time))
    if (time - last < 0.6) return null
    const heard = this.hits.filter((h) => !h.sustain).map((h) => h.midi)
    const want = this.expected.notes
    const got = want.filter((w) => heard.some((h) => this.isSameKey(h, w)))
    this.hits = []
    if (got.length && got.length < want.length) {
      return { kind: "missing", notes: want.filter((w) => !got.includes(w)), heard: got }
    }
    return null
  }
}

function nearest(m: number, list: number[]): number {
  return list.length ? Math.min(...list.map((x) => Math.abs(x - m))) : 0
}
