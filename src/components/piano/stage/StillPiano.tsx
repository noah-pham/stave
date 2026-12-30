import type { RefObject } from "react"
import type { PlayedNote } from "@openpiano/score"
import { FRAME_ASPECT, placeOf } from "./geometry"
import hands from "./hands.avif?inline"
import poster from "./poster.webp?inline"

const CELL = { x: 0.35, y: 0.55, w: 0.3, h: 0.45 }
const COLUMNS = 6
const CHORD = 5
const SAME_MOMENT = 0.01

type Side = PlayedNote["hand"]

const pictured: Record<Side, number[]> = {
  right: [64, 64, 64, 64, 67],
  left: [64, 64, 64, 64, 60],
}
const picturedChord = [60, 67]

function keysAt(notes: PlayedNote[], hand: Side, cursor: number): PlayedNote[] {
  const own = notes.filter((n) => n.hand === hand)
  const down = own.filter((n) => n.time <= cursor && n.release >= cursor)
  if (down.length || !own.length) return down
  const nearest = own.filter((n) => n.time <= cursor).at(-1) ?? own[0]
  return own.filter((n) => Math.abs(n.time - nearest.time) < SAME_MOMENT)
}

function middleOf(midis: number[]) {
  const places = [Math.min(...midis), Math.max(...midis)].map(placeOf)
  return { x: (places[0].x + places[1].x) / 2, y: Math.max(places[0].y, places[1].y) }
}

function StillHand({ keys, side }: { keys: PlayedNote[]; side: Side }) {
  if (!keys.length) return null
  const grip = keys.length > 1 ? CHORD : keys[0].finger - 1
  const from = middleOf(grip === CHORD ? picturedChord : [pictured[side][grip]])
  const to = middleOf(keys.map((n) => n.pitch))
  return (
    <div
      className="absolute"
      style={{
        left: `${(CELL.x + to.x - from.x) * 100}%`,
        top: `${(CELL.y + to.y - from.y) * 100}%`,
        width: `${CELL.w * 100}%`,
        height: `${CELL.h * 100}%`,
        backgroundImage: `url(${hands})`,
        backgroundSize: `${COLUMNS * 100}% 200%`,
        backgroundPosition: `${(grip / (COLUMNS - 1)) * 100}% ${side === "right" ? 0 : 100}%`,
      }}
    />
  )
}

type Props = { frameRef: RefObject<HTMLDivElement | null>; notes: PlayedNote[]; cursor: number; showHand: boolean }

export function StillPiano({ frameRef, notes, cursor, showHand }: Props) {
  return (
    <div
      ref={frameRef}
      aria-hidden
      className="absolute top-0 left-0 w-full origin-top-left select-none"
      style={{ aspectRatio: FRAME_ASPECT }}
    >
      <img src={poster} alt="" draggable={false} decoding="sync" className="size-full" />
      {showHand &&
        (["left", "right"] as const).map((side) => (
          <StillHand key={side} side={side} keys={keysAt(notes, side, cursor)} />
        ))}
    </div>
  )
}
