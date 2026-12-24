import { planHands } from "@/components/piano/stage/plan"
import { flatten, stageTimeline } from "@/features/player/engine"
import { describe, expect, it } from "vitest"
import { lessons } from ".."
import { carolOfTheBells, carolOfTheBellsDraft } from "../carol-of-the-bells"
import { clairDeLune, clairDeLuneDraft } from "../clair-de-lune"
import { featherTheme, featherThemeDraft } from "../feather-theme"
import { friendInMe, friendInMeDraft } from "../friend-in-me"
import { furElise, furEliseDraft } from "../fur-elise"
import { inTheBleakMidwinter, inTheBleakMidwinterDraft } from "../in-the-bleak-midwinter"
import { merryChristmasMrLawrence, merryChristmasMrLawrenceDraft } from "../merry-christmas-mr-lawrence"
import { silentNight, silentNightDraft } from "../silent-night"
import { summerKikujiro, summerKikujiroDraft } from "../summer-kikujiro"
import { succession } from "../succession"
import { minecraftCalm, minecraftCalmDraft } from "../minecraft-calm"
import type { Lesson } from "../types"
import { parseLine, TICKS } from "../authoring/notation"
import { reviewDraft } from "../authoring/review"
import { draftSchema } from "../authoring/schema"

describe("built-in lessons", () => {
  it.each([
    ["Für Elise", furEliseDraft],
    ["Carol of the Bells", carolOfTheBellsDraft],
    ["Silent Night", silentNightDraft],
    ["In the Bleak Midwinter", inTheBleakMidwinterDraft],
    ["Clair de Lune", clairDeLuneDraft],
    ["Merry Christmas Mr. Lawrence", merryChristmasMrLawrenceDraft],
    ["Summer", summerKikujiroDraft],
    ["Feather Theme", featherThemeDraft],
    ["You've Got a Friend in Me", friendInMeDraft],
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
    expect(fingersIn(carolOfTheBells, "place", "rh")).toBe("123")
    expect(fingersIn(carolOfTheBells, "bell", "rh")).toBe("3231")
    expect(fingersIn(carolOfTheBells, "fall", "lh")).toBe("1234")
    expect(fingersIn(carolOfTheBells, "pairs", "lh")).toBe("31425351")
    expect(fingersIn(carolOfTheBells, "ring-low", "lh")).toBe("5151515151515151")
    expect(fingersIn(carolOfTheBells, "ring-high", "lh")).toBe("2121212151515151")
    expect(fingersIn(carolOfTheBells, "high", "rh")).toBe("4342")
    expect(fingersIn(carolOfTheBells, "song-one", "rh")).toBe("5554344432")
    expect(fingersIn(carolOfTheBells, "song-two", "rh")).toBe("333431111")
    expect(fingersIn(carolOfTheBells, "climb", "rh")).toBe("1231234543")
    expect(fingersIn(carolOfTheBells, "high-left", "lh")).toBe("5151512351234")
    expect(fingersIn(carolOfTheBells, "song-both", "lh")).toBe("1213121312131213")
    expect(fingersIn(carolOfTheBells, "climb-left", "lh")).toBe("51213")
    expect(fingersIn(carolOfTheBells, "home-both", "lh")).toBe("2345")
    expect(fingersIn(carolOfTheBells, "last-bell", "rh")).toBe("143524351")
    expect(fingersIn(carolOfTheBells, "deepest", "lh")).toBe("51")
    expect(fingersIn(silentNight, "place", "rh")).toBe("134")
    expect(fingersIn(silentNight, "calm", "rh")).toBe("3431")
    expect(fingersIn(silentNight, "rise", "rh")).toBe("553441")
    expect(fingersIn(silentNight, "sway", "rh")).toBe("22432")
    expect(fingersIn(silentNight, "peak", "rh")).toBe("3353124")
    expect(fingersIn(silentNight, "rest", "rh")).toBe("5215421")
    expect(fingersIn(silentNight, "home-chord", "lh")).toBe("531")
    expect(fingersIn(silentNight, "warm", "lh")).toBe("531521531")
    expect(fingersIn(silentNight, "pull", "lh")).toBe("531521531")
    expect(fingersIn(silentNight, "rock-pull", "lh")).toBe("521521531")
    expect(fingersIn(inTheBleakMidwinter, "place", "rh")).toBe("12345")
    expect(fingersIn(inTheBleakMidwinter, "first-tune", "rh")).toBe("3453212321234532123211")
    expect(fingersIn(inTheBleakMidwinter, "high", "rh")).toBe("2123441")
    expect(fingersIn(inTheBleakMidwinter, "fall", "rh")).toBe("54321")
    expect(fingersIn(inTheBleakMidwinter, "still-left", "lh")).toBe("51515131")
    expect(fingersIn(inTheBleakMidwinter, "home-left", "lh")).toBe("515131")
    expect(fingersIn(inTheBleakMidwinter, "fall-left", "lh")).toBe("5151515151")
    expect(fingersIn(clairDeLune, "place", "rh")).toBe("12345")
    expect(fingersIn(clairDeLune, "first-tune", "rh")).toBe("5434323242121")
    expect(fingersIn(clairDeLune, "second-tune", "rh")).toBe("343532322321343532322321")
    expect(fingersIn(clairDeLune, "glow", "lh")).toBe("42424242")
    expect(fingersIn(clairDeLune, "chords-four", "lh")).toBe("532532532")
    expect(fingersIn(merryChristmasMrLawrence, "place", "rh")).toBe("12345")
    expect(fingersIn(merryChristmasMrLawrence, "turn", "rh")).toBe("34313343454")
    expect(fingersIn(merryChristmasMrLawrence, "sink", "rh")).toBe("343124321")
    expect(fingersIn(merryChristmasMrLawrence, "rest", "rh")).toBe("343211234")
    expect(fingersIn(merryChristmasMrLawrence, "roll-left", "lh")).toBe("521521")
    expect(fingersIn(summerKikujiro, "place", "rh")).toBe("1234")
    expect(fingersIn(summerKikujiro, "skip", "rh")).toBe("123432344")
    expect(fingersIn(summerKikujiro, "sky", "rh")).toBe("34555553134")
    expect(fingersIn(summerKikujiro, "high", "rh")).toBe("33333521")
    expect(fingersIn(summerKikujiro, "far-left", "lh")).toBe("5151")
    expect(fingersIn(featherTheme, "place", "rh")).toBe("1235")
    expect(fingersIn(featherTheme, "float", "rh")).toBe("123313531")
    expect(fingersIn(featherTheme, "land", "rh")).toBe("3455313421")
    expect(fingersIn(featherTheme, "up-left", "lh")).toBe("5151")
    expect(fingersIn(friendInMe, "place", "rh")).toBe("1345")
    expect(fingersIn(friendInMe, "slow", "rh")).toBe("534133421")
    expect(fingersIn(friendInMe, "tumble", "rh")).toBe("23543212314")
    expect(fingersIn(friendInMe, "lean-left", "lh")).toBe("313131")
    expect(fingersIn(friendInMe, "promise-left", "lh")).toBe("31515151")
  })

  it.each(["join-first", "first-both"])("Für Elise's %s lands on the C that ends the phrase", (id) => {
    const { step } = flatten(furElise).find((s) => s.step.id === id)!
    const { notes } = stageTimeline(step, 1, furElise.handPosition)
    const right = planHands(notes).filter((n) => notes[n.id].hand === "rh")
    expect(right.map((n) => n.pitch)).toEqual([76, 75, 76, 75, 76, 71, 74, 72, 69, 60, 64, 69, 71, 64, 68, 71, 72])
    expect(right.map((n) => n.finger).join("")).toBe("54545243112451245")
  })

  it("Für Elise's left hand lets go in time to reach its next low key", () => {
    const { step } = flatten(furElise).find((s) => s.step.id === "switch")!
    const { notes } = stageTimeline(step, 1, furElise.handPosition)
    const [black, low] = notes.slice(5, 7)
    expect([black.midi, low.midi]).toEqual([56, 45])
    expect(low.time - (black.time + black.duration)).toBeGreaterThanOrEqual(0.29)
  })

  it("Clair de Lune fills every bar of 9/8", () => {
    for (const [name, { rh, lh }] of Object.entries(clairDeLuneDraft.phrases))
      for (const line of [rh!, lh!]) {
        const problems: string[] = []
        const { bars } = parseLine(line, problems)
        const expected = { moon: [4.5, 4.5], ripple: [4.5, 4.5], settle: [4.5, 1.5] }[name] ?? [4.5]
        expect(problems).toEqual([])
        expect(bars.map((ticks) => ticks / TICKS)).toEqual(expected)
      }
  })

  it.each([
    ["Carol of the Bells", carolOfTheBells, 36 * 3],
    ["Silent Night", silentNight, 12 * 3],
    ["In the Bleak Midwinter", inTheBleakMidwinter, 16 * 4],
    ["Merry Christmas Mr. Lawrence", merryChristmasMrLawrence, 8 * 4],
    ["Summer", summerKikujiro, 10 * 4],
    ["Feather Theme", featherTheme, 15 * 4],
    ["You've Got a Friend in Me", friendInMe, 14 * 4],
  ])("plays every bar of %s in full", (_, lesson, beats) => {
    const all = flatten(lesson).find((s) => s.step.id === "all")!.step
    expect(all.sequence!.reduce((sum, m) => sum + m.beats!, 0)).toBe(beats)
  })

  it.each(lessons.map((l) => [l.id, l] as const))("%s has unique steps and no broken links", (_, lesson) => {
    const steps = lesson.chapters.flatMap((c) => c.steps)
    const ids = steps.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const choice of steps.flatMap((s) => s.choices ?? [])) expect(ids).toContain(choice.goTo)
  })
})
