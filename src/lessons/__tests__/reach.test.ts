import { expect, it } from "vitest"
import { stagesReached } from "../reach"

const firstSteps = (n: number) => Array.from({ length: n }, (_, i) => i)

it("counts how far someone got", () => {
  expect(stagesReached([], 20)).toEqual(["opened"])
  expect(stagesReached(firstSteps(1), 20)).toEqual(["opened", "started"])
  expect(stagesReached(firstSteps(10), 20)).toEqual(["opened", "started", "quarter", "half"])
  expect(stagesReached(firstSteps(19), 20)).not.toContain("finished")
  expect(stagesReached(firstSteps(20), 20)).toContain("finished")
})

it("does not call it finished when someone jumps to the last step", () => {
  expect(stagesReached([19], 20)).toEqual(["opened", "started"])
})
