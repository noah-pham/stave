import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { useSize } from "@/hooks/use-size"
import { cn } from "@/lib/utils"
import { midiName } from "@/music/notes"
import { CheckMark } from "./CheckMark"
import { BLACKS, whiteIndex, WHITES } from "./layout"
import type { StageNote } from "./stage/plan"

const FlatHands = lazy(() => import("./FlatHands"))

export type Hand = "rh" | "lh"
type KeyState = "now" | "held" | "next" | "soon" | "later"
export type KeyMark = { hand: Hand; state: KeyState; label?: string; unlabelled?: boolean }

type QuietMark = KeyMark & { state: "next" | "soon" | "later" }

export const isQuiet = (mark?: KeyMark): mark is QuietMark =>
  mark?.state === "next" || mark?.state === "soon" || mark?.state === "later"

type Props = {
  from: number
  to: number
  marks?: Map<number, KeyMark>
  heard?: Map<number, "ok" | "wrong">
  onPress?: (midi: number) => void
  label?: string
  keyHeight?: number | string
  fingering?: { notes: StageNote[]; cursor: number; hands: Hand[]; drawn: boolean }
  className?: string
}

const TOUCH_HOLD = 80

const HAND_FILL: Record<Hand, string> = {
  rh: "bg-ochre",
  lh: "bg-olive",
}
const HAND_SOFT: Record<Hand, string> = {
  rh: "bg-ochre-soft",
  lh: "bg-olive-soft",
}
const HAND_RING: Record<Hand, string> = {
  rh: "ring-ochre",
  lh: "ring-olive",
}
const QUIET_TINT: Record<Hand, Record<"soon" | "later", string>> = {
  rh: {
    soon: "bg-[color-mix(in_oklab,var(--key-white)_70%,var(--ochre))]",
    later: "bg-[color-mix(in_oklab,var(--key-white)_86%,var(--ochre))]",
  },
  lh: {
    soon: "bg-[color-mix(in_oklab,var(--key-white)_70%,var(--olive))]",
    later: "bg-[color-mix(in_oklab,var(--key-white)_86%,var(--olive))]",
  },
}
const QUIET_BLACK: Record<Hand, Record<"soon" | "later", string>> = {
  rh: {
    soon: "from-[color-mix(in_oklab,var(--key-black-top)_85%,var(--ochre))] to-[color-mix(in_oklab,var(--key-black)_50%,var(--ochre))]",
    later:
      "from-[color-mix(in_oklab,var(--key-black-top)_95%,var(--ochre))] to-[color-mix(in_oklab,var(--key-black)_75%,var(--ochre))]",
  },
  lh: {
    soon: "from-[color-mix(in_oklab,var(--key-black-top)_85%,var(--olive))] to-[color-mix(in_oklab,var(--key-black)_50%,var(--olive))]",
    later:
      "from-[color-mix(in_oklab,var(--key-black-top)_95%,var(--olive))] to-[color-mix(in_oklab,var(--key-black)_75%,var(--olive))]",
  },
}
const KEY_LABEL: Record<Hand, string> = {
  rh: "text-[var(--key-label-rh)]",
  lh: "text-[var(--key-label-lh)]",
}
export function Keyboard({
  from,
  to,
  marks,
  heard,
  onPress,
  label = "Piano keyboard",
  keyHeight,
  fingering,
  className,
}: Props) {
  const [pressed, setPressed] = useState<number | null>(null)
  const touch = useRef<{ midi: number; timer: number } | null>(null)
  const [scroller, size] = useSize<HTMLDivElement>()
  const [strip, keys] = useSize<HTMLDivElement>()
  const start = whiteIndex(from)
  const count = whiteIndex(to) - start + 1
  const keyWidth = size.width / count

  const placed = useRef(0)
  useEffect(() => {
    if (!keyWidth) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const slide = placed.current === keyWidth && !still
    placed.current = keyWidth
    scroller.current?.scrollTo({ left: start * keyWidth, behavior: slide ? "smooth" : "instant" })
  }, [scroller, start, keyWidth, marks])

  const w = 100 / WHITES.length
  const bw = w * 0.62

  const press = useCallback(
    (midi: number) => {
      setPressed(midi)
      onPress?.(midi)
    },
    [onPress],
  )
  const down = (e: React.PointerEvent, midi: number) => {
    if (e.pointerType !== "touch") {
      e.preventDefault()
      press(midi)
      return
    }
    if (touch.current) window.clearTimeout(touch.current.timer)
    const timer = window.setTimeout(() => {
      touch.current = null
      press(midi)
    }, TOUCH_HOLD)
    touch.current = { midi, timer }
  }
  const drop = () => {
    if (touch.current) window.clearTimeout(touch.current.timer)
    touch.current = null
    setPressed(null)
  }
  const release = () => {
    const quickTap = touch.current?.midi
    drop()
    if (quickTap === undefined) return
    press(quickTap)
    window.setTimeout(() => setPressed((midi) => (midi === quickTap ? null : midi)), 120)
  }

  return (
    <div
      ref={scroller}
      className={cn(
        "isolate h-full w-full touch-pan-x overflow-x-auto overflow-y-hidden overscroll-x-contain select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      onPointerUp={release}
      onPointerLeave={drop}
      onPointerCancel={drop}
      role="group"
      aria-label={label}
    >
      <div
        ref={strip}
        className="relative h-full"
        style={{ width: `${(WHITES.length / count) * 100}%`, height: keyHeight }}
      >
        <div className="absolute inset-0 flex gap-[2px]">
          {WHITES.map((midi) => {
            const mark = marks?.get(midi)
            const hit = heard?.get(midi)
            const isC = midi % 12 === 0
            return (
              <button
                key={midi}
                type="button"
                aria-label={`${midiName(midi)}${Math.floor(midi / 12) - 1}`}
                onPointerDown={(e) => down(e, midi)}
                className={cn(
                  "relative flex-1 rounded-b-[10px] border border-t-0 border-[var(--key-white-edge)] bg-[var(--key-white)]",
                  "shadow-[inset_0_-6px_0_rgba(0,0,0,0.05)] transition-[background-color,transform,box-shadow] duration-150 ease-(--ease-out)",
                  pressed === midi && "translate-y-[1px] shadow-[inset_0_-2px_0_rgba(0,0,0,0.05)]",
                  mark?.state === "now" && cn(HAND_FILL[mark.hand], "border-transparent"),
                  mark?.state === "held" && cn(HAND_SOFT[mark.hand]),
                  isQuiet(mark) && QUIET_TINT[mark.hand][mark.state === "later" ? "later" : "soon"],
                  hit && "translate-y-[1px]",
                )}
              >
                {hit && <HeardFlash kind={hit} badge="top-[76%]" />}
                <span className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex flex-col items-center gap-0.5">
                  {mark?.unlabelled ? null : mark ? (
                    <span
                      className={cn(
                        "text-[clamp(11px,1.6vw,15px)] font-semibold leading-none tracking-tight",
                        isQuiet(mark) && "font-medium opacity-75",
                        mark.state === "now"
                          ? cn("rounded-[5px] px-1 py-0.5 text-on-hand", HAND_FILL[mark.hand])
                          : isQuiet(mark)
                            ? KEY_LABEL[mark.hand]
                            : "text-ink",
                      )}
                    >
                      {mark.label ?? midiName(midi)}
                    </span>
                  ) : isC ? (
                    <span className="text-[10px] font-medium leading-none text-ink-muted/70">
                      {midi === 60 ? "C4" : `C${Math.floor(midi / 12) - 1}`}
                    </span>
                  ) : null}
                  {midi === 60 && (
                    <span
                      className={cn("h-1 w-1 rounded-full", mark?.state === "now" ? "bg-white/80" : "bg-cobalt")}
                      title="Middle C"
                    />
                  )}
                </span>
              </button>
            )
          })}
        </div>

        {BLACKS.map((midi) => {
          const mark = marks?.get(midi)
          const hit = heard?.get(midi)
          const left = (whiteIndex(midi) + 1) * w - bw / 2
          return (
            <button
              key={midi}
              type="button"
              aria-label={midiName(midi)}
              onPointerDown={(e) => down(e, midi)}
              style={{ left: `${left}%`, width: `${bw}%` }}
              className={cn(
                "absolute top-0 h-[60%] rounded-b-[7px] bg-[var(--key-black)]",
                "bg-gradient-to-b from-[var(--key-black-top)] to-[var(--key-black)] shadow-[0_3px_0_rgba(0,0,0,0.25)]",
                "transition-[background-color,transform,box-shadow] duration-150 ease-(--ease-out)",
                pressed === midi && "translate-y-[1px] shadow-[0_1px_0_rgba(0,0,0,0.25)]",
                mark?.state === "now" && cn(HAND_FILL[mark.hand], "from-transparent to-transparent"),
                mark?.state === "held" &&
                  cn(
                    "from-transparent to-transparent ring-[3px] ring-inset",
                    mark.hand === "rh" ? "bg-ochre/70" : "bg-olive/70",
                    HAND_RING[mark.hand],
                  ),
                isQuiet(mark) && QUIET_BLACK[mark.hand][mark.state === "later" ? "later" : "soon"],
                hit && "translate-y-[1px]",
              )}
            >
              {hit && <HeardFlash kind={hit} badge="top-1/2" />}
              {mark && !mark.unlabelled && (
                <span
                  className={cn(
                    "pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 rounded-[5px] px-0.5 py-0.5 text-[clamp(10px,1.3vw,13px)] font-semibold leading-none",
                    mark.state === "now"
                      ? cn("text-on-hand", HAND_FILL[mark.hand])
                      : cn("bg-[var(--key-black)] text-white", isQuiet(mark) && "font-medium text-white/80"),
                  )}
                >
                  {mark.label ?? midiName(midi)}
                </span>
              )}
            </button>
          )
        })}
        {fingering && keyWidth > 0 && (
          <Suspense fallback={null}>
            <FlatHands {...fingering} keyWidth={keyWidth} keyHeight={keys.height} room={size.height} />
          </Suspense>
        )}
      </div>
    </div>
  )
}

function HeardFlash({ kind, badge }: { kind: "ok" | "wrong"; badge: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 z-15 rounded-[inherit] animate-in fade-in-0 zoom-in-95 duration-150",
        kind === "ok"
          ? "bg-cobalt/25 ring-[3px] ring-inset ring-cobalt"
          : "bg-destructive/20 ring-[3px] ring-inset ring-destructive/80",
      )}
    >
      {kind === "ok" && (
        <CorrectBadge
          className={cn("absolute left-1/2 aspect-square w-[min(90%,26px)] -translate-x-1/2 -translate-y-1/2", badge)}
        />
      )}
    </span>
  )
}

function CorrectBadge({ className }: { className?: string }) {
  return (
    <span className={cn("key-label flex items-center justify-center rounded-full bg-cobalt text-white", className)}>
      <CheckMark className="size-[62%]" />
    </span>
  )
}
