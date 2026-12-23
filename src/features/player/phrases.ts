import type { Moment } from "@/lessons/types"

const SHORTEST = 4
const USUAL = 8
const LONGEST = 11
const CHORD_CHANGE = 0.3

export type Phrase = { start: number; end: number }

export function phrasesOf(sequence: Moment[]): Phrase[] {
  const phrases: Phrase[] = []
  let start = 0
  while (sequence.length - start > LONGEST) {
    const end = restingPoint(sequence, start)
    phrases.push({ start, end })
    start = end
  }
  if (start < sequence.length) phrases.push({ start, end: sequence.length })
  return phrases
}

function restingPoint(sequence: Moment[], start: number) {
  const usual = start + USUAL
  const furthest = Math.min(start + LONGEST, sequence.length - SHORTEST)
  let best = Math.min(usual, furthest)
  for (let end = start + SHORTEST; end <= furthest; end++) {
    const gain = restAt(sequence, end) - restAt(sequence, best)
    const closer = Math.abs(end - usual) < Math.abs(best - usual)
    if (gain > 0 || (gain === 0 && closer)) best = end
  }
  return best
}

function restAt(sequence: Moment[], end: number) {
  const newChord = sequence[end].rh && sequence[end].lh
  return (sequence[end - 1].beats ?? 0.5) + (newChord ? CHORD_CHANGE : 0)
}

export function phraseAt(phrases: Phrase[], moment: number): number {
  return Math.max(
    0,
    phrases.findIndex((p) => moment >= p.start && moment < p.end),
  )
}
