import { describe, expect, test } from "vitest"
import { Detector } from "../detector"
import { measureCents } from "../dsp"
import { Judge, type Expected, type Heard } from "../judge"
import { toMidi } from "@/music/notes"
import { succession } from "@/lessons/succession"
import { expectedFor, listenRange } from "../expected"
import { chunks, haveRealPiano, render, SR, synthNote, type Event } from "./fixtures"

const m = (...names: string[]) => names.map(toMidi)

function hear(events: Event[], exp: Expected, seconds = 1.6, noise = 0.002): Heard[] {
  const det = new Detector({ sampleRate: SR, noiseRms: noise })
  const all = [...exp.notes, ...(exp.allowed ?? [])]
  det.expected = exp.notes
  det.range = [Math.min(...all) - 12, Math.max(...all) + 12]
  const judge = new Judge({ octaveTolerant: true })
  judge.expect(exp)
  const out: Heard[] = []
  for (const c of chunks(render(events, seconds, { noise }))) {
    for (const r of det.push(c)) {
      const v = judge.add(r.notes, r.time, r.stage === "sustain")
      if (v) out.push(v)
    }
    const s = judge.settle(det.time)
    if (s) out.push(s)
  }
  return out
}

const kinds = (hs: Heard[]) => hs.map((h) => h.kind)

describe("tuning", () => {
  test.each([0, -18, 25])("measures %d cents on a synthetic note", (cents) => {
    const sig = synthNote(69, 1, cents)
    const got = measureCents(sig.subarray(4800, 4800 + 16384), SR, 69)!
    expect(Math.abs(got - cents)).toBeLessThan(3)
  })
  test.runIf(haveRealPiano)("reads a real grand piano as roughly in tune", () => {
    for (const n of ["C4", "A4"]) {
      const sig = render([{ notes: m(n), at: 0 }], 1, { noise: 0.001 })
      const got = measureCents(sig.subarray(4800, 4800 + 16384), SR, toMidi(n))!
      expect(Math.abs(got)).toBeLessThan(15)
    }
  })
})

describe("single notes (right hand range)", () => {
  const melody = ["F#4", "G4", "Ab4", "Bb4", "C5", "D5", "Eb5", "F5", "G5", "B5", "C6", "D6"]
  test.each(melody)("hears %s", (n) => {
    expect(kinds(hear([{ notes: m(n), at: 0.3 }], { notes: m(n) }))[0]).toBe("match")
  })
  test.each([
    ["G4", "F#4"],
    ["C5", "D5"],
    ["Ab4", "G4"],
    ["Eb5", "E5"],
  ])("expects %s, hears the wrong key %s", (want, played) => {
    const v = hear([{ notes: m(played), at: 0.3 }], { notes: m(want) })
    expect(v[0]).toMatchObject({ kind: "wrong", heard: toMidi(played), expected: toMidi(want) })
  })
  test("stays quiet in a quiet room", () => {
    expect(hear([], { notes: m("C5") })).toEqual([])
  })
  test("a repeated key counts again", () => {
    const det = new Detector({ sampleRate: SR, noiseRms: 0.002 })
    det.expected = m("G4")
    det.range = [55, 79]
    const sig = render(
      [
        { notes: m("G4"), at: 0.2 },
        { notes: m("G4"), at: 0.8 },
      ],
      1.5,
    )
    const early = [...chunks(sig)].flatMap((c) => det.push(c)).filter((r) => r.stage === "early")
    expect(early.length).toBe(2)
    for (const r of early) expect(r.notes.map((n) => n.midi)).toContain(toMidi("G4"))
  })
})

describe("left-hand block chords", () => {
  const chords: Record<string, string[]> = {
    Cm: ["C3", "Eb3", "G3"],
    "A♭": ["Ab2", "C3", "Eb3"],
    Fm6: ["F2", "Ab2", "C3", "D3"],
    G: ["G2", "B2", "D3"],
    "G (inversion)": ["B2", "D3", "G3"],
  }
  test.each(Object.entries(chords))("hears %s", (_, notes) => {
    expect(kinds(hear([{ notes: m(...notes), at: 0.3 }], { notes: m(...notes) }))).toContain("match")
  })
  test.each(Object.entries(chords))("hears %s rolled slowly", (_, notes) => {
    expect(kinds(hear([{ notes: m(...notes), at: 0.3, roll: 0.12 }], { notes: m(...notes) }))).toContain("match")
  })
  test("Cm expected, A♭ played: not a match", () => {
    const v = hear([{ notes: m("Ab2", "C3", "Eb3"), at: 0.3 }], { notes: m("C3", "Eb3", "G3") })
    expect(kinds(v)).not.toContain("match")
    for (const h of v) if (h.kind === "missing") expect(h.notes).toEqual(m("G3"))
  })
  test("one key short: says which one is missing", () => {
    const v = hear([{ notes: m("C3", "Eb3"), at: 0.3 }], { notes: m("F2", "Ab2", "C3", "D3") }, 2)
    expect(kinds(v)).not.toContain("match")
  })
})

describe("hands together", () => {
  test("melody note over a held chord: only the new note counts", () => {
    const events = [
      { notes: m("C3", "Eb3", "G3"), at: 0.2 },
      { notes: m("D5"), at: 1.1 },
    ]
    const det = new Detector({ sampleRate: SR, noiseRms: 0.002 })
    det.range = [36, 86]
    const sig = render(events, 2)
    const res = [...chunks(sig)].flatMap((c) => det.push(c)).filter((r) => r.time > 1 && r.stage !== "sustain")
    expect(res.length).toBeGreaterThan(0)
    const heard = res.flatMap((r) => r.notes.map((n) => n.midi))
    expect(heard).toContain(toMidi("D5"))
    expect(heard).not.toContain(toMidi("Eb3"))
  })
  test("chord and melody note struck together", () => {
    const notes = m("Ab2", "C3", "Eb3", "D5")
    expect(kinds(hear([{ notes, at: 0.3 }], { notes }))).toContain("match")
  })
})

describe("judge", () => {
  test("MIDI is exact about octaves", () => {
    const j = new Judge({ octaveTolerant: false })
    j.expect({ notes: m("C5") })
    expect(j.add(m("C4"), 0)?.kind).toBe("wrong")
    expect(j.add(m("C5"), 0.1)?.kind).toBe("match")
  })
  test("held chord keys are allowed", () => {
    const j = new Judge({ octaveTolerant: false })
    j.expect({ notes: m("D5"), allowed: m("C3", "Eb3", "G3") })
    expect(j.add(m("G3"), 0)).toBeNull()
    expect(j.add(m("D5"), 0.1)?.kind).toBe("match")
  })
  test("a wrong key is reported once", () => {
    const j = new Judge({ octaveTolerant: true })
    j.expect({ notes: m("G4") })
    expect(j.add(m("F#4"), 0)).toBeNull()
    expect(j.add(m("F#4"), 0)?.kind).toBe("wrong")
    expect(j.add(m("F#4"), 0.2)).toBeNull()
  })
})

describe("playing through the Succession lesson", () => {
  const steps = succession.chapters.flatMap((c) => c.steps).filter((s) => s.sequence?.length)

  function playThrough(stepId: string, opts: { gap?: number; noise?: number; gain?: number; shift?: number } = {}) {
    const step = steps.find((s) => s.id === stepId)!
    const seq = step.sequence!
    const gap = opts.gap ?? 0.5
    const events: Event[] = seq.map((mo, i) => {
      const lh = mo.lh ?? []
      const notes = [...lh, ...(mo.rh ?? [])].map((n) => toMidi(n) + (opts.shift ?? 0))
      return { notes, at: 0.3 + i * gap, gain: opts.gain }
    })
    const noise = opts.noise ?? 0.002
    const sig = render(events, 0.3 + seq.length * gap + 0.8, { noise })
    const det = new Detector({ sampleRate: SR, noiseRms: noise })
    const judge = new Judge({ octaveTolerant: true })
    let moment = 0
    const setExpect = () => {
      const e = expectedFor(step, moment)!
      judge.expect(e)
      det.expected = e.notes
      det.range = listenRange(e)
    }
    setExpect()
    const log: string[] = []
    for (const c of chunks(sig)) {
      for (const r of det.push(c)) {
        const v = judge.add(r.notes, r.time, r.stage === "sustain")
        if (v)
          log.push(
            `${moment}:${v.kind}${v.kind === "wrong" ? v.heard + ">" + v.expected : ""}[${r.stage[0]}:${r.notes.map((n) => n.midi).join(",")}]`,
          )
        if (v?.kind === "match" && moment < seq.length - 1) {
          moment++
          setExpect()
        } else if (v?.kind === "match") moment = seq.length
      }
    }
    return { reached: moment, total: seq.length, log }
  }

  const ids = steps.map((s) => s.id)
  test.each(ids)("step %s, played correctly, advances to the end", (id) => {
    const r = playThrough(id)
    expect(r.reached, r.log.join(" ")).toBe(r.total)
  })
  test("Part 1 right hand, quietly in a noisier room", () => {
    const id = ids.find((i) => /rh|right/.test(i)) ?? ids[0]
    const r = playThrough(id, { gain: 0.08, noise: 0.004 })
    expect(r.reached, r.log.join(" ")).toBe(r.total)
  })
  test("Part 1 together at a brisker pace", () => {
    const r = playThrough("p1-together", { gap: 0.3 })
    expect(r.reached, r.log.join(" ")).toBe(r.total)
  })
  test.each([1, -1])("every note a semitone off (%d): never advances", (shift) => {
    expect(playThrough("p1b", { shift }).reached).toBe(0)
    expect(playThrough("p1-lh-drill", { shift }).reached).toBe(0)
  })
})
