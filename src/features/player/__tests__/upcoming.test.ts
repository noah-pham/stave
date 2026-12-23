import { describe, expect, it } from "vitest"
import { lessons } from "@/lessons"
import type { Step } from "@/lessons/types"
import { toMidi } from "@/music/notes"
import { flatten, marksFor, withUpcoming } from "../engine"
import { phraseAt, phrasesOf } from "../phrases"

const steps = lessons.flatMap(flatten).map(({ step }) => step)
const stepOf = (lesson: string, id: string) =>
  flatten(lessons.find((l) => l.id === lesson)!).find(({ step }) => step.id === id)!.step

function upcomingFor(step: Step, moment: number) {
  const sequence = step.sequence!
  const phrases = phrasesOf(sequence)
  return withUpcoming(marksFor(step, moment), sequence, moment, phrases[phraseAt(phrases, moment)])
}

describe("phrases", () => {
  it("cover every note of every step once, in groups a learner can hold", () => {
    for (const { sequence } of steps) {
      if (!sequence?.length) continue
      const phrases = phrasesOf(sequence)
      expect(phrases[0].start).toBe(0)
      expect(phrases.at(-1)!.end).toBe(sequence.length)
      phrases.slice(1).forEach((p, i) => expect(p.start).toBe(phrases[i].end))
      phrases.forEach((p) => expect(p.end - p.start).toBeLessThanOrEqual(11))
      if (phrases.length > 1) phrases.forEach((p) => expect(p.end - p.start).toBeGreaterThanOrEqual(4))
    }
  })

  it("break Succession where the music does", () => {
    expect(phrasesOf(stepOf("succession", "full").sequence!)).toEqual([
      { start: 0, end: 11 },
      { start: 11, end: 18 },
      { start: 18, end: 26 },
    ])
  })
})

describe("upcoming keys", () => {
  const hook = stepOf("succession", "p1a")

  it("keep the key to play now loud and the rest of the phrase quiet", () => {
    const marks = upcomingFor(hook, 0)
    expect(marks.get(toMidi("C5"))?.state).toBe("now")
    expect(marks.get(toMidi("B4"))?.state).toBe("soon")
    expect(marks.get(toMidi("D5"))?.state).toBe("later")
  })

  it("fade once nothing more is coming on them", () => {
    expect(upcomingFor(hook, 4).size).toBe(1)
  })

  it("include both hands", () => {
    const marks = upcomingFor(stepOf("succession", "full"), 0)
    expect(marks.get(toMidi("Ab2"))).toMatchObject({ hand: "lh", state: "later" })
    expect(marks.get(toMidi("Bb4"))).toMatchObject({ hand: "rh", state: "later" })
  })
})
