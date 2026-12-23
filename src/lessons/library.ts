import type { Lesson } from "./types"

export type LessonSummary = Omit<Lesson, "chapters" | "handPosition"> & { steps: number }

export type LessonPage = { lessons: LessonSummary[]; next: string | null }

export function summarize({ chapters, handPosition: _, ...card }: Lesson): LessonSummary {
  return { ...card, steps: chapters.reduce((n, c) => n + c.steps.length, 0) }
}
