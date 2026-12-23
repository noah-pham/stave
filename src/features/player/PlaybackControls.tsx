import type { ReactNode } from "react"
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  MusicNoteIcon,
  PlayIcon,
  SpeakerHighIcon,
  StopIcon,
} from "@/components/icons"
import { Segmented } from "@/components/Segmented"
import { cn } from "@/lib/utils"

const SPEEDS = [
  { value: "slow" as const, label: "Slow" },
  { value: "normal" as const, label: "Normal" },
]

type Props = {
  playing: boolean
  slow: boolean
  canHear: boolean
  hasNotes: boolean
  onBack: () => void
  onPlay: () => void
  onPlayNote: () => void
  noteLabel: string
  onRestart: () => void
  onSlowChange: (slow: boolean) => void
}

export function PlaybackControls({
  playing,
  slow,
  canHear,
  hasNotes,
  onBack,
  onPlay,
  onPlayNote,
  noteLabel,
  onRestart,
  onSlowChange,
}: Props) {
  return (
    <>
      <div
        role="group"
        aria-label="Playback"
        className="flex h-11 shrink-0 squat:h-10 tiny:h-9 items-stretch overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_0_rgba(255,255,255,0.6)_inset,0_1px_2px_rgba(30,26,22,0.06)] dark:shadow-none"
      >
        <PlaybackButton
          onClick={onBack}
          label="Back"
          showLabel={!canHear}
          className={
            canHear ? (hasNotes ? "w-9 sm:w-10 portrait:w-11" : "w-11") : "flex-1 gap-1 pr-4 text-sm font-medium"
          }
        >
          <ArrowLeftIcon className="size-[18px]" />
        </PlaybackButton>
        {hasNotes && (
          <PlaybackButton
            onClick={onPlayNote}
            label={noteLabel}
            description={`Hear this ${noteLabel.toLowerCase()}`}
            className="flex-1 gap-1 px-1 text-[13px] font-medium"
            showLabel
          >
            <MusicNoteIcon className="size-4" />
          </PlaybackButton>
        )}
        {canHear && (
          <PlaybackButton
            onClick={onPlay}
            label={playing ? "Stop" : hasNotes ? "All" : "Hear it"}
            description={playing ? "Stop" : hasNotes ? "Hear all the notes" : undefined}
            className={cn("flex-1 font-medium", hasNotes ? "gap-1 px-1 text-[13px]" : "gap-1.5 px-3 text-sm")}
            showLabel
          >
            {playing ? (
              <StopIcon className="size-4" />
            ) : hasNotes ? (
              <PlayIcon className="size-4" />
            ) : (
              <SpeakerHighIcon className="size-4" />
            )}
          </PlaybackButton>
        )}
        {hasNotes && (
          <PlaybackButton onClick={onRestart} label="Start over" className="w-9 sm:w-10 portrait:w-11">
            <ArrowCounterClockwiseIcon className="size-4" />
          </PlaybackButton>
        )}
      </div>
      {hasNotes && (
        <Segmented
          label="Speed"
          value={slow ? "slow" : "normal"}
          choices={SPEEDS}
          onChange={(speed) => onSlowChange(speed === "slow")}
          className="hidden tiny:hidden! landscape:flex squat:[&_[role=tablist]]:h-7!"
        />
      )}
    </>
  )
}

function PlaybackButton({
  onClick,
  label,
  description,
  showLabel,
  className,
  children,
}: {
  onClick: () => void
  label: string
  description?: string
  showLabel?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={description ?? (showLabel ? undefined : label)}
      title={description ?? (showLabel ? undefined : label)}
      className={cn(
        "flex items-center justify-center text-ink transition-[background-color,transform] duration-150 ease-(--ease-out) outline-none",
        "not-first:border-l not-first:border-line hover:bg-muted/70 active:bg-muted focus-visible:bg-muted",
        className,
      )}
    >
      {children}
      {showLabel && <span className="whitespace-nowrap">{label}</span>}
    </button>
  )
}
