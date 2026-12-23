import { useEffect, useState } from "react"
import { Segmented } from "@/components/Segmented"
import { STAGES, type Stage } from "@/lessons/reach"
import { get } from "./api"
import { List, Note, Row } from "./parts"
import type { LessonReach } from "./types"

const RANGES = [
  { value: "1", label: "Today" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "0", label: "All time" },
]

const LABELS: Record<Stage, string> = {
  opened: "Opened",
  started: "Started",
  quarter: "¼",
  half: "Half",
  most: "¾",
  finished: "Finished",
}

const number = new Intl.NumberFormat("en")

export function NumbersTab() {
  const [range, setRange] = useState("7")
  const [lessons, setLessons] = useState<LessonReach[]>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    const abort = new AbortController()
    get<LessonReach[]>(`/api/admin/reach?days=${range}`, abort.signal).then(
      (list) => {
        setLessons(list)
        setError(undefined)
      },
      (e: Error) => !abort.signal.aborted && setError(e.message),
    )
    return () => abort.abort()
  }, [range])

  return (
    <div className="grid grid-cols-1 gap-3">
      <Segmented label="Time range" value={range} choices={RANGES} onChange={setRange} className="w-full sm:w-fit" />
      {error ? (
        <Note title="Can’t load the numbers" text={error} />
      ) : lessons?.length === 0 ? (
        <Note title="Nothing yet" text="Lessons show up here once someone opens them." />
      ) : (
        <List>
          {lessons?.map((lesson) => (
            <ReachRow key={lesson.lesson} {...lesson} />
          ))}
        </List>
      )}
    </div>
  )
}

function ReachRow({ lesson, title, counts }: LessonReach) {
  const top = Math.max(1, ...Object.values(counts))
  return (
    <Row>
      <p className="w-full truncate font-medium">
        {title ? (
          <a href={`#/lesson/${lesson}`} target="_blank" rel="noreferrer" className="hover:underline">
            {title}
          </a>
        ) : (
          "Deleted lesson"
        )}
      </p>
      <dl className="grid w-full grid-cols-6 gap-1.5 text-center sm:gap-3">
        {STAGES.map((stage) => (
          <div key={stage} className="flex min-w-0 flex-col-reverse">
            <dt className="mt-1.5 text-xs text-ink-muted">{LABELS[stage]}</dt>
            <dd className="flex h-20 flex-col justify-end border-b border-line text-sm font-medium tabular-nums">
              {number.format(counts[stage])}
              <span
                aria-hidden
                className="mx-auto mt-1 w-full max-w-10 rounded-t bg-olive"
                style={{ height: `${(counts[stage] / top) * 56}px` }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Row>
  )
}
