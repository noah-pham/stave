import type { LessonSummary } from "@/lessons/library"
import type { Lesson, Moment, Step } from "@/lessons/types"
import { parseLine, prettyChord, TICKS, type Hit, type Line } from "./notation"
import type { Draft, Level, PlayStep } from "./schema"

const LEVEL_TEXT: Record<Level, string> = {
  beginner: "Beginner · no experience needed",
  early: "Early player",
  intermediate: "Intermediate",
  advanced: "Advanced",
}

const EMPTY: Line = { hits: [], ticks: 0, bars: [] }

const shift = (hit: Hit, octaves = 0): Hit =>
  octaves ? { ...hit, notes: hit.notes.map((n) => n.replace(/\d$/, (o) => String(Number(o) + octaves))) } : hit

export function linesFor(draft: Pick<Draft, "phrases">, step: PlayStep): { rh: Hit[]; lh: Hit[]; ticks: number } {
  const parts = step.notes ? [step.notes] : (step.phrases ?? []).map((id) => draft.phrases[id] ?? {})
  const rh: Hit[] = []
  const lh: Hit[] = []
  let at = 0
  for (const part of parts) {
    const r = part.rh && step.hands !== "left" ? parseLine(part.rh, []) : EMPTY
    const l = part.lh && step.hands !== "right" ? parseLine(part.lh, []) : EMPTY
    rh.push(...r.hits.map((h) => shift({ ...h, at: h.at + at }, step.octaves?.rh)))
    lh.push(...l.hits.map((h) => shift({ ...h, at: h.at + at }, step.octaves?.lh)))
    at += Math.max(r.ticks, l.ticks)
  }
  return { rh, lh, ticks: at }
}

export function momentsFor(draft: Pick<Draft, "phrases">, step: PlayStep): Moment[] {
  const { rh, lh, ticks } = linesFor(draft, step)
  const right = new Map(rh.map((h) => [h.at, h]))
  const left = new Map(lh.map((h) => [h.at, h]))
  const starts = [...new Set([...right.keys(), ...left.keys()])].sort((a, b) => a - b)
  return starts.map((at, i) => {
    const r = right.get(at)
    const l = left.get(at)
    const length = (starts[i + 1] ?? ticks) - at
    const hint = r?.hint ?? l?.hint
    const chord = l?.chord ?? r?.chord
    return {
      ...(r && { rh: r.notes }),
      ...(l && { lh: l.notes }),
      ...(chord && { chord: prettyChord(chord) }),
      beats: length / TICKS,
      ...(r && r.ticks !== length && { rhBeats: r.ticks / TICKS }),
      ...(hint && { hint }),
    }
  })
}

export function describeLesson(id: string, draft: Draft): LessonSummary {
  const steps = draft.chapters.reduce((n, c) => n + c.steps.length, 0)
  return {
    id,
    title: draft.title,
    subtitle: draft.subtitle ?? "",
    composer: draft.composer,
    key: draft.key,
    tempo: draft.tempo,
    level: LEVEL_TEXT[draft.level],
    minutes: Math.max(5, Math.round((steps * 50) / 60 / 5) * 5),
    method: draft.story,
    ...(draft.scene && { scene: draft.scene }),
    steps,
  }
}

export function compileLesson(id: string, draft: Draft): Lesson {
  const chapters = draft.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    steps: chapter.steps.map((step): Step => {
      const common = { id: step.id, title: step.title, body: step.text, ...(step.tips?.length && { tips: step.tips }) }
      if (step.type === "choose") return { ...common, kind: "choose", choices: step.choices }
      if (step.type === "play")
        return {
          ...common,
          kind: "sequence",
          sequence: momentsFor(draft, step),
          ...(step.tempo && { tempo: step.tempo }),
        }
      const focus = { ...(step.rh?.length && { rh: step.rh }), ...(step.lh?.length && { lh: step.lh }) }
      return {
        ...common,
        kind: "explain",
        ...(Object.keys(focus).length && { focus }),
        ...(step.labels && { focusLabels: step.labels }),
      }
    }),
  }))
  const { steps: _, ...card } = describeLesson(id, draft)
  return { ...card, chapters }
}
