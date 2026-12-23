import { useMemo } from "react"
import { useSize } from "@/hooks/use-size"
import { Keyboard, type Hand, type KeyMark } from "./Keyboard"
import { KeyboardMap } from "./KeyboardMap"
import { keyRows, marksOf, visibleWhites } from "./layout"
import type { StageNote } from "./stage/plan"

const LONGEST_KEY = 6
const ROOM_FOR_HAND = 1.7
const HAND_NAME: Record<Hand, string> = { rh: "Right hand keys", lh: "Left hand keys" }

type Props = {
  from: number
  to: number
  lessonWhites: number
  moments: Record<Hand, number[][]>
  current: number
  marks?: Map<number, KeyMark>
  heard?: Map<number, "ok" | "wrong">
  notes: StageNote[]
  cursor: number
  showHand: boolean
  onPress?: (midi: number) => void
}

export function UprightKeys({
  from,
  to,
  lessonWhites,
  moments,
  current,
  marks,
  heard,
  notes,
  cursor,
  showHand,
  onPress,
}: Props) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const count = visibleWhites(width, lessonWhites)
  const rows = useMemo(
    () => keyRows(moments, current, count, height, [from, to]),
    [moments, current, count, height, from, to],
  )
  const single = rows.length === 1
  const keyWidth = width / count
  const keyHeight = Math.min(keyWidth * LONGEST_KEY, height - keyWidth * ROOM_FOR_HAND)

  return (
    <div className="flex h-full flex-col gap-2.5 overflow-hidden pt-2.5">
      <KeyboardMap rows={rows} marks={marks} className="shrink-0 px-(--gutter)" />
      <div ref={ref} className="flex min-h-0 flex-1 flex-col gap-2">
        {width > 0 &&
          rows.map((row) => (
            <div key={row.hand ?? "both"} className="min-h-0 flex-1">
              <Keyboard
                from={row.from}
                to={row.to}
                marks={marksOf(marks, row.hand)}
                heard={heard}
                onPress={onPress}
                label={row.hand && HAND_NAME[row.hand]}
                fingering={showHand ? { notes, cursor, hands: row.hand ? [row.hand] : ["lh", "rh"] } : undefined}
                keyHeight={single ? keyHeight : undefined}
              />
            </div>
          ))}
      </div>
    </div>
  )
}
