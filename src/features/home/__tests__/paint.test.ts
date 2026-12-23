import { describe, expect, it } from "vitest"
import { festive, type Festive } from "../festive"
import { film, type Film } from "../film"
import { hash, paint, sceneFor, scenes } from "../paint"

const picture = (id: string, scene: (typeof scenes)[number] | Festive | Film) => {
  const out = new Uint8ClampedArray(40 * 30 * 4)
  paint(out, 40, 30, hash(id), scene)
  return out
}

describe("painted covers", () => {
  it("gives a song the same picture every time, and another song a different one", () => {
    expect(picture("moon", "night")).toEqual(picture("moon", "night"))
    expect(picture("moon", "night")).not.toEqual(picture("river", "night"))
  })

  it.each([...festive, ...film])("paints its own %s for every song that asks for it", (scene) => {
    expect(sceneFor("carol", scene)).toBe(scene)
    expect(picture("carol", scene)).toEqual(picture("carol", scene))
    expect(picture("carol", scene)).not.toEqual(picture("noel", scene))
  })

  it("keeps Christmas and film scenes for the songs that ask for them", () => {
    for (const id of ["moon", "river", "carol", "noel"]) expect([...festive, ...film]).not.toContain(sceneFor(id))
  })

  it("uses the scene a lesson asks for, and picks a steady one when it is missing or unknown", () => {
    expect(sceneFor("moon", "sea")).toBe("sea")
    expect(scenes).toContain(sceneFor("moon"))
    expect(sceneFor("moon", "volcano")).toBe(sceneFor("moon"))
  })
})
