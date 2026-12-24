import type { KeyMark } from "@/components/piano/Keyboard"
import type { HandPosition, Lesson, Moment, Step } from "@/lessons/types"
import { WHITES } from "@/components/piano/layout"
import { SETTLE } from "@/components/piano/moves"
import { prettyName, toMidi } from "@/music/notes"
import type { Phrase } from "./phrases"
import type { StageNote } from "@/components/piano/stage/plan"

export type FlatStep = { step: Step; chapterIndex: number; index: number }

export function flatten(lesson: Lesson): FlatStep[] {
  const out: FlatStep[] = []
  lesson.chapters.forEach((c, chapterIndex) =>
    c.steps.forEach((step) => out.push({ step, chapterIndex, index: out.length })),
  )
  return out
}

export function heldLeftHand(seq: Moment[], i: number): { notes: string[]; fresh: boolean } | null {
  for (let j = i; j >= 0; j--) {
    const lh = seq[j]?.lh
    if (lh) return { notes: lh, fresh: j === i }
  }
  return null
}

export function heldRightHand(seq: Moment[], i: number): string[] {
  if (seq[i]?.rh) return []
  let elapsed = 0
  for (let j = i - 1; j >= 0; j--) {
    const m = seq[j]
    elapsed += m.beats ?? 0.5
    if (m.rh) return (m.rhBeats ?? 0) > elapsed + 0.001 ? m.rh : []
  }
  return []
}

function ahead(hand: KeyMark["hand"], state: KeyMark["state"], note: string, together: string[] = []): KeyMark {
  const mark: KeyMark = { hand, state, label: prettyName(note) }
  return together.length > 1 ? { ...mark, unlabelled: true } : mark
}

export function marksFor(step: Step, momentIndex: number): Map<number, KeyMark> {
  const marks = new Map<number, KeyMark>()
  const set = (note: string, mark: KeyMark) => marks.set(toMidi(note), mark)

  if (step.focus) {
    step.focus.lh?.forEach((n) => set(n, { hand: "lh", state: "now", label: step.focusLabels?.[n] ?? prettyName(n) }))
    step.focus.rh?.forEach((n) => set(n, { hand: "rh", state: "now", label: step.focusLabels?.[n] ?? prettyName(n) }))
  }

  const seq = step.sequence
  if (seq && seq.length) {
    const i = Math.min(Math.max(momentIndex, 0), seq.length - 1)
    const next = seq[i + 1]
    next?.lh?.forEach((n) => set(n, ahead("lh", "next", n, next.lh)))
    next?.rh?.forEach((n) => set(n, ahead("rh", "next", n, next.rh)))
    const lh = heldLeftHand(seq, i)
    lh?.notes.forEach((n) => set(n, { hand: "lh", state: lh.fresh ? "now" : "held", label: prettyName(n) }))
    heldRightHand(seq, i).forEach((n) => set(n, { hand: "rh", state: "held", label: prettyName(n) }))
    seq[i].rh?.forEach((n) => set(n, { hand: "rh", state: "now", label: prettyName(n) }))
  }
  return marks
}

export function withUpcoming(
  marks: Map<number, KeyMark>,
  sequence: Moment[],
  momentIndex: number,
  { end }: Phrase,
): Map<number, KeyMark> {
  const out = new Map(marks)
  marks.forEach((mark, midi) => mark.state === "next" && out.set(midi, { ...mark, state: "soon" }))
  for (let i = momentIndex + 2; i < end; i++) {
    const add = (hand: KeyMark["hand"]) => (note: string, _: number, together: string[]) => {
      const midi = toMidi(note)
      if (!out.has(midi)) out.set(midi, ahead(hand, "later", note, together))
    }
    sequence[i].lh?.forEach(add("lh"))
    sequence[i].rh?.forEach(add("rh"))
  }
  return out
}

const MAX_SPAN = 52
const MIN_SPAN = 24

function padded(notes: number[]): [number, number] {
  let lo = Math.min(...notes) - 3
  let hi = Math.max(...notes) + 3
  if (hi - lo < MIN_SPAN) {
    const extra = MIN_SPAN - (hi - lo)
    lo -= Math.floor(extra / 2)
    hi += Math.ceil(extra / 2)
  }
  return [lo, hi]
}

export function rangeFor(step: Step): [number, number] {
  if (step.range) return [toMidi(step.range[0]), toMidi(step.range[1])]
  const seq = step.sequence ?? []
  const rh = [...(step.focus?.rh ?? []), ...seq.flatMap((m) => m.rh ?? [])].map(toMidi)
  const lh = [...(step.focus?.lh ?? []), ...seq.flatMap((m) => m.lh ?? [])].map(toMidi)
  const all = [...rh, ...lh]
  if (!all.length) return [toMidi("C3"), toMidi("C6")]
  const full = padded(all)
  if (full[1] - full[0] <= MAX_SPAN || !rh.length) return full
  return padded(rh)
}

export function midisOf(m: Moment | undefined): { rh: number[]; lh: number[] } {
  return { rh: (m?.rh ?? []).map(toMidi), lh: (m?.lh ?? []).map(toMidi) }
}

export function momentsOf(step: Step): { rh: number[][]; lh: number[][] } {
  const moments: Moment[] = step.sequence?.length ? step.sequence : [step.focus ?? {}]
  return { rh: moments.map((m) => midisOf(m).rh), lh: moments.map((m) => midisOf(m).lh) }
}

export function momentNotes(step: Step, i: number): { rh: number[]; lh: number[] } {
  if (step.sequence?.length) return midisOf(step.sequence[i])
  return { rh: (step.focus?.rh ?? []).map(toMidi), lh: (step.focus?.lh ?? []).map(toMidi) }
}

export function isChord(step: Step, i: number) {
  const { rh, lh } = momentNotes(step, i)
  return !rh.length && lh.length > 1
}

const LEAD = 0.8

export type StageTimeline = {
  notes: StageNote[]
  at: number[]
  start: number
}

const LONGEST_LIFT = 0.3

const chordFinger = (position: HandPosition | undefined, lh: string[], k: number) =>
  position?.chords?.[lh.join(" ")]?.[k] ?? position?.lh?.[lh[k]]

export function stageTimeline(step: Step, secPerBeat: number, position?: HandPosition): StageTimeline {
  const seq = step.sequence ?? []
  const notes: StageNote[] = []
  if (seq.length) {
    const starts: number[] = []
    let t = 0
    for (const m of seq) {
      starts.push(t)
      t += (m.beats ?? 0.5) * secPerBeat
    }
    seq.forEach((m, i) => {
      const dur = Math.max(0.2, (m.rhBeats ?? m.beats ?? 0.5) * secPerBeat * 0.9)
      m.rh?.forEach((n, k) =>
        notes.push({
          midi: toMidi(n),
          time: LEAD + starts[i],
          duration: dur,
          hand: "rh",
          finger: m.fingers?.[k] ?? position?.rh?.[n],
        }),
      )
      if (m.lh) {
        const j = seq.findIndex((o, k) => k > i && o.lh)
        const end = j === -1 ? t + 0.6 : starts[j]
        const held = end - starts[i]
        const { lh } = m
        lh.forEach((n, k) =>
          notes.push({
            midi: toMidi(n),
            time: LEAD + starts[i],
            duration: Math.max(0.2, held - Math.max(0.05, Math.min(LONGEST_LIFT, held * 0.3))),
            hand: "lh",
            finger: m.leftFingers?.[k] ?? chordFinger(position, lh, k),
          }),
        )
      }
    })
    return { notes, at: starts.map((s) => LEAD + s + SETTLE), start: LEAD }
  }
  const lh = step.focus?.lh ?? []
  const rh = step.focus?.rh ?? []
  if (!lh.length && !rh.length) return { notes, at: [0], start: 0 }
  const gap = lh.length ? 0 : 0.45
  const last = Math.max(0, rh.length - 1) * gap
  lh.forEach((n, k) =>
    notes.push({ midi: toMidi(n), time: LEAD, duration: 2.4, hand: "lh", finger: chordFinger(position, lh, k) }),
  )
  rh.forEach((n, i) =>
    notes.push({
      midi: toMidi(n),
      time: LEAD + i * gap,
      duration: last - i * gap + 1.6,
      hand: "rh",
      finger: position?.rh?.[n],
    }),
  )
  return { notes, at: [LEAD + last + SETTLE + 0.02], start: LEAD }
}

const whitesIn = ([lo, hi]: [number, number]) => WHITES.filter((m) => m >= lo && m <= hi).length

export function lessonWhiteKeys(steps: FlatStep[]): number {
  return Math.max(15, ...steps.map(({ step }) => whitesIn(rangeFor(step)) + 1))
}

export function windowFor([lo, hi]: [number, number], whites: number): [number, number] {
  const count = Math.min(whites, WHITES.length)
  const centre = (lo + hi) / 2
  let mid = 0
  WHITES.forEach((m, i) => {
    if (Math.abs(m - centre) < Math.abs(WHITES[mid] - centre)) mid = i
  })
  const start = Math.max(0, Math.min(WHITES.length - count, mid - Math.floor(count / 2)))
  return [WHITES[start], WHITES[start + count - 1]]
}
