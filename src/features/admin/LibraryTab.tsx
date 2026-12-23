import { useState } from "react"
import type { LessonPage, LessonSummary } from "@/lessons/library"
import { act, usePages } from "./api"
import { formatDate } from "./format"
import { useAction, useSettled } from "./hooks"
import { Confirm, LessonName, Problem, Row, Searchable } from "./parts"

const pickLessons = (p: LessonPage) => p.lessons
export function LibraryTab() {
  const [query, setQuery] = useState("")
  const { items, error, more, reload } = usePages(
    `/api/admin/library?q=${encodeURIComponent(useSettled(query))}`,
    pickLessons,
  )
  return (
    <Searchable
      label="Search lessons"
      query={query}
      onQuery={setQuery}
      error={error}
      more={more}
      empty={items?.length === 0 && (query ? "No lessons match." : "Lessons you approve show up here.")}
    >
      {items?.map((l) => (
        <LibraryRow key={l.id} lesson={l} onDone={reload} />
      ))}
    </Searchable>
  )
}

function LibraryRow({ lesson, onDone }: { lesson: LessonSummary; onDone: () => Promise<unknown> }) {
  const { busy, error, run } = useAction(onDone)
  return (
    <Row>
      <div className="min-w-0 flex-1">
        <LessonName lesson={lesson} link />
        <p className="mt-0.5 truncate text-sm text-ink-muted">
          {lesson.sharedBy}
          {lesson.publishedAt && ` · ${formatDate(lesson.publishedAt)}`}
        </p>
      </div>
      <Confirm
        action="Remove"
        busy={busy}
        title={`Remove ${lesson.title}?`}
        text="It leaves the library. Its link still works, and its owner can ask again."
        onConfirm={() => run(() => act("remove", { id: lesson.id }))}
      />
      <Problem text={error} />
    </Row>
  )
}
