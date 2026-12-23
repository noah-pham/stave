import { expect, test } from "vitest"
import { fadeMarks } from "../stage/marks"

const FRAME = 1000 / 60
const olive = [0.6, 0.67, 0.3, 0.92]
const ochre = [0.89, 0.55, 0.24, 0.24]

function framesToSettle(shown: Float32Array, target: Float32Array) {
  let frames = 0
  while (fadeMarks(shown, target, FRAME)) if (++frames > 200) throw new Error("never settles")
  return frames
}

test("a key fades in with its own colour, then the piano can rest", () => {
  const shown = new Float32Array(8)
  const target = Float32Array.from([...olive, 0, 0, 0, 0])
  fadeMarks(shown, target, FRAME)
  expect([...shown.subarray(0, 3)]).toEqual([...target.subarray(0, 3)])
  expect(shown[3]).toBeGreaterThan(0.2)
  expect(framesToSettle(shown, target)).toBeLessThan(12)
  expect(shown).toEqual(target)
})

test("a key can change colour halfway and fades out without turning black", () => {
  const shown = new Float32Array(4)
  fadeMarks(shown, Float32Array.from(olive), FRAME)
  const target = Float32Array.from(ochre)
  framesToSettle(shown, target)
  expect(shown).toEqual(target)
  const off = new Float32Array(4)
  fadeMarks(shown, off, FRAME)
  expect(shown[0]).toBeCloseTo(ochre[0])
  framesToSettle(shown, off)
  expect(shown[3]).toBe(0)
})
