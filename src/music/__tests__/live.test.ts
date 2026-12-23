import { beforeEach, describe, expect, it } from "vitest"
import { LivePiano } from "../live"

let ringing: number[]
let piano: LivePiano

beforeEach(() => {
  ringing = []
  piano = new LivePiano((midi) => {
    ringing.push(midi)
    return () => void ringing.splice(ringing.indexOf(midi), 1)
  })
})

describe("played notes", () => {
  it("ring until the key is let go", () => {
    piano.press(60, 0.5)
    piano.press(64, 0.5)
    piano.release(60)
    expect(ringing).toEqual([64])
  })

  it("ring on under the pedal, except keys still held when it lifts", () => {
    piano.press(60, 0.5)
    piano.press(64, 0.5)
    piano.pedal(true)
    piano.release(60)
    expect(ringing).toEqual([60, 64])
    piano.pedal(false)
    expect(ringing).toEqual([64])
  })

  it("never stack up when one key repeats under the pedal", () => {
    piano.pedal(true)
    for (let i = 0; i < 5; i++) {
      piano.press(60, 0.5)
      piano.release(60)
    }
    expect(ringing).toEqual([60])
  })

  it("all stop when the keyboard is unplugged, pedal included", () => {
    piano.pedal(true)
    piano.press(60, 0.5)
    piano.silence()
    expect(ringing).toEqual([])
    piano.press(62, 0.5)
    piano.release(62)
    expect(ringing).toEqual([])
  })
})
