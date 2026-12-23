import { isBlack } from "@/music/notes"
import type { Hand, KeyMark } from "./Keyboard"

export const WHITES = Array.from({ length: 88 }, (_, i) => i + 21).filter((m) => !isBlack(m))
export const BLACKS = Array.from({ length: 88 }, (_, i) => i + 21).filter(isBlack)

export const whiteIndex = (midi: number) => {
  const i = WHITES.findIndex((m) => m >= midi)
  if (i === -1) return WHITES.length - 1
  return WHITES[i] === midi ? i : Math.max(0, i - 1)
}

export const keyCentre = (midi: number) => whiteIndex(midi) + (isBlack(midi) ? 1 : 0.5)

export type KeyRow = { hand?: Hand; from: number; to: number }

const KEY_WIDTH = 27
const MIN_VISIBLE = 13
const MIN_SPLIT_HEIGHT = 165

export const visibleWhites = (width: number, lessonWhites: number) =>
  Math.min(lessonWhites, Math.max(MIN_VISIBLE, Math.floor(width / KEY_WIDTH)))

const span = (midis: number[]): [number, number] => {
  const edges = midis.flatMap((m) => (isBlack(m) ? [whiteIndex(m), whiteIndex(m) + 1] : [whiteIndex(m)]))
  return [Math.min(...edges), Math.max(...edges)]
}

const rowAt = (start: number, count: number, hand?: Hand): KeyRow => {
  const first = Math.max(0, Math.min(WHITES.length - count, start))
  return { hand, from: WHITES[first], to: WHITES[first + count - 1] }
}

const centred = ([lo, hi]: [number, number], count: number) => Math.round((lo + hi + 1 - count) / 2)

function followed(moments: number[][], current: number, count: number, hand?: Hand): KeyRow {
  const all = span(moments.flat())
  if (all[1] - all[0] < count) return rowAt(centred(all, count), count, hand)
  let start: number | null = null
  moments.forEach((midis, i) => {
    if (!midis.length || (i > current && start !== null)) return
    const [lo, hi] = span(midis)
    if (start === null || lo < start || hi >= start + count) start = centred([lo, hi], count)
  })
  return rowAt(start ?? 0, count, hand)
}

export function keyRows(
  moments: Record<Hand, number[][]>,
  current: number,
  count: number,
  height: number,
  fallback: [number, number],
): KeyRow[] {
  const rh = moments.rh.flat()
  const lh = moments.lh.flat()
  const all = [...rh, ...lh]
  if (!all.length) return [rowAt(centred(span(fallback), count), count)]
  const [lo, hi] = span(all)
  if (hi - lo < count) return [rowAt(centred([lo, hi], count), count)]
  if (!rh.length) return [followed(moments.lh, current, count)]
  if (!lh.length || height < MIN_SPLIT_HEIGHT) return [followed(moments.rh, current, count)]
  return [followed(moments.rh, current, count, "rh"), followed(moments.lh, current, count, "lh")]
}

export function marksOf(marks: Map<number, KeyMark> | undefined, hand?: Hand) {
  if (!marks || !hand) return marks
  return new Map([...marks].filter(([, mark]) => mark.hand === hand))
}
