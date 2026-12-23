import type { Step } from "@/lessons/types"
import { heldLeftHand, heldRightHand } from "@/features/player/engine"
import { toMidi } from "@/music/notes"
import type { Expected } from "./judge"

export function expectedFor(step: Step, moment: number): Expected | null {
  const seq = step.sequence
  if (seq?.length) {
    const i = Math.min(Math.max(moment, 0), seq.length - 1)
    const lh = heldLeftHand(seq, i)
    const notes = [...(seq[i].rh ?? []), ...(lh?.fresh ? lh.notes : [])].map(toMidi)
    const allowed = [...(lh && !lh.fresh ? lh.notes : []), ...heldRightHand(seq, i)].map(toMidi)
    if (!notes.length && lh) return { notes: lh.notes.map(toMidi) }
    return notes.length ? { notes, allowed } : null
  }
  const focus = [...(step.focus?.lh ?? []), ...(step.focus?.rh ?? [])].map(toMidi)
  return focus.length ? { notes: focus } : null
}

export function listenRange(e: Expected): [number, number] {
  const all = [...e.notes, ...(e.allowed ?? [])]
  return [Math.min(...all) - 12, Math.max(...all) + 12]
}
