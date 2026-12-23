import { useEffect, useMemo, useRef } from "react"
import type { MidiHandlers } from "@/listen/midi"
import { LivePiano } from "@/music/live"

export function usePlayedNotes(audible: boolean): Required<MidiHandlers> {
  const audibleRef = useRef(audible)
  const live = useMemo(() => new LivePiano(), [])

  useEffect(() => {
    audibleRef.current = audible
    if (!audible) live.silence()
  }, [audible, live])

  useEffect(() => {
    const onHide = () => document.hidden && live.silence()
    document.addEventListener("visibilitychange", onHide)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      live.silence()
    }
  }, [live])

  return useMemo(
    () => ({
      onNoteOn: (midi, velocity) => {
        if (audibleRef.current && !document.hidden) live.press(midi, velocity)
      },
      onNoteOff: (midi) => live.release(midi),
      onPedal: (down) => live.pedal(down),
      onSilence: () => live.silence(),
    }),
    [live],
  )
}
