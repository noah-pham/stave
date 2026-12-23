import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

let seen = false

export function TurnSideways({ moved }: { moved: boolean }) {
  const [closed, setClosed] = useState(seen)
  const hidden = closed || moved
  useEffect(() => {
    if (hidden) seen = true
  }, [hidden])

  return (
    <button
      type="button"
      onClick={() => setClosed(true)}
      inert={hidden}
      className={cn(
        "absolute inset-0 z-20 hidden flex-col justify-end text-left upright:flex",
        "transition-opacity duration-300 ease-(--ease-out)",
        hidden && "pointer-events-none opacity-0",
      )}
    >
      <span
        aria-hidden
        className="absolute inset-0 backdrop-blur-md [mask-image:linear-gradient(to_bottom,transparent_5%,black_55%)]"
      />
      <span aria-hidden className="absolute inset-0 bg-linear-to-b from-transparent via-background/75 to-background" />
      <span className="relative flex items-center gap-4 px-(--gutter) pt-4 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <TurningPhone />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xl leading-tight font-semibold tracking-[-0.02em]">Best sideways</span>
          <span className="text-[15px] leading-snug text-ink-muted text-pretty">Turn your phone for bigger keys.</span>
        </span>
        <span className="flex h-11 shrink-0 items-center rounded-full bg-primary px-4 text-[15px] font-semibold text-primary-foreground">
          Stay upright
        </span>
      </span>
    </button>
  )
}

function TurningPhone() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-12 shrink-0" fill="none" stroke="currentColor">
      <rect x="15" y="6" width="18" height="33" rx="4.5" strokeWidth="1.75" opacity="0.3" strokeDasharray="3 3" />
      <rect x="6" y="19" width="36" height="20" rx="4.5" strokeWidth="2" fill="var(--paper)" />
      <path d="M11 32v3M16 32v3M21 32v3M26 32v3M31 32v3M36 32v3M8 31h32" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M36 6c3.5 1 6 3.6 6.8 7.2m0 0 2-3m-2 3-3-1.6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
