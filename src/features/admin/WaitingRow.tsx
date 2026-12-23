import { useState } from "react"
import { ArrowUpRightIcon, CheckCircleIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { act } from "./api"
import { formatDate } from "./format"
import { useAction } from "./hooks"
import { Face, LessonName, Problem, Row } from "./parts"
import type { WaitingLesson } from "./types"

const REASONS = [
  "Some notes are wrong",
  "It isn’t finished yet",
  "This song is already in the library",
  "It isn’t right for Stave",
]

export function WaitingRow({
  lesson,
  revision,
  askedAt,
  by,
  onDone,
}: WaitingLesson & { onDone: () => Promise<unknown> }) {
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState("")
  const { busy, error, run } = useAction(onDone)
  return (
    <Row>
      <div className="flex min-w-0 flex-1 items-start justify-between gap-4">
        <div className="min-w-0">
          <LessonName lesson={lesson} />
          <div className="mt-2 flex items-center gap-2 text-sm text-ink-muted">
            <Face name={by.name} avatar={by.avatar} className="size-5" />
            <span className="truncate">
              {by.name} · {formatDate(askedAt)}
            </span>
          </div>
        </div>
        <Button asChild variant="outline" className="h-11 rounded-xl">
          <a href={`#/lesson/${lesson.id}`} target="_blank" rel="noreferrer">
            Open <ArrowUpRightIcon />
          </a>
        </Button>
      </div>
      {declining ? (
        <form
          className="grid w-full gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => act("review", { id: lesson.id, revision, approve: false, reason }))
          }}
        >
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <Button
                key={r}
                type="button"
                variant={r === reason ? "default" : "secondary"}
                aria-pressed={r === reason}
                className="h-10 rounded-full px-4 font-normal"
                onClick={() => setReason(r)}
              >
                {r}
              </Button>
            ))}
          </div>
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={200}
            aria-label="Reason"
            placeholder={`Why not? ${by.name} will see this`}
            className="h-11 rounded-xl text-base md:text-base"
          />
          <div className="flex gap-2">
            <Button disabled={busy || !reason.trim()} className="h-11 rounded-xl px-5">
              Decline
            </Button>
            <Button type="button" variant="ghost" className="h-11 rounded-xl" onClick={() => setDeclining(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex w-full gap-2">
          <Button
            disabled={busy}
            className="h-11 flex-1 rounded-xl bg-olive text-on-hand hover:bg-olive/90 sm:flex-none sm:px-6"
            onClick={() => run(() => act("review", { id: lesson.id, revision, approve: true }))}
          >
            <CheckCircleIcon /> Approve
          </Button>
          <Button
            disabled={busy}
            variant="ghost"
            className="h-11 flex-1 rounded-xl sm:flex-none"
            onClick={() => setDeclining(true)}
          >
            Decline
          </Button>
        </div>
      )}
      <Problem text={error} />
    </Row>
  )
}
