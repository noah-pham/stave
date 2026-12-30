import { Component, memo, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/hooks/use-media-query"
import { Keyboard, type Hand, type KeyMark } from "./Keyboard"
import { Piano3D, type StagePlayback } from "./stage/Piano3D"
import type { StageNote } from "./stage/plan"
import { UprightKeys } from "./UprightKeys"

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
  const upright = useMediaQuery("(orientation: portrait)")
  if (show3D)
    return (
      <PianoErrorBoundary onError={onFail}>
        <Piano3D {...{ from, to, marks, heard, showHand, notes, cursor, playback, onPress, onFail }} />
      </PianoErrorBoundary>
    )
  return (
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
