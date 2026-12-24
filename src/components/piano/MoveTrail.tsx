import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"
import type { HandMove } from "./moves"

export function MoveTrail({
  move: { from, to },
  className,
  style,
}: {
  move: HandMove
  className?: string
  style?: CSSProperties
}) {
  return (
    <span
      data-from={from}
      data-to={to}
      className={cn("move-trail", to < from && "-scale-x-100", className)}
      style={style}
    >
      <svg viewBox="0 0 8 12" className="move-trail-head" fill="none" stroke="currentColor" strokeWidth={2.2}>
        <path d="M1.5 1.5 6 6l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}
