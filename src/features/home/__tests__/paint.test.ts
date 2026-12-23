import { describe, expect, it } from "vitest"
import { festive, type Festive } from "../festive"
import { hash, paint, sceneFor, scenes } from "../paint"

const picture = (id: string, scene: (typeof scenes)[number] | Festive) => {
  const out = new Uint8ClampedArray(40 * 30 * 4)
  paint(out, 40, 30, hash(id), scene)
  return out
}

describe("painted covers", () => {
  it("gives a song the same picture every time, and another song a different one", () => {
    expect(picture("moon", "night")).toEqual(picture("moon", "night"))
    expect(picture("moon", "night")).not.toEqual(picture("river", "night"))
  })

  it.each(festive)("paints its own %s for every Christmas song", (scene) => {
    expect(sceneFor("carol", scene)).toBe(scene)
    expect(picture("carol", scene)).toEqual(picture("carol", scene))
    expect(picture("carol", scene)).not.toEqual(picture("noel", scene))
  })

  it("keeps Christmas for the songs that ask for it", () => {
    for (const id of ["moon", "river", "carol", "noel"]) expect(festive).not.toContain(sceneFor(id))
  })

  it("uses the scene a lesson asks for, and picks a steady one when it is missing or unknown", () => {
    expect(sceneFor("moon", "sea")).toBe("sea")
    expect(scenes).toContain(sceneFor("moon"))
    expect(sceneFor("moon", "volcano")).toBe(sceneFor("moon"))
  })
})
