import { useEffect, useMemo, useState, type RefObject } from "react"
import { cn } from "@/lib/utils"
import { isBlack, midiName } from "@/music/notes"
import { CheckMark } from "../CheckMark"
import { isQuiet, type Hand, type KeyMark } from "../Keyboard"
import type { HandMove } from "../moves"
import { MoveTrail } from "../MoveTrail"

type Label = { midi: number; text: string; mark?: KeyMark; correct?: boolean }

const MIDDLE_C = 60
const LEAVE_MS = 140

const LIGHT: Record<Hand, string> = { rh: "text-[#ffb067]", lh: "text-[#c3cf7a]" }

type Props = {
  moves: HandMove[]
  marks?: Map<number, KeyMark>
  heard?: Map<number, "ok" | "wrong">
  from: number
  to: number
  boxRef: RefObject<HTMLDivElement | null>
  onChange: () => void
}

export function KeyLabels({ moves, marks, heard, from, to, boxRef, onChange }: Props) {
  const labels = useMemo(() => labelsFor(marks, heard, from, to), [marks, heard, from, to])
  const shown = useLeaving(labels)

  useEffect(onChange, [shown, moves, onChange])

  return (
    <div ref={boxRef} className="key-rail pointer-events-none absolute inset-x-0 top-0 h-[26px]" aria-hidden>
      {moves.map((move) => (
        <MoveTrail key={`${move.hand} ${move.time}`} move={move} className={LIGHT[move.hand]} />
      ))}
      {shown.map(({ label: { midi, text, mark, correct }, leaving }) => {
        const quiet = !correct && (!mark || isQuiet(mark))
        const held = !correct && mark?.state === "held"
        return (
          <span
            key={midi}
            data-midi={midi}
            data-leaving={leaving || undefined}
            data-quiet={quiet || undefined}
            className="absolute inset-y-0 left-0 w-0"
          >
            <span
              className={cn(
                "key-label absolute inset-y-0 left-0 flex w-max -translate-x-1/2 items-center justify-center pb-[2px] leading-none font-semibold tracking-[-0.01em]",
                "text-[clamp(14px,calc(var(--key,20px)*0.55),20px)]",
                leaving && "key-label-leaving",
                correct ? "text-[#a9c0ff]" : mark ? "text-[#f6efe2]" : "text-[11px] text-white/35",
                quiet && "font-medium",
                quiet && mark && "opacity-40",
                held && "opacity-65",
              )}
            >
              {correct ? <CheckMark className="size-[1.15em]" /> : text}
            </span>
            <span
              className={cn(
                "key-light",
                isBlack(midi) && "key-light-black",
                correct ? "text-[#a9c0ff]" : mark && LIGHT[mark.hand],
                held && "opacity-50",
                (quiet || leaving) && "opacity-0",
              )}
            />
          </span>
        )
      })}
    </div>
  )
}

function labelsFor(marks: Props["marks"], heard: Props["heard"], from: number, to: number): Label[] {
  const labels: Label[] = []
  marks?.forEach((mark, midi) => {
    if (!mark.unlabelled && heard?.get(midi) !== "ok") labels.push({ midi, text: mark.label ?? midiName(midi), mark })
  })
  heard?.forEach((kind, midi) => kind === "ok" && labels.push({ midi, text: "", correct: true }))
  const anotherC = labels.some(({ midi }) => midi % 12 === 0)
  if (!anotherC && from <= MIDDLE_C && to >= MIDDLE_C) labels.push({ midi: MIDDLE_C, text: "C4" })
  return labels
}

type Shown = { label: Label; leaving: boolean }

function useLeaving(labels: Label[]): Shown[] {
  const [state, setState] = useState<{ labels: Label[]; shown: Shown[] }>({ labels: [], shown: [] })
  let { shown } = state
  if (state.labels !== labels) {
    const present = new Set(labels.map(({ midi }) => midi))
    shown = [
      ...labels.map((label) => ({ label, leaving: false })),
      ...shown.filter(({ label }) => !present.has(label.midi)).map(({ label }) => ({ label, leaving: true })),
    ].sort((a, b) => a.label.midi - b.label.midi)
    setState({ labels, shown })
  }

  useEffect(() => {
    if (!shown.some(({ leaving }) => leaving)) return
    const timer = window.setTimeout(
      () => setState((s) => ({ ...s, shown: s.shown.filter(({ leaving }) => !leaving) })),
      LEAVE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [shown])

  return shown
}
