import type { Draft } from "./authoring/schema"
import type { Finger, Lesson, Moment } from "./types"

type Fingers = (Finger | Finger[])[]
export type PhraseFingers = Record<string, { rh?: Fingers; lh?: Fingers }>

export function fingered(fingers: Fingers, moments: Moment[], left: Fingers = []): Moment[] {
  let nextRight = 0
  let nextLeft = 0
  return moments.map((m) => ({
    ...m,
    ...(m.rh && nextRight < fingers.length && { fingers: [fingers[nextRight++]].flat() }),
    ...(m.lh && nextLeft < left.length && { leftFingers: [left[nextLeft++]].flat() }),
  }))
}

export function fingeredByPhrase(lesson: Lesson, draft: Draft, byPhrase: PhraseFingers): Lesson {
  const steps = new Map(draft.chapters.flatMap((c) => c.steps.map((s) => [s.id, s] as const)))
  const partsOf = (id: string) => {
    const step = steps.get(id)
    return step?.type === "play" ? (step.phrases ?? [id]) : []
  }
  return {
    ...lesson,
    chapters: lesson.chapters.map((chapter) => ({
      ...chapter,
      steps: chapter.steps.map((step) => {
        if (!step.sequence) return step
        const parts = partsOf(step.id).map((name) => byPhrase[name] ?? {})
        const right = parts.flatMap((p) => p.rh ?? [])
        const left = parts.flatMap((p) => p.lh ?? [])
        return { ...step, sequence: fingered(right, step.sequence, left) }
      }),
    })),
  }
}
