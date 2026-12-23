import { useEffect, useRef } from "react"
import { MicrophoneIcon } from "@/components/icons"
import { cn } from "@/lib/utils"
import type { Level } from "./level"

export function MicLevelIcon({ level, className }: { level: Level; className?: string }) {
  const fill = useRef<SVGRectElement>(null)

  useEffect(() => {
    let shown = 0
    const show = () => {
      if (!fill.current) return
      const next = level.get()
      fill.current.style.transitionDuration = next > shown ? "90ms" : "420ms"
      fill.current.style.transform = `translateY(${(1 - next) * 100}%)`
      shown = next
    }
    show()
    return level.subscribe(show)
  }, [level])

  return (
    <span className={cn("relative block", className)}>
      <MicrophoneIcon className="size-full" />
      <svg viewBox="0 0 256 256" className="absolute inset-0 size-full" aria-hidden>
        <clipPath id="mic-capsule">
          <rect x="88" y="24" width="80" height="144" rx="40" />
        </clipPath>
        <g clipPath="url(#mic-capsule)">
          <rect
            ref={fill}
            x="88"
            y="24"
            width="80"
            height="144"
            fill="currentColor"
            className="transition-transform ease-(--ease-out) [transform-box:fill-box]"
          />
        </g>
      </svg>
    </span>
  )
}
