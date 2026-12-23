import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

type Fake = { state: string; currentTime: number; onstatechange: (() => void) | null }

let made: Fake[]
let canResume: boolean
let clockRuns: boolean
const audioSession = { type: "auto" }
const page = Object.assign(new EventTarget(), { hidden: false })
const activation = { isActive: true }

class FakeContext implements Fake {
  state = "suspended"
  sampleRate = 48000
  onstatechange: (() => void) | null = null
  private startedAt = 0
  constructor() {
    made.push(this)
  }
  get currentTime() {
    return this.state === "running" && clockRuns ? (performance.now() - this.startedAt) / 1000 : 0
  }
  async resume() {
    if (!canResume) return new Promise<void>(() => {})
    this.state = "running"
    this.startedAt = performance.now()
    this.onstatechange?.()
  }
  async suspend() {
    this.state = "suspended"
  }
  async close() {
    this.state = "closed"
  }
}

async function load() {
  vi.resetModules()
  return import("../session")
}

beforeEach(() => {
  vi.useFakeTimers()
  made = []
  canResume = true
  clockRuns = true
  page.hidden = false
  activation.isActive = true
  audioSession.type = "auto"
  vi.stubGlobal("window", Object.assign(new EventTarget(), { AudioContext: FakeContext }))
  vi.stubGlobal("document", page)
  vi.stubGlobal("navigator", { audioSession, userActivation: activation })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("sound session", () => {
  it("ignores the silent switch while the speaker is on", async () => {
    const s = await load()
    s.getAudioContext()
    expect(audioSession.type).toBe("playback")
    const release = s.holdMicSession()
    expect(audioSession.type).toBe("play-and-record")
    release()
    expect(audioSession.type).toBe("playback")
    s.setSoundOn(false)
    expect(audioSession.type).toBe("auto")
  })

  it("plays a note that was struck while the context was interrupted, once", async () => {
    const s = await load()
    s.getAudioContext()
    await vi.advanceTimersByTimeAsync(10)
    made[0].state = "interrupted"
    const play = vi.fn()
    s.whenAwake(play)
    await vi.advanceTimersByTimeAsync(3000)
    expect(play).toHaveBeenCalledTimes(1)
    expect(s.getSoundStatus()).toBe("ok")
  })

  it("does not pile up old notes when sound returns", async () => {
    const s = await load()
    canResume = false
    const first = vi.fn()
    const second = vi.fn()
    s.whenAwake(first)
    await vi.advanceTimersByTimeAsync(300)
    s.whenAwake(second)
    canResume = true
    s.wakeAudio()
    await vi.advanceTimersByTimeAsync(10)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it("replaces a context whose clock is stuck and replays the note", async () => {
    const s = await load()
    clockRuns = false
    const play = vi.fn()
    s.whenAwake(play)
    await vi.advanceTimersByTimeAsync(650)
    clockRuns = true
    made[0].state = "closed"
    await vi.advanceTimersByTimeAsync(1500)
    expect(made).toHaveLength(2)
    expect(play).toHaveBeenCalledTimes(2)
    expect(s.getSoundStatus()).toBe("ok")
  })

  it("says so when sound cannot start, and recovers on a tap", async () => {
    const s = await load()
    canResume = false
    s.whenAwake(() => {})
    await vi.advanceTimersByTimeAsync(3000)
    expect(s.getSoundStatus()).toBe("blocked")
    canResume = true
    s.restartAudio()
    await vi.advanceTimersByTimeAsync(1000)
    expect(s.getSoundStatus()).toBe("ok")
  })

  it("starts fresh on the first tap after a long time in the background", async () => {
    const s = await load()
    const stop = s.keepAudioAwake()
    s.wakeAudio()
    await vi.advanceTimersByTimeAsync(1000)
    page.hidden = true
    page.dispatchEvent(new Event("visibilitychange"))
    expect(made[0].state).toBe("suspended")
    await vi.advanceTimersByTimeAsync(20_000)
    page.hidden = false
    page.dispatchEvent(new Event("visibilitychange"))
    window.dispatchEvent(new Event("pointerup"))
    expect(made).toHaveLength(2)
    stop()
  })
})
