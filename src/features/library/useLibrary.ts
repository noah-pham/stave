import { useCallback, useEffect, useMemo, useState } from "react"
import { getLesson, lessons } from "@/lessons"
import type { Level } from "@/lessons/authoring/schema"
import { summarize, type LessonPage, type LessonSummary } from "@/lessons/library"
import type { Lesson } from "@/lessons/types"
import { storage } from "@/lib/storage"

const OPENED_KEY = "learn-piano:opened-lessons"

function readOpened(): LessonSummary[] {
  try {
    const list: unknown = JSON.parse(storage.get(OPENED_KEY) ?? "[]")
    return Array.isArray(list)
      ? list.filter((l): l is LessonSummary => typeof l?.id === "string" && typeof l?.title === "string")
      : []
  } catch {
    return []
  }
}

const saveOpened = (list: LessonSummary[]) => storage.set(OPENED_KEY, JSON.stringify(list.slice(0, 50)))
const remember = (lesson: Lesson) => saveOpened([summarize(lesson), ...readOpened().filter((l) => l.id !== lesson.id)])
const forget = (id: string) => saveOpened(readOpened().filter((l) => l.id !== id))

const builtIn = lessons.map(summarize)

export type LibraryQuery = { q: string; level: Level | "" }

export const levels: { id: Level; label: string }[] = [
  { id: "beginner", label: "Beginner" },
  { id: "early", label: "Early player" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
]

export const levelOf = (l: LessonSummary): Level | undefined =>
  l.level.startsWith("First lesson") ? "beginner" : levels.find((v) => l.level.startsWith(v.label))?.id

function matches(l: LessonSummary, { q, level }: LibraryQuery) {
  const words = q.toLowerCase()
  const found = [l.title, l.composer, l.sharedBy ?? ""].some((t) => t.toLowerCase().includes(words))
  return found && (!level || levelOf(l) === level)
}

async function fetchPage({ q, level }: LibraryQuery, after: string | null, signal?: AbortSignal): Promise<LessonPage> {
  const params = new URLSearchParams()
  if (q) params.set("q", q)
  if (level) params.set("level", level)
  if (after) params.set("after", after)
  const r = await fetch(`/api/lessons${params.size ? `?${params}` : ""}`, { signal })
  if (!r.ok) throw new Error(String(r.status))
  return (await r.json()) as LessonPage
}

const merge = (lists: LessonSummary[][]) => {
  const all = new Map<string, LessonSummary>()
  for (const l of lists.flat()) if (!all.has(l.id)) all.set(l.id, l)
  return [...all.values()]
}

export type Library = {
  lessons: LessonSummary[]
  loadMore: (() => void) | null
  settled: boolean
  offline: boolean
}

type Answer = { key: string; lessons: LessonSummary[]; next: string | null; offline: boolean }

export function useLibrary(query: LibraryQuery): Library {
  const { level } = query
  const q = query.q.trim()
  const key = `${level}|${q}`
  const [answer, setAnswer] = useState<Answer | null>(null)

  useEffect(() => {
    const abort = new AbortController()
    const timer = window.setTimeout(
      () =>
        fetchPage({ q, level }, null, abort.signal)
          .then((page) => setAnswer({ key, ...page, offline: false }))
          .catch(() => {
            if (!abort.signal.aborted) setAnswer({ key, lessons: [], next: null, offline: true })
          }),
      q ? 200 : 0,
    )
    return () => {
      window.clearTimeout(timer)
      abort.abort()
    }
  }, [q, level, key])

  const current = answer?.key === key ? answer : null

  const loadMore = useCallback(() => {
    if (!current?.next) return
    fetchPage({ q, level }, current.next)
      .then((page) =>
        setAnswer((a) =>
          a?.key === key && a.next === current.next
            ? { ...a, lessons: [...a.lessons, ...page.lessons], next: page.next, offline: false }
            : a,
        ),
      )
      .catch(() => setAnswer((a) => (a?.key === key ? { ...a, offline: true } : a)))
  }, [current, q, level, key])

  const shown = useMemo(() => {
    const fits = (l: LessonSummary) => matches(l, { q, level })
    const published = answer ? (answer.key === key ? answer.lessons : answer.lessons.filter(fits)) : []
    return merge([builtIn.filter(fits), published, readOpened().filter(fits)])
  }, [answer, q, level, key])

  return {
    lessons: shown,
    loadMore: current?.next ? loadMore : null,
    settled: current !== null,
    offline: current?.offline ?? false,
  }
}

export type LessonState = { status: "ready"; lesson: Lesson } | { status: "loading" | "missing" | "offline" }

export function useLesson(id: string, retry: number): LessonState {
  const own = getLesson(id)
  const [state, setState] = useState<LessonState>({ status: "loading" })
  useEffect(() => {
    if (own) return
    const abort = new AbortController()
    setState({ status: "loading" })
    fetch(`/api/lessons/${id}`, { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12_000)]) })
      .then(async (r) => {
        if (r.status === 404) {
          forget(id)
          return setState({ status: "missing" })
        }
        if (!r.ok) throw new Error(String(r.status))
        const lesson = (await r.json()) as Lesson
        remember(lesson)
        setState({ status: "ready", lesson })
      })
      .catch(() => {
        if (!abort.signal.aborted) setState({ status: "offline" })
      })
    return () => abort.abort()
  }, [id, own, retry])
  return own ? { status: "ready", lesson: own } : state
}
