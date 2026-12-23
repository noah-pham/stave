import { useEffect, useState, type ReactNode } from "react"
import { CheckIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { SettingsGroup, SwitchRow } from "@/features/settings/controls"
import { connectMidi, MidiInput, useMidi, type MidiState } from "@/listen/midi"
import { preloadKeyboard } from "@/music/audio"
import { midiName } from "@/music/notes"
import { keyboardSounds, setKeyboardSounds } from "@/settings/keyboardSound"
import { useSettings } from "@/settings/settings"
import { SetupPage, SetupTitle } from "./SetupLayout"
import { usePlayedNotes } from "./usePlayedNotes"

const QUIET_KEYBOARD_MS = 8000

type Props = { onDone: () => void; onUseMicrophone: () => void }

export function MidiSetup({ onDone, onUseMicrophone }: Props) {
  const midi = useMidi()
  const [asking, setAsking] = useState(true)
  const [heard, setHeard] = useState<number | null>(null)
  const [quiet, setQuiet] = useState(false)
  const sounds = keyboardSounds(useSettings())
  const playedNotes = usePlayedNotes(sounds)
  const plugged = midi.status === "ready" && midi.keyboards.length > 0

  useEffect(() => {
    if (asking) void connectMidi(true).finally(() => setAsking(false))
  }, [asking])

  useEffect(() => {
    if (!plugged) return
    void preloadKeyboard([])
    const input = new MidiInput({
      ...playedNotes,
      onNoteOn: (key, velocity) => {
        playedNotes.onNoteOn(key, velocity)
        setHeard(key)
      },
    })
    input.start()
    const timer = window.setTimeout(() => setQuiet(true), QUIET_KEYBOARD_MS)
    return () => {
      window.clearTimeout(timer)
      input.stop()
      setQuiet(false)
      setHeard(null)
    }
  }, [playedNotes, plugged])

  const { title, body } = messageFor(midi, asking, plugged)

  return (
    <SetupPage
      aside={
        <>
          {midi.status === "denied" && !asking ? (
            <Button onClick={() => setAsking(true)} className="h-14 rounded-2xl text-base font-semibold">
              Try again
            </Button>
          ) : (
            <Button onClick={onDone} disabled={!plugged} className="h-14 rounded-2xl text-base font-semibold">
              Start playing
            </Button>
          )}
          {!plugged && (
            <Button variant="ghost" size="sm" className="text-ink-muted" onClick={onUseMicrophone}>
              Use the microphone instead
            </Button>
          )}
        </>
      }
    >
      <SetupTitle>{title}</SetupTitle>
      <p className="max-w-[56ch] text-ink-muted text-pretty">{body}</p>
      {plugged && (
        <>
          <p role="status" className="min-h-6 max-w-[56ch] text-sm text-pretty text-ink-muted">
            {heard !== null ? (
              <span className="flex items-center gap-1.5 text-olive-text">
                <CheckIcon className="size-4" /> That was {midiName(heard)}. It works.
              </span>
            ) : (
              quiet && "Nothing yet? Close other music apps, then unplug your keyboard and plug it back in."
            )}
          </p>
          <div className="mt-1 max-w-md">
            <SettingsGroup>
              <SwitchRow
                title="Play my notes through Stave"
                detail="Turn this off if you hear every note twice."
                checked={sounds}
                onChange={setKeyboardSounds}
              />
            </SettingsGroup>
          </div>
        </>
      )}
    </SetupPage>
  )
}

function messageFor(midi: MidiState, asking: boolean, plugged: boolean): { title: string; body: ReactNode } {
  if (plugged) return { title: "Press any key", body: `${midi.keyboards[0]} is connected.` }
  if (midi.status === "ready")
    return {
      title: "Plug in your keyboard",
      body: "Connect it with a USB cable and switch it on. It shows up here by itself.",
    }
  if (asking)
    return { title: "Allow your keyboard", body: "Your browser asks before it connects MIDI devices. Choose Allow." }
  return {
    title: "Your browser said no",
    body: "Click the icon next to the web address, allow MIDI devices, then try again.",
  }
}
