import { expect, test } from "vitest"
import { Ear } from "../ear"
import { Follower } from "../follower"
import { chunks, SR } from "./fixtures"
import { nodeRunner } from "./model-node"
import { hum } from "./noise-scenes"
import { LIVING_ROOM, renderRoom, reseed } from "./room"

const MELODY = [72, 74, 76, 77, 79]
const EXPECTED = MELODY.map((midi) => ({ notes: [midi] }))
const AT = MELODY.map((_, i) => 1 + i * 0.95)
const SECONDS = 6.6

async function movesWhileHearing(audio: Float32Array, loudness: number | null = null) {
  const follower = new Follower({ octaveTolerant: true, confirmations: 1 })
  follower.follow(EXPECTED, 0)
  let index = 0
  const ear = new Ear({
    sampleRate: SR,
    noiseRms: 0.004,
    cents: LIVING_ROOM.cents,
    loudness,
    favoured: () => follower.favoured,
    onKeys: (keys, time, sustain) => {
      const result = follower.add(keys, time, sustain)
      if (result?.kind !== "advance") return
      index = result.to
      follower.follow(EXPECTED, index)
    },
  })
  const runner = await nodeRunner()
  let running = 0
  ear.model = {
    run: async (window) => {
      running++
      const activations = await runner.run(window)
      running--
      return activations
    },
  }
  for (const chunk of chunks(audio)) {
    ear.push(chunk)
    do await new Promise((resolve) => setImmediate(resolve))
    while (running)
  }
  return { moves: index, loudness: ear.learnedLoudness }
}

function playMelody(): Float32Array {
  reseed(3)
  return renderRoom(
    MELODY.map((midi, i) => ({ notes: [midi], at: AT[i], hold: 0.8 })),
    SECONDS,
    LIVING_ROOM,
  )
}

function humMelody(gain: number): Float32Array {
  reseed(3)
  const room = renderRoom([], SECONDS, LIVING_ROOM)
  const voice = hum(
    MELODY.map((midi, i) => ({ midi, at: AT[i], seconds: 0.85 })),
    SECONDS,
  )
  return room.map((v, i) => v + voice[i] * gain)
}

test("a played melody moves the lesson, humming the same melody does not", async () => {
  const played = await movesWhileHearing(playMelody())
  expect(played.moves).toBe(MELODY.length)
  expect(played.loudness).not.toBeNull()
  const hummed = await movesWhileHearing(humMelody(0.01), played.loudness)
  expect(hummed.moves).toBe(0)
}, 60000)

test("two played notes in a row bring a stuck lesson back to the player", () => {
  const follower = new Follower({ octaveTolerant: true, confirmations: 1 })
  follower.follow(EXPECTED, 0)
  expect(follower.add([{ midi: 76, strength: 1 }], 1, false)?.kind).not.toBe("advance")
  expect(follower.add([{ midi: 77, strength: 1 }], 2, false)).toEqual({ kind: "advance", to: 4, skipped: 3 })
})

test("unsure notes never skip ahead", () => {
  const follower = new Follower({ octaveTolerant: true, confirmations: 1 })
  follower.follow(EXPECTED, 0)
  follower.add([{ midi: 76, strength: 1, sure: false }], 1, false)
  expect(follower.add([{ midi: 74, strength: 1, sure: false }], 2, false)?.kind).not.toBe("advance")
})

test("one played C lights one C, even when the held chord has a C and the mic hears its echo", () => {
  const follower = new Follower({ octaveTolerant: true, confirmations: 1 })
  const chord = [48, 51, 55]
  follower.follow(
    [
      { notes: [72], allowed: chord },
      { notes: [71], allowed: chord },
    ],
    0,
  )
  const heard = [
    { midi: 72, strength: 0.78 },
    { midi: 48, strength: 0.44 },
    { midi: 71, strength: 0.42 },
  ]
  const result = follower.add(heard, 1, false)
  expect(result?.kind).toBe("advance")
  expect(follower.toShow([72, 48, 71], result)).toEqual([{ midi: 72, ok: true }])
})

test("a chord shows the keys that were right and the one that was wrong", () => {
  const follower = new Follower({ octaveTolerant: true, confirmations: 1 })
  follower.follow([{ notes: [48, 51, 55] }], 0)
  const result = follower.add(
    [48, 51, 53].map((midi) => ({ midi, strength: 1 })),
    1,
    false,
  )
  expect(follower.toShow([48, 51, 53], result)).toEqual([
    { midi: 48, ok: true },
    { midi: 51, ok: true },
    { midi: 53, ok: false },
  ])
})
