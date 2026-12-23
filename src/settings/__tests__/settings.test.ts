import { afterEach, describe, expect, it, vi } from "vitest"
import { readSettings } from "../settings"

function saved(values: Record<string, string>) {
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => values[key] ?? null } })
}

afterEach(() => vi.unstubAllGlobals())

describe("settings", () => {
  it("start with calm defaults", () => {
    saved({})
    expect(readSettings()).toEqual({
      upcoming: "off",
      keys: "3d",
      hands: "on",
      speed: "slow",
      sound: "on",
      advance: "on",
      keyboard: "unset",
      keyboardSound: "on",
      theme: "system",
    })
  })

  it("keep choices made before the settings dialog existed", () => {
    saved({ "learn-piano:keys": "flat", "learn-piano:sound-on-next": "off", "learn-piano:theme": "dark" })
    expect(readSettings()).toMatchObject({ keys: "flat", sound: "off", theme: "dark" })
  })

  it("ignore a value they don't know", () => {
    saved({ "learn-piano:theme": "sepia" })
    expect(readSettings().theme).toBe("system")
  })
})
