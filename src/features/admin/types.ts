import type { LessonSummary } from "@/lessons/library"
import type { Stage } from "@/lessons/reach"

export type Person = {
  id: string
  login: string
  name: string
  avatar: string
  joinedAt: string
  seenAt: string
  blocked: boolean
  lessons: number
  shared: number
}
export type PeoplePage = { people: Person[]; next: number | null }

export type WaitingLesson = { lesson: LessonSummary; revision: number; askedAt: string; by: Person }

export type LessonReach = { lesson: string; title: string | null; counts: Record<Stage, number> }

export type Me = { name: string; login: string; avatar: string; admin: boolean } | null

export type Actions = {
  review:
    { id: string; revision: number; approve: true } | { id: string; revision: number; approve: false; reason: string }
  remove: { id: string }
  block: { id: string; blocked: boolean }
}
