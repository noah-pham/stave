import { MicrophoneSlashIcon, PianoKeysIcon, SlidersHorizontalIcon } from "@/components/icons"
import { CheckMark } from "@/components/piano/CheckMark"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { MicLevelIcon } from "./MicLevelIcon"
import type { Listening } from "./useListening"

export type Feedback = { text: string; tone: "ok" | "warn" }

type Props = { listen: Listening; feedback: Feedback | null; paused: boolean }

export function ListeningBar({ listen, feedback, paused }: Props) {
  if (listen.state === "off" && !listen.error) return null
  const active = isHearing(listen, paused)

  return (
    <div className="relative z-25 flex min-h-9 shrink-0 squat:min-h-8 items-center gap-2 border-t border-line pr-[max(var(--gutter),env(safe-area-inset-right))] pl-[max(var(--gutter),env(safe-area-inset-left))] text-[13px] leading-tight">
      <span
        aria-hidden
        className={cn(
          "flex size-5 shrink-0 items-center justify-center transition-colors duration-200 ease-(--ease-out)",
          active ? "text-cobalt" : "text-ink-muted",
        )}
      >
        <ListeningIcon listen={listen} feedback={feedback} className="size-5" />
      </span>
      <ListeningStatus {...{ listen, feedback, paused }} className="flex-1 py-1 text-pretty" />
      {listen.error ? (
        <Button variant="ghost" size="sm" className="-mr-2 h-7 shrink-0 px-2 text-[13px]" onClick={listen.clearError}>
          OK
        </Button>
      ) : (
        listen.source && (
          <Button
            variant="ghost"
            size="sm"
            className="-mr-2 h-7 shrink-0 gap-1.5 px-2 text-[13px] font-normal text-ink-muted"
            onClick={() => listen.openSetup(listen.source === "midi" ? "midi" : "choose")}
            aria-label="Piano setup"
          >
            <SlidersHorizontalIcon className="size-4" /> <span className="hidden sm:inline">Piano setup</span>
          </Button>
        )
      )}
    </div>
  )
}

export function ListeningIcon({ listen, feedback, className }: Omit<Props, "paused"> & { className?: string }) {
  if (listen.error) return <MicrophoneSlashIcon className={cn(className, "text-destructive")} />
  if (feedback?.tone === "ok") return <CheckMark className="appear size-[18px] text-cobalt [--appear-rise:0px]" />
  if (listen.source === "midi") return <PianoKeysIcon className={className} />
  return <MicLevelIcon level={listen.level} className={className} />
}

export function ListeningStatus({ listen, feedback, paused, className }: Props & { className?: string }) {
  const status = listen.error || feedback?.text || statusText(listen, paused)
  return (
    <p role="status" className={cn("min-w-0 font-medium", className)}>
      <span
        key={status}
        className={cn(
          "appear block overflow-hidden text-ellipsis",
          !listen.error && feedback?.tone === "warn" && "text-ochre-text",
          !listen.error && !feedback && !isHearing(listen, paused) && "text-ink-muted",
        )}
      >
        {status}
      </span>
    </p>
  )
}

const isHearing = (listen: Listening, paused: boolean) => listen.state === "on" && !paused && !listen.unplugged

function statusText(listen: Listening, paused: boolean) {
  if (listen.state === "starting") return "Starting…"
  if (paused) return "Paused while Stave plays"
  if (listen.unplugged) return "Keyboard unplugged. Plug it back in to carry on."
  return listen.source === "midi" ? "Listening to your keyboard" : "Listening"
}
