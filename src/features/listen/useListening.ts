import { useCallback, useEffect, useRef, useState } from "react"
import type { Expected, Heard } from "@/listen/judge"
import type { KeyFlash } from "@/listen/follower"
import { Listener, type Engine, type Source } from "@/listen/listener"
import { MicFailure, micErrorText } from "@/listen/mic"
import { connectMidi, useMidi } from "@/listen/midi"
import { loadModel } from "@/listen/mlClient"
import { loadProfile, type PianoProfile } from "@/listen/profile"
import { preloadKeyboard } from "@/music/audio"
import { wakeAudio } from "@/music/session"
import { keyboardSounds } from "@/settings/keyboardSound"
import { setSetting, useSettings } from "@/settings/settings"
import { createLevel } from "./level"
import { usePlayedNotes } from "./usePlayedNotes"

export type ListenState = "off" | "starting" | "on"
export type SetupStart = "choose" | Source

type Options = {
  seq: (Expected | null)[]
  index: number
  onAdvance: (to: number, skipped: number) => void
  onFeedback: (h: Heard) => void
  onKeyboardPress: () => void
}

const RIGHT_KEY_MS = 220
const WRONG_KEY_MS = 650

export function useListening({ seq, index, onAdvance, onFeedback, onKeyboardPress }: Options) {
  const [state, setState] = useState<ListenState>("off")
  const [source, setSource] = useState<Source | null>(null)
  const [level] = useState(createLevel)
  const [flashes, setFlashes] = useState<Map<number, "ok" | "wrong">>(new Map())
  const [setup, setSetup] = useState<SetupStart | null>(null)
  const [error, setError] = useState("")
  const [engine, setEngine] = useState<Engine | null>(null)
  const [engineNote, setEngineNote] = useState("")
  const settings = useSettings()
  const midi = useMidi()
  const playedNotes = usePlayedNotes(keyboardSounds(settings))
  const listener = useRef<Listener | null>(null)
  const callbacks = useRef({ onAdvance, onFeedback, onKeyboardPress })
  const followRef = useRef({ seq, index })
  const flashTimers = useRef(new Map<number, number>())

  useEffect(() => {
    callbacks.current = { onAdvance, onFeedback, onKeyboardPress }
  }, [onAdvance, onFeedback, onKeyboardPress])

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
      if (src === "midi") {
        setSetting("keyboard", "on")
        void preloadKeyboard(followRef.current.seq.flatMap((e) => e?.notes ?? []))
      } else if (settings.keyboard === "on") setSetting("keyboard", "off")
      const l = new Listener(src, {
        keyboard: {
          ...playedNotes,
          onNoteOn: (key, velocity) => {
            callbacks.current.onKeyboardPress()
            playedNotes.onNoteOn(key, velocity)
          },
        },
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
        if (src === "midi") {
          setSetting("keyboard", "off")
          setError("Your browser didn’t allow the MIDI keyboard. Allow MIDI for this site, then try again.")
          return
        }
        setError(e instanceof MicFailure ? micErrorText(e.reason) : "Listening didn't start. Try again.")
      }
    },
    [flash, level, playedNotes, settings.keyboard, stop],
  )

  const toggle = useCallback(async () => {
    if (state !== "off") {
      if (source === "midi") setSetting("keyboard", "off")
      stop()
      return
    }
    wakeAudio()
    const { keyboards } = await connectMidi()
    if (keyboards.length) {
      void begin("midi", null)
      return
    }
    const profile = loadProfile()
    if (profile) void begin("mic", profile)
    else setSetup(settings.keyboard === "unset" ? "choose" : "midi")
  }, [begin, settings.keyboard, source, state, stop])

  const reconnects = settings.keyboard === "on"
  useEffect(() => {
    if (reconnects) void connectMidi()
  }, [reconnects])

  const plugged = midi.keyboards.length > 0
  useEffect(() => {
    if (reconnects && plugged && state === "off" && !setup) void begin("midi", null)
  }, [begin, plugged, reconnects, setup, state])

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
    known: state !== "off" || settings.keyboard !== "unset" || !!loadProfile(),
    unplugged: source === "midi" && !plugged,
    setup,
    openSetup: (start: SetupStart) => {
      stop()
      setSetup(start)
    },
    closeSetup: () => setSetup(null),
  }
}

export type Listening = ReturnType<typeof useListening>
