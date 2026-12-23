import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import type { Moment } from "@/lessons/types"
import { prettyName } from "@/music/notes"

type Props = {
  sequence: Moment[]
  current: number
  phraseEnd: number
  onPick: (i: number) => void
}

export function NoteStrip({ sequence, current, phraseEnd, onPick }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const strip = ref.current
    const note = strip?.querySelector<HTMLElement>(`[data-i="${current}"]`)
    if (!strip || !note) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const left = note.offsetLeft + note.offsetWidth / 2 - strip.clientWidth / 2
    strip.scrollTo({ left, behavior: reduce ? "instant" : "smooth" })
  }, [current, sequence])

  useEffect(() => {
    const strip = ref.current
    if (!strip) return
    const fade = () => {
      const after = strip.scrollWidth - strip.clientWidth - strip.scrollLeft
      strip.style.setProperty("--fade-left", `${Math.min(36, Math.max(0, strip.scrollLeft))}px`)
      strip.style.setProperty("--fade-right", `${Math.min(36, Math.max(0, after))}px`)
    }
    const observer = new ResizeObserver(fade)
    observer.observe(strip)
    strip.addEventListener("scroll", fade, { passive: true })
    fade()
    return () => {
      observer.disconnect()
      strip.removeEventListener("scroll", fade)
    }
  }, [sequence])

  const mixed = sequence.some((m) => m.rh)

  return (
    <div
      ref={ref}
      role="list"
      aria-label="Notes in this step"
      className={cn(
        "scroll-fade-x relative [--pad:clamp(6px,1vw,10px)] -mx-[calc(8px+var(--pad))] flex items-end gap-[clamp(2px,0.6vw,8px)] overflow-x-auto px-2 pb-3 short:pb-2 squat:pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        sequence.some((m) => m.rh && m.chord) ? "pt-5 short:pt-3.5 squat:pt-3" : "pt-1 squat:pt-0",
      )}
    >
      {sequence.map((m, i) => {
        const state = i < current ? "past" : i === current ? "now" : "future"
        const label = m.rh || !m.chord ? (m.rh ?? m.lh ?? []).map((n) => prettyName(n)).join(" ") : m.chord
        const hand = m.rh ? "rh" : "lh"
        return (
          <button
            key={i}
            data-i={i}
            role="listitem"
            type="button"
            onClick={() => onPick(i)}
            aria-current={state === "now" ? "step" : undefined}
            className={cn(
              "relative shrink-0 rounded-lg px-(--pad) py-1 text-[clamp(1.625rem,3.4vw,2.5rem)] leading-none upright:py-1.5 upright:text-[2rem] squat:py-0.5 squat:text-[clamp(1.375rem,8.5dvh,1.75rem)] font-semibold tracking-[-0.02em] whitespace-nowrap",
              "transition-[color,opacity] duration-200 ease-(--ease-out) outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              state === "past" && "text-ink/25 hover:text-ink/45",
              state === "future" &&
                (mixed && hand === "lh" ? "text-olive-text hover:text-olive-text/70" : "text-ink hover:text-ink/70"),
              i >= phraseEnd && "opacity-45",
              state === "now" && (hand === "rh" ? "text-ochre-text" : "text-olive-text"),
            )}
          >
            {m.rh && m.chord && (
              <span
                aria-label={`with ${m.chord}`}
                className={cn(
                  "absolute -top-3.5 left-(--pad) text-[13px] squat:-top-3 squat:text-xs font-semibold tracking-normal text-olive-text transition-opacity duration-200",
                  state === "past" && "opacity-40",
                )}
              >
                {m.chord}
              </span>
            )}
            {label}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-(--pad) -bottom-1.5 h-[3px] squat:-bottom-1 origin-center rounded-full transition-[transform,opacity] duration-200 ease-(--ease-out)",
                hand === "rh" ? "bg-ochre" : "bg-olive",
                state === "now" ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0",
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
