import { useEffect, useRef, useState } from "react"
import { stagesReached, type Stage } from "@/lessons/reach"

function report(lesson: string, stages: Stage[]) {
  if (navigator.webdriver) return
  fetch("/api/progress", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    priority: "low",
    body: JSON.stringify({ lesson, stages }),
  }).catch(() => {})
}

export function useReach(lessonId: string, steps: number, done: number[], firstVisit: boolean) {
  const [countedBefore] = useState(() => (firstVisit ? [] : stagesReached(done, steps)))
  const counted = useRef<Stage[]>(countedBefore)

  useEffect(() => {
    const fresh = stagesReached(done, steps).filter((stage) => !counted.current.includes(stage))
    if (!fresh.length) return
    counted.current = [...counted.current, ...fresh]
    report(lessonId, fresh)
  }, [lessonId, steps, done])
}
