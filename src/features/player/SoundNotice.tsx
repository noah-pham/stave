import { useState, useSyncExternalStore } from "react"
import { SpeakerSlashIcon } from "@/components/icons"
import { getSoundStatus, onSoundStatus, restartAudio } from "@/music/session"

export function SoundNotice({ onRestart }: { onRestart: () => void }) {
  const status = useSyncExternalStore(onSoundStatus, getSoundStatus)
  const [tried, setTried] = useState(false)
  if (status === "ok") {
    if (tried) setTried(false)
    return null
  }
  return (
    <button
      type="button"
      role="alert"
      onClick={() => {
        setTried(true)
        restartAudio()
        onRestart()
      }}
      className="absolute top-2 left-1/2 z-30 flex h-11 max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium whitespace-nowrap text-ink shadow-lg animate-in fade-in-0 slide-in-from-top-1 duration-200"
    >
      <SpeakerSlashIcon className="size-4 shrink-0 text-ochre-text" />
      {tried ? "Still no sound. Close Stave and open it again." : "Sound is paused. Tap to turn it on."}
    </button>
  )
}
