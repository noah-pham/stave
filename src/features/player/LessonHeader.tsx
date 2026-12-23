import type { ReactNode, RefObject } from "react"
import {
  GearSixIcon,
  HouseIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PianoKeysIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StepsIcon,
} from "@/components/icons"
import { Button } from "@/components/ui/button"
import type { ListenState } from "@/features/listen/useListening"
import { cn } from "@/lib/utils"

type Props = {
  chapterTitle: string
  stepNumber: number
  stepCount: number
  progressPercent: number
  stepsButtonRef: RefObject<HTMLButtonElement | null>
  stepsOpen: boolean
  hasSidebar: boolean
  onToggleSteps: (byPointer: boolean) => void
  listenState: ListenState
  listenIcon?: ReactNode
  listenStatus?: ReactNode
  onToggleListening: () => void
  invitesPiano: boolean
  soundOn: boolean
  onToggleSound: () => void
  onOpenSettings: () => void
  onExit: () => void
}

export function LessonHeader({
  chapterTitle,
  stepNumber,
  stepCount,
  progressPercent,
  stepsButtonRef,
  stepsOpen,
  hasSidebar,
  onToggleSteps,
  listenState,
  listenIcon,
  listenStatus,
  onToggleListening,
  invitesPiano,
  soundOn,
  onToggleSound,
  onOpenSettings,
  onExit,
}: Props) {
  return (
    <header className="flex h-12 shrink-0 short:landscape:h-10 tiny:h-9! items-center pr-(--bar-trail) pl-(--bar-lead)">
      <div className="mx-auto flex w-full max-w-[calc(var(--stage-max)+20px)] items-center gap-2">
        <Button variant="ghost" size="icon" onClick={onExit} aria-label="Back to library">
          <HouseIcon className="size-[18px]" />
        </Button>
        <button
          type="button"
          ref={stepsButtonRef}
          onClick={(e) => onToggleSteps(e.detail > 0)}
          aria-expanded={stepsOpen}
          aria-controls={hasSidebar ? "lesson-steps" : undefined}
          title={hasSidebar && stepsOpen ? "Hide steps" : "Show steps"}
          className="flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-left transition-[background-color,transform] duration-150 ease-(--ease-out) hover:bg-muted active:scale-[0.97]"
        >
          <StepsIcon className="size-[18px] shrink-0 text-ink-muted" />
          <span className="truncate text-sm font-medium">{chapterTitle}</span>
        </button>
        <div
          className="mx-2 hidden h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-muted sm:block"
          role="progressbar"
          aria-label="Lesson progress"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full origin-left rounded-full bg-ink transition-transform duration-300 ease-(--ease-out)"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>
        <div className="flex-1 sm:hidden" />
        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {stepNumber} / {stepCount}
        </span>
        {listenStatus}
        {invitesPiano && (
          <Button
            variant="outline"
            onClick={onToggleListening}
            className="mx-1 hidden h-8 rounded-full px-3 text-[13px] shadow-none roomy:inline-flex"
          >
            <PianoKeysIcon className="size-4" /> Connect piano
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleListening}
          aria-pressed={listenState !== "off"}
          aria-label={listenState === "off" ? "Listen to my piano" : "Stop listening"}
          title={listenState === "off" ? "Listen to my piano" : "Stop listening"}
          className={cn(
            invitesPiano && "roomy:hidden",
            listenState !== "off" &&
              "bg-cobalt/10 text-cobalt hover:bg-cobalt/15 hover:text-cobalt dark:hover:bg-cobalt/20",
          )}
        >
          {listenState === "off" ? (
            <MicrophoneSlashIcon className="size-[18px] text-ink-muted" />
          ) : listenIcon && listenState === "on" ? (
            listenIcon
          ) : (
            <MicrophoneIcon className={cn("size-[18px]", listenState === "starting" && "animate-pulse")} />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleSound}
          aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
          title={soundOn ? "Sound: on" : "Sound: off"}
        >
          {soundOn ? (
            <SpeakerHighIcon className="size-[18px]" />
          ) : (
            <SpeakerSlashIcon className="size-[18px] text-ink-muted" />
          )}
        </Button>
        <Button variant="ghost" size="icon" onClick={onOpenSettings} aria-label="Settings" title="Settings">
          <GearSixIcon className="size-[18px]" />
        </Button>
      </div>
    </header>
  )
}
