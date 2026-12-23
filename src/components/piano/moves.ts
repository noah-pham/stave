import type { Hand } from "./Keyboard"
import { keyCentre } from "./layout"
import type { StageNote } from "./stage/plan"

export const SETTLE = 0.12
export const MOVE_MS = 420

export type HandMove = { hand: Hand; time: number; from: number; to: number }
export type FingeredNote = Omit<StageNote, "finger"> & { finger: number }

const REACH = [1.6, 0.8, 0.6, 0.8, 1.6]
const SMALLEST_MOVE = 2
const SAME_MOMENT = 0.01

type Room = [number, number]

function roomFor(keys: FingeredNote[]): Room {
  const side = keys[0].hand === "rh" ? 1 : -1
  const rooms = keys.map(({ midi, finger }): Room => {
    const palm = keyCentre(midi) - side * (finger - 3)
    return [palm - REACH[finger - 1], palm + REACH[finger - 1]]
  })
  const lo = Math.max(...rooms.map(([from]) => from))
  const hi = Math.min(...rooms.map(([, to]) => to))
  return lo <= hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2]
}

function movesOf(notes: FingeredNote[]): HandMove[] {
  const moments: FingeredNote[][] = []
  for (const note of [...notes].sort((a, b) => a.time - b.time || a.midi - b.midi)) {
    const last = moments.at(-1)
    if (last && note.time - last[0].time < SAME_MOMENT) last.push(note)
    else moments.push([note])
  }
  const moves: HandMove[] = []
  let rest: Room | null = null
  moments.forEach((keys, i) => {
    const room = roomFor(keys)
    const shared: Room | null = rest && [Math.max(rest[0], room[0]), Math.min(rest[1], room[1])]
    if (!rest || !shared || shared[0] <= shared[1]) {
      rest = shared ?? room
      return
    }
    const up = room[0] > rest[1]
    rest = room
    const before = moments[i - 1]
    const from = before.at(up ? -1 : 0)!.midi
    const to = keys.at(up ? -1 : 0)!.midi
    const distance = (keyCentre(to) - keyCentre(from)) * (up ? 1 : -1)
    if (distance >= SMALLEST_MOVE) moves.push({ hand: keys[0].hand, time: keys[0].time, from, to })
  })
  return moves
}

export function handMoves(notes: FingeredNote[]): HandMove[] {
  return (["lh", "rh"] as const).flatMap((hand) => movesOf(notes.filter((n) => n.hand === hand)))
}

export const movesAt = (moves: HandMove[], cursor: number) =>
  moves.filter(({ time }) => Math.abs(time + SETTLE - cursor) < SAME_MOMENT)
