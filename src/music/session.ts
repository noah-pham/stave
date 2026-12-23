export type SoundStatus = "ok" | "blocked"

type AudioSession = { type: "auto" | "playback" | "play-and-record" }
type Strike = { at: number; play: () => void; playedOn: AudioContext | null }

const CLOCK_CHECK_MS = 700
const RECHECK_MS = 5000
const LATE_STRIKE_MS = 1800
const SAME_MOMENT_MS = 80
const STALE_AFTER_MS = 10_000

let context: AudioContext | null = null
let sampleRate: number | undefined
let hasPlayed = false
let playedLive = false
let stale = false
let hiddenAt = 0
let openMics = 0
let soundOn = true
let checking = false
let confirmedAt = -Infinity
let status: SoundStatus = "ok"
let strikes: Strike[] = []

const statusListeners = new Set<() => void>()
const contextListeners = new Set<() => void>()

export const getSoundStatus = () => status

export function onSoundStatus(listener: () => void) {
  statusListeners.add(listener)
  return () => void statusListeners.delete(listener)
}

export function onContextReplaced(listener: () => void) {
  contextListeners.add(listener)
  return () => void contextListeners.delete(listener)
}

function setStatus(next: SoundStatus) {
  if (next === status) return
  status = next
  statusListeners.forEach((listener) => listener())
}

function applySession() {
  const session = (navigator as Navigator & { audioSession?: AudioSession }).audioSession
  if (!session) return
  const type = openMics > 0 ? "play-and-record" : soundOn ? "playback" : "auto"
  if (session.type !== type) session.type = type
}

export function getAudioContext(): AudioContext {
  if (context) return context
  applySession()
  const Context =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const created = new Context({ latencyHint: "interactive", sampleRate })
  sampleRate = created.sampleRate
  created.onstatechange = () => {
    if (created === context && created.state === "running") playWaiting()
  }
  context = created
  return created
}

function replaceContext() {
  const old = context
  context = null
  stale = false
  if (old) {
    old.onstatechange = null
    void old.close().catch(() => {})
  }
  getAudioContext()
  contextListeners.forEach((listener) => listener())
}

export async function resumeContext(ac: AudioContext) {
  if (ac.state === "running") return
  await Promise.race([ac.resume().catch(() => {}), wait(1000)])
}

export function wakeAudio() {
  applySession()
  if (stale && hasGesture()) replaceContext()
  void resumeContext(getAudioContext())
  void checkClock()
}

export function restartAudio() {
  stale = true
  wakeAudio()
}

async function checkClock() {
  if (checking) return
  checking = true
  try {
    for (const lastTry of [false, true]) {
      const ac = getAudioContext()
      const before = ac.currentTime
      await wait(CLOCK_CHECK_MS)
      if (document.hidden || (!soundOn && !openMics)) return
      if (context?.state === "running" && (context !== ac || ac.currentTime > before)) {
        hasPlayed = true
        confirmedAt = performance.now()
        setStatus("ok")
        return
      }
      if (!hasGesture()) {
        if (hasPlayed || playedLive) setStatus("blocked")
        return
      }
      if (lastTry) setStatus("blocked")
      else {
        replaceContext()
        void resumeContext(getAudioContext())
      }
    }
  } finally {
    checking = false
  }
}

export function whenAwake(play: () => void, live = false) {
  playedLive ||= live
  const now = performance.now()
  const strike: Strike = { at: now, play, playedOn: null }
  strikes = strikes.filter((s) => now - s.at < SAME_MOMENT_MS)
  strikes.push(strike)
  if (getAudioContext().state !== "running" || (stale && hasGesture())) wakeAudio()
  else if (now - confirmedAt > RECHECK_MS) void checkClock()
  if (context?.state === "running") playWaiting()
}

function playWaiting() {
  const now = performance.now()
  for (const strike of strikes) {
    if (strike.playedOn === context || now - strike.at > LATE_STRIKE_MS) continue
    strike.playedOn = context
    strike.play()
  }
}

export function setSoundOn(on: boolean) {
  soundOn = on
  if (on) return
  strikes = []
  setStatus("ok")
  if (!openMics) void context?.suspend().catch(() => {})
  applySession()
}

export function holdMicSession() {
  openMics++
  applySession()
  let held = true
  return () => {
    if (!held) return
    held = false
    openMics--
    applySession()
  }
}

export function keepAudioAwake() {
  const onGesture = () => {
    if (!soundOn && !openMics) return
    if (stale || context?.state !== "running") wakeAudio()
  }
  const onVisibility = () => {
    if (document.hidden) {
      hiddenAt = performance.now()
      strikes = []
      if (!openMics) void context?.suspend().catch(() => {})
      return
    }
    if (!context) return
    if (performance.now() - hiddenAt > STALE_AFTER_MS) stale = true
    if (hasPlayed && (soundOn || openMics)) void resumeContext(context)
  }
  const gestures = ["pointerup", "touchend", "click", "keydown"] as const
  gestures.forEach((name) => window.addEventListener(name, onGesture, { capture: true, passive: true }))
  document.addEventListener("visibilitychange", onVisibility)
  return () => {
    gestures.forEach((name) => window.removeEventListener(name, onGesture, { capture: true }))
    document.removeEventListener("visibilitychange", onVisibility)
  }
}

const hasGesture = () => navigator.userActivation?.isActive ?? true

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
