import type { Draft } from "./authoring/schema"
import type { Finger, Lesson, Moment } from "./types"

export function fingered(fingers: Finger[], moments: Moment[]): Moment[] {
  let next = 0
  return moments.map((m) => (m.rh && next < fingers.length ? { ...m, fingers: [fingers[next++]] } : m))
}

export function fingeredByPhrase(lesson: Lesson, draft: Draft, byPhrase: Record<string, Finger[]>): Lesson {
  const phrases = new Map(
    draft.chapters.flatMap((c) => c.steps.map((s) => [s.id, "phrases" in s ? (s.phrases ?? []) : []] as const)),
  )
  return {
    ...lesson,
    chapters: lesson.chapters.map((chapter) => ({
      ...chapter,
      steps: chapter.steps.map((step) => {
        const fingers = (phrases.get(step.id) ?? []).flatMap((name) => byPhrase[name])
        return step.sequence && fingers.length ? { ...step, sequence: fingered(fingers, step.sequence) } : step
      }),
    })),
  }
}
