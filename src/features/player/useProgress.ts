import { useCallback, useEffect, useState } from "react"
import { storage } from "@/lib/storage"

export type Progress = { step: number; done: number[]; updatedAt: number }

const key = (lessonId: string) => `learn-piano:progress:${lessonId}`

export function readProgress(lessonId: string): Progress {
  try {
    const raw = storage.get(key(lessonId))
    if (raw) {
      const p = JSON.parse(raw) as Partial<Progress>
      if (Number.isInteger(p.step) && p.step! >= 0 && Array.isArray(p.done)) {
        return {
          step: p.step!,
          done: p.done.filter((n): n is number => Number.isInteger(n) && n >= 0),
          updatedAt: typeof p.updatedAt === "number" ? p.updatedAt : 0,
        }
      }
    }
  } catch {}
  return { step: 0, done: [], updatedAt: 0 }
}

export function useProgress(lessonId: string) {
  const [firstVisit] = useState(() => storage.get(key(lessonId)) === null)
  const [progress, setProgress] = useState<Progress>(() => readProgress(lessonId))

  useEffect(() => {
    storage.set(key(lessonId), JSON.stringify(progress))
  }, [lessonId, progress])

  const goTo = useCallback((step: number, markDone?: number) => {
    setProgress((p) => ({
      step,
      done: markDone === undefined || p.done.includes(markDone) ? p.done : [...p.done, markDone],
      updatedAt: Date.now(),
    }))
  }, [])

  const reset = useCallback(() => setProgress({ step: 0, done: [], updatedAt: Date.now() }), [])

  return { progress, firstVisit, goTo, reset }
}
