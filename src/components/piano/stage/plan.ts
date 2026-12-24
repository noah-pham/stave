import type { Finger } from "@/lessons/types"
import type { Note, PlayedNote } from "@openpiano/score"
import { byTime } from "@openpiano/fingering/attacks"
import { assign } from "@openpiano/fingering/fingers"
import type { Part } from "@openpiano/fingering/hands"
import { prepareReleases } from "@openpiano/fingering/release"
import { rollChords } from "@openpiano/fingering/roll"
import { planFingering } from "@openpiano/fingering"

export type StageNote = { midi: number; time: number; duration: number; hand: "rh" | "lh"; finger?: Finger }

const STEADY_GAP = 0.25

function atSteadyPace(input: StageNote[]): StageNote[] {
  const onsets = [...new Set(input.map((n) => n.time))].sort((a, b) => a - b)
  const gaps = onsets.slice(1).map((t, i) => t - onsets[i])
  if (!gaps.length) return input
  const pace = STEADY_GAP / gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)]
  return input.map((n) => ({ ...n, time: n.time * pace, duration: n.duration * pace }))
}

export function planHands(input: StageNote[]): PlayedNote[] {
  const steady = new Map(place(atSteadyPace(input)).map((n) => [n.id, n.finger as Finger]))
  return place(input.map((n, id) => ({ ...n, finger: n.finger ?? steady.get(id) })))
}

export function withFingers(notes: StageNote[], planned: PlayedNote[]) {
  return planned.map(({ id, finger }) => ({ ...notes[id], finger: finger as Finger }))
}

function place(input: StageNote[]): PlayedNote[] {
  const notes: (Note & { hand: "rh" | "lh" })[] = input
    .map((n, id) => ({
      id,
      pitch: n.midi,
      time: n.time,
      duration: n.duration,
      velocity: 0.7,
      track: n.hand === "lh" ? 1 : 0,
      channel: 0,
      hand: n.hand,
    }))
    .filter((n) => n.pitch >= 21 && n.pitch <= 108)
    .sort(byTime)
  if (!notes.length) return []
  try {
    const parts = {
      left: group(notes.filter((n) => n.hand === "lh")),
      right: group(notes.filter((n) => n.hand === "rh")),
    }
    rollChords(parts, notes)
    const played = assign("left", parts.left, parts.right)
      .concat(assign("right", parts.right, parts.left))
      .sort(byTime)
    for (const n of played) n.finger = input[n.id].finger ?? n.finger
    prepareReleases(played)
    if (played.length) return played
  } catch {}
  return planFingering(notes)
}

function group(notes: Note[]): Part[] {
  const parts: Part[] = []
  for (const n of notes) {
    const last = parts.at(-1)
    if (last && n.time - last.time < 0.03) last.notes.push(n)
    else parts.push({ time: n.time, notes: [n] })
  }
  return parts
}
