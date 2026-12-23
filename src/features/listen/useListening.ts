import { useCallback, useEffect, useRef, useState } from "react"
import type { Expected, Heard } from "@/listen/judge"
import type { KeyFlash } from "@/listen/follower"
import { Listener, type Engine, type Source } from "@/listen/listener"
import { MicFailure, micErrorText } from "@/listen/mic"
import { findMidiKeyboards } from "@/listen/midi"
import { loadModel } from "@/listen/mlClient"
import { loadProfile, type PianoProfile } from "@/listen/profile"
import { wakeAudio } from "@/music/session"
import { createLevel } from "./level"

export type ListenState = "off" | "starting" | "on"

type Options = {
  seq: (Expected | null)[]
  index: number
  onAdvance: (to: number, skipped: number) => void
  onFeedback: (h: Heard) => void
}

const RIGHT_KEY_MS = 220
const WRONG_KEY_MS = 650

export function useListening({ seq, index, onAdvance, onFeedback }: Options) {
  const [state, setState] = useState<ListenState>("off")
  const [source, setSource] = useState<Source | null>(null)
  const [level] = useState(createLevel)
  const [flashes, setFlashes] = useState<Map<number, "ok" | "wrong">>(new Map())
  const [setupOpen, setSetupOpen] = useState(false)
  const [error, setError] = useState("")
  const [engine, setEngine] = useState<Engine | null>(null)
  const [engineNote, setEngineNote] = useState("")
  const listener = useRef<Listener | null>(null)
  const callbacks = useRef({ onAdvance, onFeedback })
  const followRef = useRef({ seq, index })
  const flashTimers = useRef(new Map<number, number>())

  useEffect(() => {
    callbacks.current = { onAdvance, onFeedback }
  }, [onAdvance, onFeedback])

  useEffect(() => {
    followRef.current = { seq, index }
    listener.current?.follow(seq, index)
  }, [seq, index])

  useEffect(() => {
    if (loadProfile()) void loadModel()
  }, [])

  const flash = useCallback((keys: KeyFlash[]) => {
    setFlashes((prev) => {
      const next = new Map(prev)
      for (const k of keys) next.set(k.midi, k.ok ? "ok" : "wrong")
      return next
    })
    for (const k of keys) {
      window.clearTimeout(flashTimers.current.get(k.midi))
      flashTimers.current.set(
        k.midi,
        window.setTimeout(
          () => {
            setFlashes((prev) => {
              const next = new Map(prev)
              next.delete(k.midi)
              return next
            })
          },
          k.ok ? RIGHT_KEY_MS : WRONG_KEY_MS,
        ),
      )
    }
  }, [])

  const stop = useCallback(() => {
    listener.current?.stop()
    listener.current = null
    setState("off")
    setSource(null)
    level.set(0)
    setEngine(null)
  }, [level])

  const begin = useCallback(
    async (src: Source, profile: PianoProfile | null) => {
      listener.current?.stop()
      setError("")
      setState("starting")
      const l = new Listener(src, {
        onAdvance: (to, skipped) => callbacks.current.onAdvance(to, skipped),
        onFeedback: (h) => callbacks.current.onFeedback(h),
        onKeys: flash,
        onLevel: level.set,
        onEngine: (e, note) => {
          setEngine(e)
          setEngineNote(note ?? "")
        },
        onLost: () => {
          if (listener.current !== l) return
          stop()
          setError(micErrorText("lost"))
        },
      })
      listener.current = l
      l.follow(followRef.current.seq, followRef.current.index)
      try {
        await l.start(profile)
        if (listener.current !== l) return
        l.follow(followRef.current.seq, followRef.current.index)
        setSource(src)
        setState("on")
      } catch (e) {
        l.stop()
        if (listener.current === l) listener.current = null
        setState("off")
        setError(e instanceof MicFailure ? micErrorText(e.reason) : "Listening didn't start. Try again.")
      }
    },
    [flash, level, stop],
  )

  const toggle = useCallback(async () => {
    if (state !== "off") {
      stop()
      return
    }
    wakeAudio()
    const keyboards = await findMidiKeyboards()
    if (keyboards.length) {
      void begin("midi", null)
      return
    }
    const profile = loadProfile()
    if (profile) void begin("mic", profile)
    else setSetupOpen(true)
  }, [begin, state, stop])

  const pauseFor = useCallback((seconds: number) => listener.current?.pauseFor(seconds) ?? 0, [])

  useEffect(
    () => () => {
      listener.current?.stop()
      flashTimers.current.forEach((t) => window.clearTimeout(t))
    },
    [],
  )

  return {
    state,
    source,
    engine,
    engineNote,
    level,
    flashes,
    flash,
    error,
    clearError: () => setError(""),
    toggle,
    stop,
    begin,
    pauseFor,
    setupOpen,
    openSetup: () => {
      stop()
      setSetupOpen(true)
    },
    closeSetup: () => setSetupOpen(false),
  }
}

export type Listening = ReturnType<typeof useListening>
