import { expect, test } from "vitest"
import { flatten, stageTimeline } from "@/features/player/engine"
import { lessons } from "@/lessons"
import type { Finger } from "@/lessons/types"
import { handMoves, movesAt, SETTLE, type FingeredNote } from "../moves"
import { planHands, withFingers } from "../stage/plan"

const play = (hand: "rh" | "lh", ...moments: [midi: number, finger: Finger][][]): FingeredNote[] =>
  moments.flatMap((keys, time) => keys.map(([midi, finger]) => ({ midi, finger, hand, time, duration: 0.5 })))

const jumps = (notes: FingeredNote[]) => handMoves(notes).map(({ from, to, time }) => [from, to, time])

test("playing five neighbouring keys with five fingers is not a move", () => {
  expect(jumps(play("rh", [[60, 1]], [[62, 2]], [[64, 3]], [[65, 4]], [[67, 5]], [[60, 1]]))).toEqual([])
  expect(jumps(play("lh", [[48, 5]], [[55, 1]], [[52, 3]]))).toEqual([])
})

test("opening the hand to an octave is not a move", () => {
  expect(jumps(play("rh", [[60, 1]], [[72, 5]], [[60, 1]]))).toEqual([])
})

test("the same finger on a far key is a move, in either direction", () => {
  expect(jumps(play("rh", [[69, 1]], [[60, 1]], [[69, 1]]))).toEqual([
    [69, 60, 1],
    [60, 69, 2],
  ])
})

test("a chord move joins the leading edges of both chords", () => {
  const cMinor: [number, Finger][] = [
    [48, 5],
    [51, 3],
    [55, 1],
  ]
  const aFlat: [number, Finger][] = [
    [44, 5],
    [48, 3],
    [51, 1],
  ]
  expect(jumps(play("lh", cMinor, aFlat, cMinor))).toEqual([
    [48, 44, 1],
    [51, 55, 2],
  ])
})

test("one hand moving says nothing about the other", () => {
  const notes = [...play("rh", [[69, 1]], [[60, 1]]), ...play("lh", [[48, 5]], [[48, 5]])]
  expect(handMoves(notes).map(({ hand }) => hand)).toEqual(["rh"])
})

test("a move shows only while its own note is the one to play", () => {
  const moves = handMoves(play("rh", [[69, 1]], [[60, 1]], [[62, 2]]))
  expect([0, 1, 2].map((time) => movesAt(moves, time + SETTLE).length)).toEqual([0, 1, 0])
})

test("every move in the built-in lessons belongs to one moment, and most notes have none", () => {
  for (const lesson of lessons) {
    let moments = 0
    let moving = 0
    for (const { step } of flatten(lesson)) {
      if (!step.sequence?.length) continue
      const { notes, at } = stageTimeline(step, 60 / lesson.tempo, lesson.handPosition)
      const moves = handMoves(withFingers(notes, planHands(notes)))
      expect(at.flatMap((cursor) => movesAt(moves, cursor))).toHaveLength(moves.length)
      moments += at.length
      moving += moves.length
    }
    expect(moving / moments).toBeLessThan(0.2)
  }
})
