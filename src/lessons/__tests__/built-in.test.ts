import { planHands } from "@/components/piano/stage/plan"
import { flatten, stageTimeline } from "@/features/player/engine"
import { describe, expect, it } from "vitest"
import { lessons } from ".."
import { furElise, furEliseDraft } from "../fur-elise"
import { succession } from "../succession"
import { minecraftCalm, minecraftCalmDraft } from "../minecraft-calm"
import type { Lesson } from "../types"
import { reviewDraft } from "../authoring/review"
import { draftSchema } from "../authoring/schema"

describe("built-in lessons", () => {
  it.each([
    ["Für Elise", furEliseDraft],
    ["Minecraft Calm", minecraftCalmDraft],
  ])("%s passes every check an agent's lesson has to pass", (_, draft) => {
    expect(draftSchema.safeParse(draft).error).toBeUndefined()
    expect(reviewDraft(draft)).toEqual({ errors: [], advice: [] })
  })

  it("Minecraft Calm shows the fingers its tips teach", () => {
    const fingers = new Map<string, Set<number>>()
    for (const { step } of flatten(minecraftCalm)) {
      const { notes } = stageTimeline(step, 1, minecraftCalm.handPosition)
      for (const n of planHands(notes)) {
        const key = `${n.hand} ${n.pitch}`
        fingers.set(key, (fingers.get(key) ?? new Set()).add(n.finger))
      }
    }
    expect(Object.fromEntries([...fingers].map(([key, used]) => [key, [...used]]))).toEqual({
      "right 61": [1],
      "right 63": [2],
      "right 66": [3],
      "right 68": [4],
      "right 70": [5],
      "left 49": [5],
      "left 54": [2],
      "left 58": [1],
    })
  })

  it.each([0.5, 1.6])("shows the fingers the tips teach at %s seconds a beat", (pace) => {
    const fingersIn = (lesson: Lesson, id: string, hand: "rh" | "lh") => {
      const step = flatten(lesson).find((s) => s.step.id === id)!.step
      const { notes } = stageTimeline(step, pace, lesson.handPosition)
      return planHands(notes)
        .filter((n) => notes[n.id].hand === hand)
        .map((n) => n.finger)
        .join("")
    }
    expect(fingersIn(succession, "p1a", "rh")).toBe("32343")
    expect(fingersIn(succession, "p1b", "rh")).toBe("431232")
    expect(fingersIn(succession, "p2a", "rh")).toBe("5432131")
    expect(fingersIn(succession, "p2b", "rh")).toBe("54321321")
    expect(fingersIn(succession, "chord-cm", "lh")).toBe("531")
    expect(fingersIn(succession, "chord-ab", "lh")).toBe("531")
    expect(fingersIn(succession, "p1-lh-drill", "lh")).toBe("531531531531")
    expect(fingersIn(succession, "chord-g-alt", "lh")).toBe("531")
    expect(fingersIn(succession, "chord-fm6", "lh")).toBe("5431")
    expect(fingersIn(succession, "p2-lh-drill", "lh")).toBe("54315315431531")
    expect(fingersIn(furElise, "two-keys", "rh")).toBe("45")
    expect(fingersIn(furElise, "flicker", "rh")).toBe("54545243")
    expect(fingersIn(furElise, "climb-both", "rh")).toBe("1124")
    expect(fingersIn(furElise, "low-e", "lh")).toBe("521")
    expect(fingersIn(furElise, "rest", "rh")).toBe("51321")
  })

  it.each(lessons.map((l) => [l.id, l] as const))("%s has unique steps and no broken links", (_, lesson) => {
    const steps = lesson.chapters.flatMap((c) => c.steps)
    const ids = steps.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const choice of steps.flatMap((s) => s.choices ?? [])) expect(ids).toContain(choice.goTo)
  })
})
