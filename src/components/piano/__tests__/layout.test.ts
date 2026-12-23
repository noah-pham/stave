import { describe, expect, it } from "vitest"
import { flatten, lessonWhiteKeys, momentsOf, rangeFor, stageTimeline } from "@/features/player/engine"
import { lessons } from "@/lessons"
import { KEY_PITCH, shapeHand, skeletonOf } from "../hand/poses"
import { planHands } from "../stage/plan"
import { keyCentre, keyRows, visibleWhites, whiteIndex } from "../layout"

const SCREENS = [
  [375, 175],
  [390, 230],
  [428, 260],
  [768, 300],
]

describe("upright keyboards", () => {
  it.each(SCREENS)("keep every current key in view at %i px wide", (width, height) => {
    for (const lesson of lessons) {
      const steps = flatten(lesson)
      const count = visibleWhites(width, lessonWhiteKeys(steps))
      for (const { step } of steps) {
        const moments = momentsOf(step)
        moments.rh.forEach((_, i) => {
          const rows = keyRows(moments, i, count, height, rangeFor(step))
          for (const hand of ["rh", "lh"] as const) {
            const row = rows.find((r) => !r.hand || r.hand === hand)!
            for (const midi of moments[hand][i]) {
              expect(midi, `${lesson.id} ${step.id} ${i}`).toBeGreaterThanOrEqual(row.from)
              expect(midi, `${lesson.id} ${step.id} ${i}`).toBeLessThanOrEqual(row.to)
            }
          }
          for (const row of rows) expect(whiteIndex(row.to) - whiteIndex(row.from) + 1).toBe(count)
        })
      }
    }
  })

  it("never makes a key narrower than 24 px on a phone", () => {
    for (const width of [320, 375, 390, 402, 430, 440]) expect(width / visibleWhites(width, 31)).toBeGreaterThan(24.5)
  })
})

describe("hand on the flat keys", () => {
  const tipsOf = (keys: { midi: number; finger: number }[], side: number, keyLength: number) =>
    skeletonOf(shapeHand(keys, [], side, true, keyLength)).tips.map((tip) => (tip.x * side) / KEY_PITCH)

  it("puts the thumb on opposite sides for each hand", () => {
    const right = tipsOf([{ midi: 60, finger: 1 }], 1, 6)
    const left = tipsOf([{ midi: 60, finger: 1 }], -1, 6)
    expect(right[0]).toBeCloseTo(keyCentre(60), 0)
    expect(left[0]).toBeCloseTo(keyCentre(60), 0)
    expect(right[4]).toBeGreaterThan(right[0])
    expect(left[4]).toBeLessThan(left[0])
  })

  it.each([4, 5.8, 7.5])("lands every playing finger on its key and never crosses fingers (keys %f long)", (length) => {
    for (const lesson of lessons) {
      for (const { step } of flatten(lesson)) {
        const { notes, at } = stageTimeline(step, 0.5, lesson.handPosition)
        const planned = planHands(notes)
        for (const cursor of at)
          for (const hand of ["rh", "lh"] as const) {
            const keys = planned
              .filter(({ id }) => notes[id].hand === hand)
              .filter(({ id }) => notes[id].time <= cursor && notes[id].time + notes[id].duration >= cursor)
              .map((n) => ({ midi: n.pitch, finger: n.finger as number }))
            if (!keys.length) continue
            const side = hand === "rh" ? 1 : -1
            const tips = tipsOf(keys, side, length)
            const where = `${lesson.id} ${step.id} ${hand} ${cursor}`
            for (const { midi, finger } of keys) {
              expect(Math.abs(tips[finger - 1] - keyCentre(midi)), where).toBeLessThan(0.45)
            }
            for (let i = 2; i < 5; i++) expect((tips[i] - tips[i - 1]) * side, where).toBeGreaterThan(0.2)
          }
      }
    }
  })
})
