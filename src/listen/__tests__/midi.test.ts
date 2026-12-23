import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { MidiHandlers } from "../midi"

type FakeInput = { name: string; state: string; onmidimessage: ((e: { data: Uint8Array }) => void) | null }

const input = (name: string): FakeInput => ({ name, state: "connected", onmidimessage: null })

let inputs: Map<string, FakeInput>
let access: { inputs: typeof inputs; onstatechange: (() => void) | null }
let permission: string
let request: ReturnType<typeof vi.fn>

const handlers = () => ({ onNoteOn: vi.fn(), onNoteOff: vi.fn(), onPedal: vi.fn(), onSilence: vi.fn() })

async function load() {
  vi.resetModules()
  return import("../midi")
}

beforeEach(() => {
  inputs = new Map([["a", input("Piano")]])
  access = { inputs, onstatechange: null }
  permission = "granted"
  request = vi.fn(async () => access)
  vi.stubGlobal("navigator", {
    requestMIDIAccess: request,
    permissions: { query: async () => ({ state: permission }) },
  })
})

afterEach(() => vi.unstubAllGlobals())

describe("MIDI messages", () => {
  async function read(...data: number[]) {
    const { readMidi } = await load()
    const h = handlers()
    readMidi(data, h satisfies MidiHandlers)
    return h
  }

  it("reads a key press on any channel with its strength", async () => {
    expect((await read(0x93, 60, 127)).onNoteOn).toHaveBeenCalledWith(60, 1)
  })

  it("reads both kinds of key release", async () => {
    expect((await read(0x80, 60, 40)).onNoteOff).toHaveBeenCalledWith(60)
    const silentPress = await read(0x90, 60, 0)
    expect(silentPress.onNoteOff).toHaveBeenCalledWith(60)
    expect(silentPress.onNoteOn).not.toHaveBeenCalled()
  })

  it("reads the sustain pedal and all notes off", async () => {
    expect((await read(0xb0, 64, 127)).onPedal).toHaveBeenCalledWith(true)
    expect((await read(0xb0, 64, 10)).onPedal).toHaveBeenCalledWith(false)
    expect((await read(0xb0, 123, 0)).onSilence).toHaveBeenCalled()
  })

  it("ignores clocks and other controls", async () => {
    for (const data of [[0xf8], [0xfe], [0xb0, 1, 90], [0xe0, 0, 64]]) {
      Object.values(await read(...data)).forEach((handler) => expect(handler).not.toHaveBeenCalled())
    }
  })
})

describe("MIDI keyboards", () => {
  it("never asks for permission unless told to", async () => {
    permission = "prompt"
    const midi = await load()
    expect((await midi.connectMidi()).status).toBe("idle")
    expect(request).not.toHaveBeenCalled()
    expect((await midi.connectMidi(true)).keyboards).toEqual(["Piano"])
  })

  it("asks once when two parts of the page connect together", async () => {
    const midi = await load()
    await Promise.all([midi.connectMidi(true), midi.connectMidi(true)])
    expect(request).toHaveBeenCalledTimes(1)
  })

  it("says so when the person refuses, and can ask again", async () => {
    request.mockRejectedValueOnce(new Error("NotAllowedError"))
    const midi = await load()
    expect((await midi.connectMidi(true)).status).toBe("denied")
    expect((await midi.connectMidi(true)).status).toBe("ready")
  })

  it("skips the loopback port that Linux always lists", async () => {
    inputs.set("b", input("Midi Through Port-0"))
    const midi = await load()
    expect((await midi.connectMidi(true)).keyboards).toEqual(["Piano"])
  })

  it("silences notes when a keyboard is unplugged and hears it again after", async () => {
    const midi = await load()
    await midi.connectMidi(true)
    const h = handlers()
    new midi.MidiInput(h).start()
    const piano = inputs.get("a")!

    piano.state = "disconnected"
    access.onstatechange!()
    expect(h.onSilence).toHaveBeenCalledTimes(1)
    expect(midi.getMidi().keyboards).toEqual([])

    piano.state = "connected"
    access.onstatechange!()
    piano.onmidimessage!({ data: new Uint8Array([0x90, 64, 80]) })
    expect(h.onNoteOn).toHaveBeenCalledTimes(1)
  })
})
