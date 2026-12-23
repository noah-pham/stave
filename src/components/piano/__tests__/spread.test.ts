import { expect, test } from "vitest"
import { spreadLabels, type PlacedLabel } from "../stage/spread"

const letters = (xs: number[], width = 12): PlacedLabel[] => xs.map((x) => ({ x, width, firm: true }))

test("letters with room stay over their keys", () => {
  expect(spreadLabels(letters([10, 40, 80]))).toEqual([0, 0, 0])
})

test("letters on touching keys move apart evenly", () => {
  expect(spreadLabels(letters([100, 110]))).toEqual([-4.5, 4.5])
})

test("three close letters keep the middle one still", () => {
  expect(spreadLabels(letters([100, 110, 120, 300]))).toEqual([-9, 0, 9, 0])
})

test("a wide letter such as D♯ gets the same air as a narrow one", () => {
  const labels = [
    { x: 100, width: 28, firm: true },
    { x: 120, width: 12, firm: true },
  ]
  const [left, right] = spreadLabels(labels)
  expect(120 + right - 6 - (100 + left + 14)).toBeCloseTo(7)
})

test("the letter to play stays over its key and the next one makes room", () => {
  const labels = [
    { x: 100, width: 28 },
    { x: 120, width: 12, firm: true },
  ]
  expect(spreadLabels(labels)).toEqual([-7, 0])
})
