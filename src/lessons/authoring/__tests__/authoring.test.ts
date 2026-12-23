import { describe, expect, it } from "vitest"
import { flatten, heldRightHand, marksFor } from "@/features/player/engine"
import { succession } from "@/lessons/succession"
import { expectedFor } from "@/listen/expected"
import { toMidi } from "@/music/notes"
import { compileLesson, momentsFor } from "../compile"
import { example } from "../example"
import { checkBars, parseLine, prettyChord, strangers } from "../notation"
import { reviewDraft } from "../review"
import { draftSchema, type Draft, type PlayStep } from "../schema"

const play = (over: Partial<PlayStep>): PlayStep => ({
  id: "p",
  type: "play",
  title: "T",
  text: "Use your thumb.",
  hands: "both",
  phrases: ["a"],
  ...over,
})
const draft = (change: (d: Draft) => void): Draft => {
  const d = structuredClone(example)
  change(d)
  return d
}
const problems = (d: Draft) =>
  reviewDraft(d)
    .errors.map((e) => `${e.where}: ${e.message}`)
    .join("\n")
const advice = (d: Draft) =>
  reviewDraft(d)
    .advice.map((e) => `${e.where}: ${e.message}`)
    .join("\n")
const step = (d: Draft, id: string) => d.chapters.flatMap((c) => c.steps).find((s) => s.id === id)!

describe("notation", () => {
  it("reads lengths, chords, hints with spaces, rests and holds", () => {
    const errors: string[] = []
    const line = parseLine("C5:1.25(start here) Cm=C3+Eb3+G3:1/3 R:.5 F#4 | ~:2", errors)
    expect(errors).toEqual([])
    expect(line.hits).toEqual([
      { at: 0, ticks: 1200, notes: ["C5"], hint: "start here" },
      { at: 1200, ticks: 320, notes: ["C3", "Eb3", "G3"], chord: "Cm" },
      { at: 2000, ticks: 2880, notes: ["F#4"] },
    ])
  })
  it.each(["H4:1", "C5:0", "C5:x", "c4:1", "~:1", "C4+C4:1", "C9:1", "C4:1/0", "D8:1"])("rejects %s", (text) => {
    const errors: string[] = []
    parseLine(text, errors)
    expect(errors).toHaveLength(1)
  })
  it("checks full bars but allows a pickup and a short ending", () => {
    const check = (text: string, time: string) => {
      const errors: string[] = []
      checkBars(parseLine(text, errors), time, errors)
      return errors
    }
    expect(check("G4 | C5:4 | C5:2", "4/4")).toEqual([])
    expect(check("C5:1.5 D5:1.5 | C5:3", "6/8")).toEqual([])
    expect(check("G4 | C5:3 | C5:2", "4/4")[0]).toContain("Bar 2")
    expect(check("G4:5 | C5:4", "4/4")[0]).toContain("Bar 1")
  })
  it("names chords and spots notes that don't belong", () => {
    expect(prettyChord("Abm7b5/Eb")).toBe("A♭m7♭5/E♭")
    expect(prettyChord("Bb")).toBe("B♭")
    expect(strangers("Cm", ["C3", "E3", "G3"])).toEqual(["E3"])
    expect(strangers("Fm6", ["F2", "Ab2", "C3", "D3"])).toEqual([])
    expect(strangers("C/Bb", ["Bb2", "C3"])).toEqual([])
    expect(strangers("Weird", ["C3"])).toEqual([])
  })
})

describe("compile", () => {
  it("writes the Succession lesson's music exactly", () => {
    const phrases = {
      hook: { rh: "C5:1.25(start) B4:0.125(quick) C5:0.125 D5:0.25 C5:0.25", lh: "Cm=C3+Eb3+G3:1.5 Ab=Ab2+C3+Eb3:0.5" },
      walk: { rh: "Bb4:0.25 Ab4:0.25 F#4:0.25 G4:0.25 Ab4:0.25 G4:0.75", lh: "R:2" },
    }
    const both = flatten(succession).find((s) => s.step.id === "p1-together")!.step.sequence!
    const clean = (m: object) => JSON.parse(JSON.stringify(m, (key, value) => (key === "fingers" ? undefined : value)))
    expect(momentsFor({ phrases }, play({ phrases: ["hook", "walk"] }))).toEqual(clean(both))
  })
  it("keeps a long note ringing over a moving left hand, and cuts it for a rest", () => {
    const seq = momentsFor({ phrases: { a: { rh: "C5:2 R:1 D5:1", lh: "C3 E3 G3 E3" } } }, play({}))
    expect(seq).toEqual([
      { rh: ["C5"], lh: ["C3"], beats: 1, rhBeats: 2 },
      { lh: ["E3"], beats: 1 },
      { lh: ["G3"], beats: 1 },
      { rh: ["D5"], lh: ["E3"], beats: 1 },
    ])
    expect(heldRightHand(seq, 1)).toEqual(["C5"])
    expect(heldRightHand(seq, 2)).toEqual([])
    const s = { id: "s", kind: "sequence" as const, title: "", body: "", sequence: seq }
    expect(marksFor(s, 1).get(toMidi("C5"))?.state).toBe("held")
    expect(expectedFor(s, 1)).toEqual({ notes: [toMidi("E3")], allowed: [toMidi("C5")] })
  })
  it("plays one hand alone, moved by octaves, without silent gaps in front", () => {
    const phrases = { a: { rh: "R:1 C4:1 D4:2", lh: "C3:4" } }
    expect(momentsFor({ phrases }, play({ hands: "right", octaves: { rh: 1 } }))).toEqual([
      { rh: ["C5"], beats: 1 },
      { rh: ["D5"], beats: 2 },
    ])
  })
  it("fills in every step of the example", () => {
    const lesson = compileLesson("x", example)
    const steps = flatten(lesson)
    expect(steps).toHaveLength(13)
    for (const { step } of steps) expect(!!(step.sequence?.length || step.focus || step.choices)).toBe(true)
  })
})

describe("review", () => {
  it("has nothing to say about the example", () => {
    expect(draftSchema.parse(example)).toEqual(example)
    expect(reviewDraft(example)).toEqual({ errors: [], advice: [] })
  })
  it("stops wrong music", () => {
    expect(problems(draft((d) => (d.phrases.hum.rh = "E4:1 E4:1 F4:1 | G4:4 | G4:4")))).toContain(
      "The right hand lasts 11 beats",
    )
    expect(problems(draft((d) => (d.phrases.hum = {})))).toContain("Write an rh line")
    expect(problems(draft((d) => (d.phrases.hum.lh = "C3+D3+E3+F3+G3+A3:8")))).toContain("five fingers")
  })
  it("stops dead ends and broken links", () => {
    const withChoices = (choices: { label: string; goTo: string; again?: boolean }[]) =>
      problems(draft((d) => Object.assign(step(d, "tune-check"), { choices })))
    expect(
      withChoices([
        { label: "A", goTo: "hum", again: true },
        { label: "B", goTo: "tune", again: true },
      ]),
    ).toContain("stuck")
    expect(
      withChoices([
        { label: "A", goTo: "nope" },
        { label: "B", goTo: "tune", again: true },
      ]),
    ).toContain("no step with that id")
    expect(
      withChoices([
        { label: "A", goTo: "chord-c" },
        { label: "B", goTo: "hum" },
      ]),
    ).toContain('Add "again"')
    expect(problems(draft((d) => (step(d, "answer").id = "question")))).toContain("share this id")
    expect(problems(draft((d) => Object.assign(step(d, "hum"), { phrases: ["toString"] })))).toContain(
      "no phrase called toString",
    )
  })
  it("stops keys and octaves that don't exist", () => {
    expect(problems(draft((d) => Object.assign(step(d, "home"), { rh: ["H4"] })))).toContain("not a key name")
    expect(problems(draft((d) => Object.assign(step(d, "home"), { labels: { A4: "x" } })))).toContain(
      "not one of the lit keys",
    )
    expect(problems(draft((d) => Object.assign(step(d, "tune"), { octaves: { rh: 5 } })))).toContain("off the piano")
  })
  it("advises on teaching order", () => {
    const skipped = draft((d) => {
      d.chapters[0].steps = d.chapters[0].steps.filter((s) => s.id !== "hum")
      d.chapters[1].steps = d.chapters[1].steps.filter((s) => s.id !== "chord-g7" && s.id !== "switch")
      Object.assign(step(d, "both-check"), {
        choices: [
          { label: "A", goTo: "all" },
          { label: "B", goTo: "chord-c", again: true },
        ],
      })
    })
    expect(problems(skipped)).toBe("")
    expect(advice(skipped)).toContain("The left hand meets G7")
    expect(
      advice(draft((d) => step(d, "hum").type === "play" && Object.assign(step(d, "hum"), { hands: "both" }))),
    ).toContain("alone before")
  })
  it("counts only the new notes when parts are joined", () => {
    const joined = (rh: string) =>
      advice(
        draft((d) => {
          d.phrases.link = { rh }
          Object.assign(step(d, "tune"), { phrases: ["hum", "question", "link", "answer"] })
        }),
      )
    expect(joined("C4:2 D4:2")).toBe("")
    expect(joined("C4 D4 E4 F4 | G4 F4 E4 D4 | C4:4")).toContain("9 notes is a lot")
  })
  it("advises on words", () => {
    const say = (over: object) => advice(draft((d) => Object.assign(step(d, "hum"), over)))
    expect(say({ title: "The hook: C · B C D C" })).toContain("note names")
    expect(say({ title: "A walk in the park" })).toBe("")
    expect(say({ text: "Play it legato with your thumb." })).toContain('"legato"')
    expect(say({ tips: undefined })).toContain("Add a tip")
    expect(say({ tips: [{ about: "listen", text: "Soft." }] })).toContain("which finger")
  })
})

describe("very long lessons", () => {
  const repeated = (line: string, times: number) =>
    draft((d) => {
      d.phrases.long = { rh: line }
      Object.assign(step(d, d.chapters[0].steps.find((s) => s.type === "play")!.id), {
        phrases: Array(times).fill("long"),
        notes: undefined,
        hands: "right",
      })
    })
  it("are sent back, counting every repeat and rest", () => {
    expect(problems(repeated("C5 ".repeat(1300), 40))).toMatch(/too much to play/)
    expect(problems(repeated("R ".repeat(1900), 40))).toMatch(/too much to play/)
    expect(problems(repeated("C5 D5 E5 F5", 40))).not.toMatch(/too much/)
  })
})
