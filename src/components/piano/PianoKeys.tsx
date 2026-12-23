import { Component, lazy, memo, Suspense, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/hooks/use-media-query"
import { Keyboard, type Hand, type KeyMark } from "./Keyboard"
import type { StagePlayback } from "./stage/Piano3D"
import type { StageNote } from "./stage/plan"
import { UprightKeys } from "./UprightKeys"

const Piano3D = lazy(() => import("./stage/Piano3D"))

type Props = {
  from: number
  to: number
  marks?: Map<number, KeyMark>
  heard?: Map<number, "ok" | "wrong">
  show3D: boolean
  showHand?: boolean
  lessonWhites: number
  moments: Record<Hand, number[][]>
  current: number
  notes: StageNote[]
  cursor: number
  playback: StagePlayback | null
  onPress: (midi: number) => void
  onFail?: () => void
}

export const PianoKeys = memo(function PianoKeys({
  from,
  to,
  marks,
  heard,
  show3D,
  showHand = true,
  lessonWhites,
  moments,
  current,
  notes,
  cursor,
  playback,
  onPress,
  onFail,
}: Props) {
  const [ready, setReady] = useState(false)
  const upright = useMediaQuery("(orientation: portrait)")
  const flat = (
    <div
      className={cn(
        "h-full w-full pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]",
        upright && "pb-[env(safe-area-inset-bottom)]",
      )}
    >
      {upright ? (
        <UprightKeys
          {...{ from, to, lessonWhites, moments, current, marks, heard, notes, cursor, showHand, onPress }}
        />
      ) : (
        <Keyboard
          from={from}
          to={to}
          marks={marks}
          heard={heard}
          onPress={onPress}
          keyHeight="calc(100% - env(safe-area-inset-bottom))"
          fingering={showHand ? { notes, cursor, hands: ["lh", "rh"] } : undefined}
        />
      )}
    </div>
  )
  if (!show3D) return flat
  return (
    <div className="relative h-full w-full">
      {!ready && <div className="absolute inset-0">{flat}</div>}
      <PianoErrorBoundary onError={onFail}>
        <Suspense fallback={null}>
          <Piano3D
            from={from}
            to={to}
            marks={marks}
            heard={heard}
            showHand={showHand}
            notes={notes}
            cursor={cursor}
            playback={playback}
            onPress={onPress}
            onReady={() => setReady(true)}
            onFail={() => onFail?.()}
            className={cn(
              "transition-opacity duration-300 ease-(--ease-out)",
              ready ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          />
        </Suspense>
      </PianoErrorBoundary>
    </div>
  )
})

class PianoErrorBoundary extends Component<{ onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError?.()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
